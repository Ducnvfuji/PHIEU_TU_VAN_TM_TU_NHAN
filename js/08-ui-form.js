    /* ==========================================================================
       5. PRESS-AND-HOLD ZOOM HANDLER
       ========================================================================== */
    let zoomTimer = null;
    function attachHoldZoom(el, code, kind) {
      const stageClass = kind === "cabin" ? "tall" : (kind === "handrail" ? "rail" : "wide");
      const startHold = () => {
        clearTimeout(zoomTimer);
        zoomTimer = setTimeout(() => {
          const ov = document.getElementById("zoomOverlay");
          const st = document.getElementById("zoomStage");
          const cp = document.getElementById("zoomCaption");
          if (ov && st && cp) {
            st.className = "zoom-stage " + stageClass;
            st.innerHTML = (typeof renderModelThumb === "function")
              ? renderModelThumb(code, kind, { eager: true })
              : sampleThumbSvg(code, kind);
            cp.textContent = code;
            ov.classList.add("show");
          }
        }, 260);
      };
      const endHold = () => {
        clearTimeout(zoomTimer);
        const ov = document.getElementById("zoomOverlay");
        if (ov) ov.classList.remove("show");
      };
      el.addEventListener("mousedown", startHold);
      el.addEventListener("touchstart", startHold, { passive: true });
      el.addEventListener("mouseup", endHold);
      el.addEventListener("mouseleave", endHold);
      el.addEventListener("touchend", endHold);
      el.addEventListener("touchcancel", endHold);
    }

    /* ==========================================================================
       6. POPULATE DROPDOWNS, BINDINGS & DYNAMIC RENDERERS
       ========================================================================== */
    function populateDropdowns() {
      const fillSel = (id, list, mapper) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = list.map(item => {
          const o = mapper ? mapper(item) : { val: item, text: item };
          return `<option value="${escapeHtml(o.val)}">${escapeHtml(o.text)}</option>`;
        }).join("");
      };

      fillSel("selSalesPerson", SALES_LIST);
      fillSel("selDesignerName", DESIGNER_LIST);
      fillSel("selCheckerName", CHECKER_LIST);
      fillSel("selElevatorRole", ELEVATOR_ROLES);
      fillSel("selLoadKg", LOAD_OPTIONS, v => ({ val: v, text: `${v}` }));
      fillSel("selSpeed", SPEED_OPTIONS);
      fillSel("selShaftStructure", SHAFT_STRUCTURE_MAP, x => ({ val: x.label, text: x.label }));
      fillSel("selDoorW", DOOR_W_OPTIONS, v => ({ val: v, text: `${v}` }));

      document.querySelectorAll(".door-type-select").forEach(sel => {
        sel.innerHTML = DOOR_TYPES.map(d => `<option value="${d.code}">${d.code} — ${d.desc}</option>`).join("");
      });
    }

    function syncStateToInputs() {
      document.querySelectorAll("[data-bind]").forEach(el => {
        const key = el.getAttribute("data-bind");
        if (!(key in state)) return;
        if (el.type === "radio") {
          el.checked = String(state[key]) === String(el.value);
        } else if (el.type === "checkbox") {
          el.checked = Boolean(state[key]);
        } else {
          el.value = state[key] ?? "";
        }
      });
    }

    function bindInputs() {
      document.querySelectorAll("[data-bind]").forEach(el => {
        const key = el.getAttribute("data-bind");
        const handler = () => {
          if (el.type === "radio") {
            if (el.checked) state[key] = el.value;
          } else if (el.type === "checkbox") {
            state[key] = el.checked;
          } else if (el.type === "number") {
            state[key] = el.value === "" ? "" : Number(el.value);
          } else {
            state[key] = el.value;
          }
          handleFieldSideEffects(key);
          saveAllOptions();
          updateAllDynamicUI();
          renderOptionTabs();
        };
        el.addEventListener("input", handler);
        el.addEventListener("change", handler);
      });
    }

    function handleFieldSideEffects(key) {
      if (key === "elevatorRole") {
        if (state.elevatorRole === "Thang Homelift") {
          state.cabinH = 2150;
          state.doorH = 2000;
          state.cwtMatConcrete = false;
          state.cwtMatSteel = true;
          state.cwtWeightNote = "Khối lượng: 100% bo thép";
          state.safetyGearPos = "Bố trí theo thang homelift";
          state.pulleyPos = "Bố trí theo thang homelift";
        } else {
          if (state.cabinH === 2150) state.cabinH = 2350;
          if (state.doorH === 2000) state.doorH = 2100;
          if (state.safetyGearPos === "Bố trí theo thang homelift") state.safetyGearPos = "Phía dưới Cabin";
          if (state.pulleyPos === "Bố trí theo thang homelift") state.pulleyPos = "Phía trên Cabin";
        }
        syncStateToInputs();
      }

      if (key === "shaftStructure") {
        const found = SHAFT_STRUCTURE_MAP.find(x => x.label === state.shaftStructure);
        if (found) state.machineBeamType = found.beam;
        syncStateToInputs();
      }

      if (key === "floors") {
        const f = Math.max(2, Number(state.floors) || 2);
        state.stops = f;
        state.doors = f;
        syncFloorCountAndTravel(false);
        syncStateToInputs();
        renderFloorHeightsRow();
      }

      if (key === "avgFloorHeight") {
        syncFloorCountAndTravel(true);
        syncStateToInputs();
        renderFloorHeightsRow();
      }

      if (key === "floorLabels") {
        renderFloorHeightsRow();
      }

      if (["shaftW", "shaftD", "steelInnerW", "steelInnerD", "machineRoom", "cwtPosition", "loadKg", "shaftStructure", "elevatorRole", "autoCalcCabin"].includes(key)) {
        if (state.autoCalcCabin) {
          const rec = calcRecommendedCabin();
          if (rec) {
            state.cabinW = rec.wStd;
            state.cabinD = rec.dStd;
            syncStateToInputs();
          }
        }
      }
      if (["loadKg", "speed"].includes(key)) {
        applyCatalogSuggestion(false);
      }
      if (key === "motorBrand" && state.motorBrand !== "Loại khác") {
        applyCatalogSuggestion(false);
      }
      if (key === "motorModel") {
        onMotorModelSelected();
      }

      if (["ohHeight", "pitDepth", "ropeStrands", "tractionRatio"].includes(key)) {
        recalcRopeLength(false);
      }

      if (["loadKg", "speed", "floors", "stops", "doors", "doorCabinType", "elevatorRole"].includes(key)) {
        autoGenerateElevatorCode();
      }

      if (key === "pulleyPos") {
        // Sync both top & bottom radio sets bound to pulleyPos
        document.querySelectorAll('[data-bind="pulleyPos"]').forEach(r => {
          r.checked = r.value === state.pulleyPos;
        });
      }
    }

    function quickPickLoad(val) {
      state.loadKg = val;
      syncStateToInputs();
      handleFieldSideEffects("loadKg");
      saveAllOptions();
      updateAllDynamicUI();
      renderOptionTabs();
    }

    function quickPickSpeed(val) {
      state.speed = String(val);
      syncStateToInputs();
      handleFieldSideEffects("speed");
      saveAllOptions();
      updateAllDynamicUI();
      renderOptionTabs();
    }

    function renderFloorHeightsRow() {
      const container = document.getElementById("floorHeightsRow");
      if (!container) return;
      const fCount = Math.max(2, Number(state.floors) || 2);
      const labelsRaw = String(state.floorLabels || "").split(",").map(s => s.trim()).filter(Boolean);
      const segments = fCount - 1;
      if (!Array.isArray(state.floorHeights) || state.floorHeights.length !== segments) {
        syncFloorCountAndTravel(false);
      }

      container.innerHTML = "";
      for (let i = 0; i < segments; i++) {
        const rawLbl = labelsRaw[i] || String(i + 1);
        const lbl = /F$/i.test(rawLbl) ? rawLbl : `${rawLbl}F`;
        const wrap = document.createElement("div");
        wrap.className = "floor-chip-input";
        wrap.innerHTML = `<span>${escapeHtml(lbl)}</span><input type="number" step="50" value="${state.floorHeights[i] ?? 3400}" />`;
        const inp = wrap.querySelector("input");
        inp.addEventListener("input", () => {
          state.floorHeights[i] = Number(inp.value) || 0;
          const total = state.floorHeights.reduce((a, b) => a + (Number(b) || 0), 0);
          state.travelHeight = total;
          state.avgFloorHeight = segments > 0 ? Math.round(total / segments) : 3400;
          const avgEl = document.querySelector('[data-bind="avgFloorHeight"]');
          const trvEl = document.querySelector('[data-bind="travelHeight"]');
          if (avgEl) avgEl.value = state.avgFloorHeight;
          if (trvEl) trvEl.value = state.travelHeight;
          recalcRopeLength(false);
          updateFloorSummaryPreview();
          saveAllOptions();
        });
        container.appendChild(wrap);
      }
      updateFloorSummaryPreview();
    }

    function updateFloorSummaryPreview() {
      const el = document.getElementById("floorSummaryPreview");
      if (el) el.textContent = formatGroupedFloorHeights();
    }

    function renderVisualGallery(containerId, list, activeVal, ratioClass, kind, visible, onPick) {
      const el = document.getElementById(containerId);
      if (!el) return;
      el.style.display = visible ? "grid" : "none";
      if (!visible) return;
      el.innerHTML = "";
      list.forEach(code => {
        const card = document.createElement("div");
        card.className = "visual-item" + (code === activeVal ? " active" : "");
        card.innerHTML = `
          <div class="visual-thumb ${ratioClass}">${typeof renderModelThumb === "function" ? renderModelThumb(code, kind) : sampleThumbSvg(code, kind)}</div>
          <div class="visual-name" title="${code}">${code}</div>
        `;
        card.addEventListener("click", () => onPick(code));
        attachHoldZoom(card, code, kind);
        el.appendChild(card);
      });
    }

    function renderNotesEditor() {
      const box = document.getElementById("notesEditorContainer");
      if (!box) return;
      box.innerHTML = "";
      const list = Array.isArray(state.notes) ? state.notes : [];
      list.forEach((txt, idx) => {
        const row = document.createElement("div");
        row.className = "note-item-row";
        row.innerHTML = `
          <span class="note-num-badge">${idx + 1}</span>
          <textarea rows="2" placeholder="Nhập nội dung lưu ý...">${escapeHtml(txt)}</textarea>
          ${list.length > 1 ? `<button type="button" class="note-del-btn" title="Xóa dòng này" onclick="removeNoteItem(${idx})">✕</button>` : ""}
        `;
        const ta = row.querySelector("textarea");
        ta.addEventListener("input", () => {
          state.notes[idx] = ta.value;
          saveAllOptions();
        });
        box.appendChild(row);
      });
    }

    function addNoteItem() {
      if (!Array.isArray(state.notes)) state.notes = [];
      state.notes.push("");
      saveAllOptions();
      renderNotesEditor();
      const box = document.getElementById("notesEditorContainer");
      if (box && box.lastElementChild) {
        const lastTa = box.lastElementChild.querySelector("textarea");
        if (lastTa) {
          lastTa.focus();
          lastTa.scrollIntoView({ behavior: "smooth", block: "center" });
        }
      }
      showToast(`Đã thêm dòng lưu ý số ${state.notes.length}.`);
    }

    function removeNoteItem(idx) {
      if (!Array.isArray(state.notes) || state.notes.length <= 1) return;
      state.notes.splice(idx, 1);
      saveAllOptions();
      renderNotesEditor();
    }

    function updateAllDynamicUI() {
      // Quick chips active state
      document.querySelectorAll("[data-qload]").forEach(b => b.classList.toggle("active", Number(b.getAttribute("data-qload")) === Number(state.loadKg)));
      document.querySelectorAll("[data-qspeed]").forEach(b => b.classList.toggle("active", b.getAttribute("data-qspeed") === String(state.speed)));

      // Speed m/ph
      const spEl = document.getElementById("speedMpmDisplay");
      if (spEl) spEl.value = Math.round((Number(state.speed) || 0) * 60);

      // Steel vs Concrete shaft visibility
      const steel = isSteelShaft();
      const lblRaw = document.getElementById("lblShaftRaw");
      if (lblRaw) lblRaw.textContent = steel ? "Hố thang chờ thô lắp khung (W × D)" : "Kích thước hố thang chờ thô (W × D)";
      const setDisp = (id, v) => { const x = document.getElementById(id); if (x) x.style.display = v; };
      setDisp("boxSteelOuter", steel ? "flex" : "none");
      setDisp("boxSteelInner", steel ? "flex" : "none");
      setDisp("boxConcreteNotice", steel ? "none" : "flex");
      setDisp("steelFrameFields", steel ? "grid" : "none");
      setDisp("steelHiddenNotice", steel ? "none" : "block");

      if (!steel) {
        const cHint = document.getElementById("concreteShaftHint");
        if (cHint) {
          cHint.innerHTML = `ℹ️ Kết cấu <b>${escapeHtml(state.shaftStructure)}</b> — ẩn mục Phủ bì/Lọt lòng khung thép. Quy đổi thông thủy bội 50 để tính Cabin: <b>${floor50(state.shaftW)} × ${floor50(state.shaftD)} mm</b>.`;
        }
      }

      // MRL vs MR
      const isMRL = state.machineRoom === "Thang không phòng máy";
      setDisp("boxBeamHeight", isMRL ? "flex" : "none");
      setDisp("boxRoomHeight", isMRL ? "none" : "flex");

      // Combined Cabin Hint (Formula + Exact Unrounded Area)
      const rec = calcRecommendedCabin();
      const areaInfo = analyzeCabinArea();
      const combEl = document.getElementById("cabinCombinedHint");
      if (combEl) {
        let line1 = "";
        let isWarn = areaInfo.status !== "ok";
        if (rec) {
          const diff = Number(state.cabinW) !== rec.wStd || Number(state.cabinD) !== rec.dStd;
          if (diff) isWarn = true;
          line1 = diff
            ? `⚠️ Đang nhập <b>${state.cabinW}×${state.cabinD} mm</b> khác công thức chuẩn từ ${rec.source} (${rec.wBase}×${rec.dBase}): <b>W = ${rec.wStd} mm, D = ${rec.dStd} mm</b>.`
            : `✓ Khớp công thức chuẩn từ ${rec.source} (${rec.wBase}×${rec.dBase} → Cabin ${rec.wStd}×${rec.dStd} mm).`;
        } else {
          line1 = `ℹ️ Vai trò <b>${escapeHtml(state.elevatorRole)}</b>: nhập kích thước Cabin thủ công.`;
        }
        combEl.className = isWarn ? "hint-box warn" : "hint-box ok";
        combEl.innerHTML = `<div>${line1}</div><div style="margin-top:3px;">${areaInfo.msg}</div>`;
      }

      // Door CO safety check
      const eff = getEffectiveShaft();
      const doorEl = document.getElementById("doorCoHint");
      if (doorEl) {
        if (state.doorCabinType === "CO") {
          const dw = Number(state.doorW) || 0;
          const needW = dw * 2 + 100;
          const ok = dw >= 600 && eff.w >= needW;
          doorEl.className = ok ? "hint-box ok" : "hint-box danger";
          doorEl.innerHTML = ok
            ? `✓ Cửa CO đạt an toàn: ${dw}×2 + 100 = <b>${needW} mm</b> ≤ ${eff.w} mm (${eff.source}).`
            : `⚠️ Không đạt an toàn cửa CO: cần W ${eff.source} ≥ <b>${needW} mm</b> (hiện tại ${eff.w} mm).`;
        } else {
          doorEl.className = "hint-box";
          doorEl.innerHTML = `Loại cửa cabin đang chọn: <b>${escapeHtml(state.doorCabinType)}</b>.`;
        }
      }

      // QCVN 02:2019 Box
      const qcvn = evaluateQCVN();
      const qBox = document.getElementById("qcvnBox");
      if (qBox) {
        qBox.className = qcvn.ok ? "hint-box ok" : "hint-box warn";
        qBox.innerHTML = `
          <div style="font-weight:800;margin-bottom:4px;">${qcvn.ok ? "✓ ĐẠT CHUẨN" : "⚠️ CẢNH BÁO"} ĐỐI CHIẾU QCVN 02:2019 &amp; TCVN 6396-20:2017:</div>
          <div>${qcvn.notes.join("<br/>")}</div>
          ${qcvn.issues.length ? `<div style="margin-top:5px;color:var(--danger);font-weight:700;">• ${qcvn.issues.join("<br/>• ")}</div>` : ""}
        `;
      }

      // Motor & Comp chain
      renderMotorThumb();
      updateMotorModelDatalist();
      if (typeof updateMotorAutoLock === "function") updateMotorAutoLock();
      if (typeof updateRailSpeedHint === "function") updateRailSpeedHint();
      renderCadPlan();
      const noChain = state.compChainUse === "Không sử dụng";
      const ct = document.getElementById("inpChainType");
      const cl = document.getElementById("inpChainLen");
      if (ct) ct.disabled = noChain;
      if (cl) cl.disabled = noChain;

      // Model Carbin right hero preview
      const isPickMode = state.cabinModelMode === "Chọn theo mẫu";
      setDisp("btnPickCabinModel", isPickMode ? "inline-flex" : "none");
      const heroThumb = document.getElementById("selectedCabinThumb");
      const heroName = document.getElementById("selectedCabinName");
      if (heroThumb && heroName) {
        if (isPickMode) {
          heroThumb.style.display = "block";
          heroThumb.innerHTML = (typeof renderModelThumb === "function")
            ? renderModelThumb(state.cabinModel || "FJA-C03-TC", "cabin", { eager: true })
            : sampleThumbSvg(state.cabinModel || "FJA-C03-TC", "cabin");
          heroName.textContent = state.cabinModel || "FJA-C03-TC";
          // Re-bind zoom on hero thumb cleanly by cloning
          const clone = heroThumb.cloneNode(true);
          heroThumb.parentNode.replaceChild(clone, heroThumb);
          attachHoldZoom(clone, state.cabinModel || "FJA-C03-TC", "cabin");
        } else {
          heroThumb.style.display = "none";
          heroName.textContent = "Do Kinh doanh chỉ định";
        }
      }

      // Walls material visibility
      setDisp("selWallFrontMat", state.wallFrontMode === "Do kinh doanh chỉ định" ? "block" : "none");
      setDisp("selWallSideMat", state.wallSideMode === "Do kinh doanh chỉ định" ? "block" : "none");
      setDisp("selWallBackMat", state.wallBackMode === "Do kinh doanh chỉ định" ? "block" : "none");

      // Galleries (Floor & Ceiling identical 4:3 compact 50% size; Handrail 1 row)
      renderVisualGallery("floorGallery", FLOOR_MODELS, state.cabinFloorModel, "ratio-4-3", "floor",
        state.cabinFloorMode === "Fuji cung cấp theo model chỉ định",
        (id) => { state.cabinFloorModel = id; saveAllOptions(); updateAllDynamicUI(); }
      );

      renderVisualGallery("ceilingGallery", CEILING_MODELS, state.cabinCeilingModel, "ratio-4-3", "ceiling",
        state.cabinCeilingMode === "Fuji cung cấp theo model chỉ định",
        (id) => { state.cabinCeilingModel = id; saveAllOptions(); updateAllDynamicUI(); }
      );

      const showHR = state.handrailMode === "Tùy chọn mẫu";
      setDisp("handrailQtyBox", showHR ? "flex" : "none");
      renderVisualGallery("handrailGallery", HANDRAIL_MODELS, state.handrailModel, "ratio-handrail", "handrail",
        showHR,
        (id) => { state.handrailModel = id; saveAllOptions(); updateAllDynamicUI(); }
      );

      // Fire Standard red highlight when not "Cửa thường"
      const fireSel = document.getElementById("selFireStandard");
      const fireHint = document.getElementById("fireStdHint");
      const isFireRated = state.fireStandard && state.fireStandard !== "Cửa thường";
      if (fireSel) fireSel.classList.toggle("fire-alert", isFireRated);
      if (fireHint) {
        if (isFireRated) {
          fireHint.className = "hint-box danger";
          fireHint.innerHTML = `🔥 Tiêu chuẩn chống cháy <b>${escapeHtml(state.fireStandard)}</b> sẽ được in nổi bật <b>màu đỏ</b> trên biểu mẫu.`;
        } else {
          fireHint.className = "hint-box";
          fireHint.textContent = "";
        }
      }
    }

