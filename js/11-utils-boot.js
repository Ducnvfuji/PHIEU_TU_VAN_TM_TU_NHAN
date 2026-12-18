/* ==========================================================================
       10. MODALS, GOOGLE MAPS & UTILITIES
       ========================================================================== */
    function openGoogleMaps() {
      const addr = (state.projectAddress || "").trim();
      if (!addr) { showToast("Vui lòng nhập địa điểm công trình trước."); return; }
      window.open("https://www.google.com/maps/search/?api=1&query=" + encodeURIComponent(addr), "_blank", "noopener");
    }

    function openCabinModal() {
      openModal("cabinModal");
      renderCabinModalGrid();
    }

    function renderCabinModalGrid() {
      const grid = document.getElementById("cabinModalGrid");
      const q = (document.getElementById("cabinSearchInput")?.value || "").trim().toLowerCase();
      if (!grid) return;
      const filtered = CABIN_MODELS.filter(m => m.toLowerCase().includes(q));
      grid.innerHTML = "";
      filtered.forEach(code => {
        const card = document.createElement("div");
        card.className = "visual-item" + (code === state.cabinModel ? " active" : "");
        card.innerHTML = `
          <div class="visual-thumb ratio-9-16">${typeof renderModelThumb === "function" ? renderModelThumb(code, "cabin") : sampleThumbSvg(code, "cabin")}</div>
          <div class="visual-name">${code}</div>
        `;
        card.addEventListener("click", () => {
          state.cabinModel = code;
          state.cabinModelMode = "Chọn theo mẫu";
          saveAllOptions();
          syncStateToInputs();
          updateAllDynamicUI();
          closeModal("cabinModal");
          showToast(`Đã chọn Model Carbin: ${code}`);
        });
        attachHoldZoom(card, code, "cabin");
        grid.appendChild(card);
      });
    }

    function openModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.add("open");
    }
    function closeModal(id) {
      const el = document.getElementById(id);
      if (el) el.classList.remove("open");
    }

    function openConfirmModal(title, desc, onConfirm) {
      const t = document.getElementById("modalTitle");
      const d = document.getElementById("modalDesc");
      if (t) t.textContent = title;
      if (d) d.textContent = desc;
      pendingConfirmAction = onConfirm;
      openModal("confirmModal");
    }

    let toastTimer = null;
    function showToast(msg) {
      const t = document.getElementById("toast");
      if (!t) return;
      t.textContent = msg;
      t.classList.add("show");
      clearTimeout(toastTimer);
      toastTimer = setTimeout(() => t.classList.remove("show"), 2600);
    }

    function escapeHtml(s) {
      return String(s ?? "")
        .replace(/&/g, "&amp;")
        .replace(/</g, "&lt;")
        .replace(/>/g, "&gt;")
        .replace(/"/g, "&quot;")
        .replace(/'/g, "&#39;");
    }

    /* ==========================================================================
       11. SAFE BOOTSTRAP
       ========================================================================== */
    function bootstrapApp() {
      try {
        // Apply fixed embedded real logo PNG to all logo slots
        if (typeof EMBEDDED_LOGO_DATA_URI === "string" && EMBEDDED_LOGO_DATA_URI.startsWith("data:image/")) {
          document.querySelectorAll(".js-brand-logo").forEach(img => {
            img.src = EMBEDDED_LOGO_DATA_URI;
          });
        } else {
          console.warn("Thiếu hoặc sai định dạng EMBEDDED_LOGO_DATA_URI (kiểm tra js/01-data-logo.js)");
        }

        populateDropdowns();
        loadDraftOptions();
        syncFloorCountAndTravel(false);
        syncStateToInputs();
        bindInputs();
        renderFloorHeightsRow();
        renderNotesEditor();
        renderOptionTabs();
        updateAllDynamicUI();

        const confirmBtn = document.getElementById("modalConfirmBtn");
        if (confirmBtn) {
          confirmBtn.addEventListener("click", () => {
            closeModal("confirmModal");
            if (typeof pendingConfirmAction === "function") {
              const fn = pendingConfirmAction;
              pendingConfirmAction = null;
              fn();
            }
          });
        }

        // Close modals on backdrop click
        document.querySelectorAll(".modal-backdrop").forEach(bd => {
          bd.addEventListener("click", (e) => {
            if (e.target === bd) bd.classList.remove("open");
          });
        });

        // Fixed quick-nav active pill highlight on click & scroll
        const navPills = Array.from(document.querySelectorAll("#quickSectionNav .nav-pill"));
        const secEls = navPills.map(p => document.getElementById(p.dataset.sec)).filter(Boolean);
        const setActivePill = (secId) => {
          navPills.forEach(p => p.classList.toggle("active", p.dataset.sec === secId));
        };
        navPills.forEach(p => {
          p.addEventListener("click", () => setActivePill(p.dataset.sec));
        });
        window.addEventListener("scroll", () => {
          if (currentViewMode !== "edit" || !secEls.length) return;
          const stackEl = document.getElementById("pinnedTopStack");
          const offset = (stackEl ? stackEl.offsetHeight : 130) + 18;
          let currentId = secEls[0].id;
          for (const sec of secEls) {
            if (sec.getBoundingClientRect().top <= offset) {
              currentId = sec.id;
            }
          }
          setActivePill(currentId);
        }, { passive: true });
        // Close popovers on outside click
        document.addEventListener("click", (e) => {
          if (!e.target.closest(".validation-wrap")) closeValidationPopover();
          if (!e.target.closest("#topbarProfileMenu")) closeProfileMenu();
        });

        // Recompute preview fit zoom on resize & auto-restore 100% on Ctrl+P print
        window.addEventListener("resize", () => {
          if (currentViewMode === "preview" && previewZoomMode === "fit") applyPreviewZoom(false);
        });
        window.addEventListener("beforeprint", () => applyPreviewZoom(true));
        window.addEventListener("afterprint", () => applyPreviewZoom(false));
      } catch (err) {
        console.error("Bootstrap error:", err);
      }
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", bootstrapApp);
    } else {
      bootstrapApp();
    }
// Tự động bung toàn bộ mã động cơ khi bấm vào ô Mã hiệu mà không cần xóa tay
(function setupMotorModelPicker() {
  const attach = () => {
    const inp = document.querySelector('input[name="motorModel"], input[list*="motor" i]');
    if (!inp || inp.dataset.pickerBound) return;
    inp.dataset.pickerBound = "1";

    inp.addEventListener("focus", () => {
      if (typeof state !== "undefined" && state.motorBrand === "Loại khác") return;
      if (inp.value.trim() !== "") {
        inp.dataset.prevModel = inp.value;
        inp.value = "";
      }
    });

    inp.addEventListener("blur", () => {
      if (inp.value.trim() === "" && inp.dataset.prevModel) {
        inp.value = inp.dataset.prevModel;
      }
      delete inp.dataset.prevModel;
    });

    inp.addEventListener("change", () => {
      if (inp.value.trim() !== "") {
        inp.dataset.prevModel = inp.value;
      }
    });
  };

  if (document.readyState === "loading") {
    document.addEventListener("DOMContentLoaded", attach);
  } else {
    attach();
  }
})();
function initPinnedTopStack() {
      const stack = document.getElementById("pinnedTopStack");
      const optBar = document.getElementById("pinnedOptionBar");
      const editorView = document.getElementById("editorView");
      if (!stack) return;

      let lastH = -1;
      const syncPinnedLayout = () => {
        if (optBar && editorView) {
          const inEdit = getComputedStyle(editorView).display !== "none";
          optBar.style.display = inEdit ? "" : "none";
        }
        const h = Math.ceil(stack.getBoundingClientRect().height);
        if (h > 0 && h !== lastH) {
          lastH = h;
          document.documentElement.style.setProperty("--pinned-total-h", h + "px");
        }
      };

      syncPinnedLayout();
      window.addEventListener("load", syncPinnedLayout);
      window.addEventListener("resize", syncPinnedLayout, { passive: true });
      if (typeof ResizeObserver === "function") {
        new ResizeObserver(syncPinnedLayout).observe(stack);
      }
      if (typeof MutationObserver === "function") {
        const mo = new MutationObserver(syncPinnedLayout);
        if (editorView) mo.observe(editorView, { attributes: true, attributeFilter: ["style", "class"] });
        mo.observe(document.body, { attributes: true, attributeFilter: ["class"] });
      }
      ["btnModeEdit", "btnModePreview"].forEach(id => {
        const b = document.getElementById(id);
        if (b) b.addEventListener("click", () => requestAnimationFrame(syncPinnedLayout));
      });
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", initPinnedTopStack);
    } else {
      initPinnedTopStack();
    }

    // Fallback an toàn cho menu Hồ sơ (không ghi đè nếu file khác đã định nghĩa)
    if (typeof window.toggleProfileMenu !== "function") {
      window.toggleProfileMenu = function (event) {
        if (event) event.stopPropagation();
        const dd = document.getElementById("topbarProfileDropdown");
        if (dd) dd.classList.toggle("open");
      };
    }
    if (typeof window.closeProfileMenu !== "function") {
      window.closeProfileMenu = function () {
        const dd = document.getElementById("topbarProfileDropdown");
        if (dd) dd.classList.remove("open");
      };
    }

    function updateMotorAutoLock() {
      const brandSel = document.getElementById("selMotorBrand");
      const customInp = document.getElementById("inpMotorBrandCustom");
      const modelInp = document.getElementById("inpMotorModel");
      if (!brandSel) return;

      const isOther = brandSel.value === "Loại khác";
      if (customInp) customInp.style.display = isOther ? "block" : "none";

      if (modelInp) {
        if (isOther) {
          modelInp.removeAttribute("list");
          modelInp.placeholder = "Nhập mã hiệu động cơ tùy chỉnh...";
        } else {
          modelInp.setAttribute("list", "motorModelList");
          modelInp.placeholder = "Mã hiệu động cơ (VD: WJC-450-100)";
        }
      }

      // Hãng có sẵn: làm mờ + readonly các trường tự tính (giá trị vẫn lưu & in bình thường)
      // "Loại khác": mở nhập tay toàn bộ; công thức tổng mét cáp vẫn chạy như cũ
      const autoSelectors = [
        '[data-bind="motorPower"]',
        '[data-bind="controllerType"]',
        '[data-bind="inverterPower"]',
        '[data-bind="ropeStrands"]',
        '[data-bind="ropeDiameter"]',
        '[data-bind="ropeLength"]'
      ];
      autoSelectors.forEach(sel => {
        const el = document.querySelector(sel);
        if (!el) return;
        el.readOnly = !isOther;
        el.classList.toggle("auto-locked", !isOther);
        if (!isOther) el.setAttribute("tabindex", "-1");
        else el.removeAttribute("tabindex");
      });
    }

    document.addEventListener("change", (e) => {
      if (e.target && e.target.id === "selMotorBrand") updateMotorAutoLock();
    });
    document.addEventListener("DOMContentLoaded", () => {
      setTimeout(updateMotorAutoLock, 0);
    });
