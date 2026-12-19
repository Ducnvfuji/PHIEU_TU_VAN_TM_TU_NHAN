(function () {
  const GROUPS = ["cabin", "floor", "ceiling", "handrail", "motor"];
  const IMAGE_EXT_RE = /\.(jpe?g|png|webp|gif|svg)$/i;

  function normNfc(s) {
    const str = String(s ?? "");
    return typeof str.normalize === "function" ? str.normalize("NFC") : str;
  }

  function normKey(s) {
    return normNfc(s).toUpperCase().replace(/[^A-Z0-9]/g, "");
  }

  function baseName(path) {
    return String(path || "").replace(/\\/g, "/").split("/").pop() || "";
  }

  function baseNoExt(path) {
    return baseName(path).replace(/\.[^.]+$/, "");
  }

  function encodeRelUrl(path) {
    return String(path || "")
      .replace(/\\/g, "/")
      .replace(/^(\.\/|\/)+/, "")
      .split("/")
      .filter(Boolean)
      .map(encodeURIComponent)
      .join("/");
  }

  function safeEsc(s) {
    if (typeof escapeHtml === "function") return escapeHtml(s);
    return String(s ?? "")
      .replace(/&/g, "&amp;")
      .replace(/</g, "&lt;")
      .replace(/>/g, "&gt;")
      .replace(/"/g, "&quot;")
      .replace(/'/g, "&#39;");
  }

  function naturalSort(list) {
    return list.slice().sort((a, b) =>
      a.localeCompare(b, "vi", { numeric: true, sensitivity: "base" })
    );
  }

  function syncModelList(targetArr, paths, groupLabel) {
    if (!Array.isArray(targetArr) || !Array.isArray(paths) || !paths.length) return;
    const seen = new Set();
    const names = [];
    for (const p of paths) {
      const name = normNfc(baseNoExt(p)).trim();
      const key = name.toLowerCase();
      if (!name) continue;
      if (seen.has(key)) {
        if (groupLabel) {
          console.warn(`[assets] Trùng tên model trong nhóm "${groupLabel}": ${p}`);
        }
        continue;
      }
      seen.add(key);
      names.push(name);
    }
    if (names.length) {
      targetArr.splice(0, targetArr.length, ...names);
    }
  }

  function syncAllCatalogLists() {
    const manifest = window.ASSETS_MANIFEST || {};
    if (typeof CABIN_MODELS !== "undefined") syncModelList(CABIN_MODELS, manifest.cabin, "cabin");
    if (typeof FLOOR_MODELS !== "undefined") syncModelList(FLOOR_MODELS, manifest.floor, "floor");
    if (typeof CEILING_MODELS !== "undefined") syncModelList(CEILING_MODELS, manifest.ceiling, "ceiling");
    if (typeof HANDRAIL_MODELS !== "undefined") syncModelList(HANDRAIL_MODELS, manifest.handrail, "handrail");
  }

  // Đảm bảo luôn có object manifest hợp lệ
  if (!window.ASSETS_MANIFEST || typeof window.ASSETS_MANIFEST !== "object") {
    window.ASSETS_MANIFEST = { cabin: [], floor: [], ceiling: [], handrail: [], motor: [] };
  }

  // Đánh dấu nhóm nào đã được điền sẵn danh sách tĩnh trong 02b-assets-manifest.js
  const staticHasGroup = {};
  GROUPS.forEach(g => {
    staticHasGroup[g] = Array.isArray(window.ASSETS_MANIFEST[g]) && window.ASSETS_MANIFEST[g].length > 0;
  });

  function mergeAutoManifest(found) {
    if (!found || typeof found !== "object") return false;
    let changed = false;
    GROUPS.forEach(g => {
      if (staticHasGroup[g]) return;
      const incoming = Array.isArray(found[g]) ? found[g] : [];
      if (incoming.length) {
        const prev = Array.isArray(window.ASSETS_MANIFEST[g]) ? window.ASSETS_MANIFEST[g] : [];
        if (prev.length !== incoming.length || prev.some((v, i) => v !== incoming[i])) {
          window.ASSETS_MANIFEST[g] = incoming.slice();
          changed = true;
        }
      }
    });
    if (changed) syncAllCatalogLists();
    return changed;
  }

  function getScanConfig() {
    const cfg = window.ASSETS_AUTO_SCAN || {};
    let owner = String(cfg.owner || "").trim();
    let repo = String(cfg.repo || "").trim();

    // Tự nhận owner/repo khi đang chạy trên GitHub Pages (phòng khi đổi tên repo/fork)
    const host = String(window.location && window.location.hostname || "");
    if (/\.github\.io$/i.test(host)) {
      const detectedOwner = host.replace(/\.github\.io$/i, "");
      const segs = String(window.location.pathname || "").split("/").filter(Boolean);
      const detectedRepo = segs[0] && !segs[0].includes(".") ? segs[0] : "";
      if (detectedOwner) owner = detectedOwner;
      if (detectedRepo) repo = detectedRepo;
    }

    const assetsDir = String(cfg.assetsDir || "assets").replace(/\\/g, "/").replace(/^\/+|\/+$/g, "");
    const branch = String(cfg.branch || "").trim();
    const cacheMinutes = Math.max(0, Number(cfg.cacheMinutes ?? 5) || 0);
    return {
      enabled: cfg.enabled !== false && Boolean(owner && repo),
      owner,
      repo,
      branch,
      assetsDir,
      cacheMs: cacheMinutes * 60 * 1000
    };
  }

  function getCacheKey(cfg) {
    return `fja_assets_cache_v1:${cfg.owner}/${cfg.repo}/${cfg.assetsDir}`;
  }

  function readCache(cfg) {
    try {
      const raw = localStorage.getItem(getCacheKey(cfg));
      if (!raw) return null;
      const parsed = JSON.parse(raw);
      return parsed && parsed.manifest ? parsed : null;
    } catch (_) {
      return null;
    }
  }

  function writeCache(cfg, branch, manifest) {
    try {
      localStorage.setItem(getCacheKey(cfg), JSON.stringify({
        ts: Date.now(),
        branch: branch || "",
        manifest
      }));
    } catch (_) {
      // Bỏ qua nếu trình duyệt chặn localStorage
    }
  }

  function refreshUiAfterLoad() {
    const run = () => {
      if (typeof updateAllDynamicUI === "function") {
        updateAllDynamicUI();
      }
      const modal = document.getElementById("cabinModal");
      if (modal && modal.classList.contains("open") && typeof renderCabinModalGrid === "function") {
        renderCabinModalGrid();
      }
    };
    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", () => setTimeout(run, 0), { once: true });
    } else {
      run();
    }
  }

  function parseGitTree(treeItems, assetsDir) {
    const prefixLower = (assetsDir ? assetsDir + "/" : "").toLowerCase();
    const manifest = { cabin: [], floor: [], ceiling: [], handrail: [], motor: [] };
    const foundSubDirs = new Set();
    let rootImgs = 0;

    for (const item of treeItems) {
      if (!item || item.type !== "blob" || typeof item.path !== "string") continue;
      const fullPath = item.path.replace(/^\/+/, "");
      if (prefixLower && !fullPath.toLowerCase().startsWith(prefixLower)) continue;

      const rel = prefixLower ? fullPath.slice(prefixLower.length) : fullPath;
      const parts = rel.split("/").filter(Boolean);
      const file = parts[parts.length - 1] || "";
      if (!file || file.startsWith(".") || !IMAGE_EXT_RE.test(file)) continue;

      if (parts.length === 1) {
        rootImgs++;
        continue;
      }

      const topFolder = parts[0];
      foundSubDirs.add(topFolder);
      const groupKey = topFolder.toLowerCase();
      if (GROUPS.includes(groupKey)) {
        manifest[groupKey].push(fullPath);
      }
    }

    GROUPS.forEach(g => {
      manifest[g] = naturalSort(manifest[g]);
    });

    const total = GROUPS.reduce((sum, g) => sum + manifest[g].length, 0);
    if (total === 0) {
      console.warn(
        `[assets] Không tìm thấy ảnh hợp lệ trong "${assetsDir}/". ` +
        `Thư mục con tìm thấy: ${Array.from(foundSubDirs).join(", ") || "(trống)"}. ` +
        (rootImgs ? `Có ${rootImgs} ảnh nằm trực tiếp trong "${assetsDir}/" — cần chuyển vào: ${GROUPS.join(", ")}.` : "")
      );
    } else {
      const missing = GROUPS.filter(g => manifest[g].length === 0);
      if (missing.length && foundSubDirs.size) {
        console.info(
          `[assets] Đã quét ảnh xong (${GROUPS.map(g => g + ":" + manifest[g].length).join(", ")}). ` +
          `Nhóm đang trống: ${missing.join(", ")}. Thư mục con hiện có: ${Array.from(foundSubDirs).join(", ")}.`
        );
      }
    }
    return manifest;
  }

  let fetchInFlight = false;
  async function scanFromGitHub(forceRefresh) {
    const cfg = getScanConfig();
    if (!cfg.enabled || fetchInFlight) return null;

    const cached = readCache(cfg);
    if (!forceRefresh && cached && cfg.cacheMs > 0 && (Date.now() - cached.ts) < cfg.cacheMs) {
      return cached.manifest;
    }

    const candidates = [];
    if (cfg.branch) {
      candidates.push(cfg.branch);
    } else {
      if (cached && cached.branch) candidates.push(cached.branch);
      if (!candidates.includes("main")) candidates.push("main");
      if (!candidates.includes("master")) candidates.push("master");
    }

    fetchInFlight = true;
    try {
      for (const br of candidates) {
        const apiUrl =
          `https://api.github.com/repos/${encodeURIComponent(cfg.owner)}/${encodeURIComponent(cfg.repo)}` +
          `/git/trees/${encodeURIComponent(br)}?recursive=1`;
        const res = await fetch(apiUrl, { headers: { Accept: "application/vnd.github+json" } });

        if (res.status === 404) continue;
        if (res.status === 403 || res.status === 429) {
          console.warn("[assets] GitHub API tạm chạm giới hạn truy cập (HTTP " + res.status + "). Dùng cache/dữ liệu dự phòng.");
          break;
        }
        if (!res.ok) {
          console.warn("[assets] Không gọi được GitHub API (HTTP " + res.status + ").");
          break;
        }

        const data = await res.json();
        if (!data || !Array.isArray(data.tree)) break;
        if (data.truncated) {
          console.warn("[assets] Danh sách file trên GitHub quá lớn (truncated). Nên điền tĩnh vào 02b-assets-manifest.js.");
        }

        const manifest = parseGitTree(data.tree, cfg.assetsDir);
        const total = GROUPS.reduce((sum, g) => sum + manifest[g].length, 0);
        if (total > 0) writeCache(cfg, br, manifest);
        return manifest;
      }

      if (cached && cached.manifest) return cached.manifest;
      return null;
    } catch (err) {
      console.warn("[assets] Lỗi mạng khi quét ảnh từ GitHub:", err);
      return cached && cached.manifest ? cached.manifest : null;
    } finally {
      fetchInFlight = false;
    }
  }

  // Cho phép gọi nhanh window.refreshAssetsManifest() trong Console khi vừa tải ảnh mới lên GitHub
  window.refreshAssetsManifest = function () {
    const cfg = getScanConfig();
    try { localStorage.removeItem(getCacheKey(cfg)); } catch (_) {}
    return scanFromGitHub(true).then(manifest => {
      if (manifest) {
        mergeAutoManifest(manifest);
        refreshUiAfterLoad();
      }
      return window.ASSETS_MANIFEST;
    });
  };

  // 1. Áp dụng ngay danh sách tĩnh (nếu có) trước khi UI render
  syncAllCatalogLists();

  // 2. Nếu còn nhóm rỗng, ưu tiên đọc cache đồng bộ rồi gọi GitHub API cập nhật ngầm
  const needAutoScan = GROUPS.some(g => !staticHasGroup[g]);
  if (needAutoScan) {
    const cfg = getScanConfig();
    if (cfg.enabled) {
      const cached = readCache(cfg);
      if (cached && cached.manifest) {
        mergeAutoManifest(cached.manifest);
      }
      const cacheFresh = cached && cfg.cacheMs > 0 && (Date.now() - cached.ts) < cfg.cacheMs;
      if (!cacheFresh) {
        scanFromGitHub(false).then(manifest => {
          if (manifest && mergeAutoManifest(manifest)) {
            refreshUiAfterLoad();
          }
        });
      }
    }
  }

  function resolveModelAssetUrl(code, kind) {
    const manifest = window.ASSETS_MANIFEST || {};
    const list = Array.isArray(manifest[kind]) ? manifest[kind] : [];
    if (!list.length || !code) return "";
    const targetRaw = normNfc(code).trim().toLowerCase();
    const targetNorm = normKey(code);

    const exact = list.find(p => normNfc(baseNoExt(p)).trim().toLowerCase() === targetRaw);
    if (exact) return encodeRelUrl(exact);

    if (targetNorm && targetNorm.length >= 2) {
      const fuzzy = list.find(p => normKey(baseNoExt(p)) === targetNorm);
      if (fuzzy) return encodeRelUrl(fuzzy);
    }
    return "";
  }

  function resolveMotorAssetUrl(brand, model) {
    const manifest = window.ASSETS_MANIFEST || {};
    const list = Array.isArray(manifest.motor) ? manifest.motor : [];
    if (!list.length) return "";
    if (model) {
      const mUrl = resolveModelAssetUrl(model, "motor");
      if (mUrl) return mUrl;
    }
    const bNorm = normKey(brand);
    const keys = bNorm.includes("NIDEC") ? ["NIDEC"]
      : bNorm.includes("JAPAN") || bNorm.includes("FEGL") ? ["FEGL", "JAPAN"]
      : bNorm.includes("TOYAMA") ? ["TOYAMA"]
      : bNorm.includes("THAILAN") ? ["THAILAN", "THAI"]
      : bNorm.includes("KOREA") ? ["KOREA"] : [bNorm];
    const hit = list.find(p => keys.some(k => k && normKey(baseNoExt(p)).includes(k)));
    return hit ? encodeRelUrl(hit) : "";
  }

  window.renderModelThumb = function (code, kind, opts) {
    const fallback = (typeof sampleThumbSvg === "function") ? sampleThumbSvg(code, kind) : "";
    const url = resolveModelAssetUrl(code, kind);
    if (!url) return fallback;
    const loadAttr = (opts && opts.eager) ? "eager" : "lazy";
    return `<img class="real-asset" src="${url}" alt="${safeEsc(code)}" loading="${loadAttr}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" /><div class="thumb-svg-fallback" style="display:none;">${fallback}</div>`;
  };

  window.renderMotorAssetHtml = function (brand, model, fallbackSvg) {
    const url = resolveMotorAssetUrl(brand, model);
    if (!url) return fallbackSvg;
    return `<img class="real-asset" src="${url}" alt="${safeEsc(brand)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" /><div class="thumb-svg-fallback" style="display:none;">${fallbackSvg}</div>`;
  };
})();
