(function () {
  function normKey(s) {
    return String(s || "").toUpperCase().replace(/[^A-Z0-9]/g, "");
  }
  function baseNoExt(path) {
    const fn = String(path || "").split("/").pop() || "";
    return fn.replace(/\.[^.]+$/, "");
  }
  function encodeRelUrl(path) {
    return String(path || "").split("/").map(encodeURIComponent).join("/");
  }
  function resolveModelAssetUrl(code, kind) {
    const manifest = window.ASSETS_MANIFEST || {};
    const list = Array.isArray(manifest[kind]) ? manifest[kind] : [];
    if (!list.length || !code) return "";
    const targetRaw = String(code).trim().toLowerCase();
    const targetNorm = normKey(code);
    const exact = list.find(p => baseNoExt(p).toLowerCase() === targetRaw);
    if (exact) return encodeRelUrl(exact);
    const fuzzy = list.find(p => normKey(baseNoExt(p)) === targetNorm);
    return fuzzy ? encodeRelUrl(fuzzy) : "";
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
    return `<img class="real-asset" src="${url}" alt="${escapeHtml(code)}" loading="${loadAttr}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" /><div class="thumb-svg-fallback" style="display:none;">${fallback}</div>`;
  };
  window.renderMotorAssetHtml = function (brand, model, fallbackSvg) {
    const url = resolveMotorAssetUrl(brand, model);
    if (!url) return fallbackSvg;
    return `<img class="real-asset" src="${url}" alt="${escapeHtml(brand)}" onerror="this.style.display='none';if(this.nextElementSibling)this.nextElementSibling.style.display='block';" /><div class="thumb-svg-fallback" style="display:none;">${fallbackSvg}</div>`;
  };
})();
