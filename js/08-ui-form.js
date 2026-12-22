    /* ==========================================================================
       5. PRESS-AND-HOLD ZOOM HANDLER
       ========================================================================== */
    let zoomTimer = null;
    function cancelHoldZoom() {
      clearTimeout(zoomTimer);
      zoomTimer = null;
      const ov = document.getElementById("zoomOverlay");
      if (ov) ov.classList.remove("show");
    }
    window.addEventListener("scroll", cancelHoldZoom, { passive: true, capture: true });

    function attachHoldZoom(el, code, kind) {
      const stageClass = kind === "cabin" ? "tall" : (kind === "handrail" ? "rail" : "wide");
      let startX = 0;
      let startY = 0;
      let moved = false;

      const startHold = (e) => {
        if (e && e.type === "mousedown" && e.button !== 0) return;
        clearTimeout(zoomTimer);
        moved = false;
        if (e && e.touches && e.touches.length) {
          startX = e.touches[0].clientX;
          startY = e.touches[0].clientY;
        } else {
          startX = e ? e.clientX : 0;
          startY = e ? e.clientY : 0;
        }
        zoomTimer = setTimeout(() => {
          if (moved) return;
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

      const onTouchMove = (e) => {
        if (!e || !e.touches || !e.touches.length) {
          moved = true;
          cancelHoldZoom();
          return;
        }
        const dx = Math.abs(e.touches[0].clientX - startX);
        const dy = Math.abs(e.touches[0].clientY - startY);
        if (dx > 8 || dy > 8) {
          moved = true;
          cancelHoldZoom();
        }
      };

      el.addEventListener("mousedown", startHold);
      el.addEventListener("touchstart", startHold, { passive: true });
      el.addEventListener("touchmove", onTouchMove, { passive: true });
      el.addEventListener("wheel", cancelHoldZoom, { passive: true });
      el.addEventListener("mouseup", cancelHoldZoom);
      el.addEventListener("mouseleave", cancelHoldZoom);
      el.addEventListener("touchend", cancelHoldZoom);
      el.addEventListener("touchcancel", cancelHoldZoom);
      el.addEventListener("contextmenu", (e) => e.preventDefault());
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
          } else if (el.type === "number" || key === "compChainDia" || key === "compChainStrands") {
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

    function applyDefaultBuffers() {
      if (state.elevatorRole === "Thang Homelift") {
        state.bufferCabin = "Cao su";
        state.bufferCwt = "Cao su";
      } else if (state.motorBrand === "FUJI-JAPAN (FEGL)") {
        state.bufferCabin = "Thủy lực";
        state.bufferCwt = "Thủy lực";
      } else {
        state.bufferCabin = "Thủy lực";
        state.bufferCwt = "Cao su";
      }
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
          state.cwtType = "Tiêu chuẩn";
          state.cwtMatConcrete = true;
          state.cwtMatSteel = false;
          state.cwtWeightNote = "Nhà máy xác định theo tải trọng thang";
          if (state.safetyGearPos === "Bố trí theo thang homelift") state.safetyGearPos = "Phía dưới Cabin";
          if (state.pulleyPos === "Bố trí theo thang homelift") state.pulleyPos = "Phía trên Cabin";
        }
        applyDefaultBuffers();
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
        const prevMotorBrand = state.motorBrand;
        applyCatalogSuggestion(false);
        if (state.motorBrand !== prevMotorBrand) {
          applyDefaultBuffers();
          syncStateToInputs();
        }
      }
      if (key === "motorBrand") {
        if (state.motorBrand !== "Loại khác") {
          applyCatalogSuggestion(false);
        }
        applyDefaultBuffers();
        syncStateToInputs();
      }
      if (key === "motorModel") {
        const prevMotorBrand = state.motorBrand;
        onMotorModelSelected();
        if (state.motorBrand !== prevMotorBrand) {
          applyDefaultBuffers();
          syncStateToInputs();
        }
      }

      if (["ohHeight", "pitDepth", "ropeStrands", "tractionRatio"].includes(key)) {
        recalcRopeLength(false);
      }

      if (typeof applyCompChainAuto === "function") {
        const compAutoKeys = [
          "floors", "avgFloorHeight", "ohHeight", "pitDepth",
          "tractionRatio", "speed", "loadKg", "motorBrand", "motorModel",
          "ropeStrands", "ropeDiameter",
          "travelCableQty", "travelCableKgPerM", "ropeExtraLen", "ropeEndTieLen",
          "chainExtraLen", "compRatioMin", "compRatioMax"
        ];
        if (compAutoKeys.includes(key)) {
          applyCompChainAuto(state, "auto");
          syncCompChainInputs();
        } else if (key === "compChainDia" || key === "compChainStrands") {
          applyCompChainAuto(state, "keepChoice");
          syncCompChainInputs();
        } else if (key === "compChainUse") {
          applyCompChainAuto(state, "fillIfEmpty");
          syncCompChainInputs();
        }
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
          if (typeof applyCompChainAuto === "function") {
            applyCompChainAuto(state, "auto");
            syncCompChainInputs();
            updateCompChainUI();
          }
          if (typeof updateValidationStatusBar === "function") updateValidationStatusBar();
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

    /* ==========================================================================
       6B. MẪU LƯU Ý TỰ ĐỘNG (ĐỀ MỤC 6)
       ========================================================================== */
    const NOTE_TEMPLATES = [
      {
        id: "mr",
        title: "THANG CÓ PHÒNG MÁY",
        mode: "replace",
        items: [
          "Chừa các lỗ trên sàn phòng máy theo bản vẽ FujiAlpha cung cấp.",
          "Chủ đầu tư lắp cửa phòng máy có khóa và lắp đèn chiếu sáng trong phòng máy.",
          "Chủ đầu tư làm lối đi hoặc cầu thang bộ lên phòng máy."
        ]
      },
      {
        id: "mrl",
        title: "THANG KHÔNG PHÒNG MÁY",
        mode: "replace",
        items: [
          "Lắp cửa tại vị trí dầm đặt máy để thi công lắp đặt và đảm bảo có lối tiếp cận cửa vào hố thang.",
          "Làm cầu thang hoặc thang kỹ thuật tiếp cận vị trí lắp đặt động cơ phục vụ lắp đặt, bảo trì bảo dưỡng.",
          "Dầm đặt máy tại 4 mặt hố thang phải đồng cấp và đảm bảo chịu lực theo bản vẽ thang máy.",
          "Bổ sung hoặc đục các lỗ để lắp cửa tầng, hộp gọi tầng, các lỗ gác dầm động cơ trên đỉnh hố thang theo bản vẽ.",
          "Hoàn thiện phần xây dựng liên quan tới giếng thang sau khi bên nhà thầu thang máy thi công lắp đặt.",
          "Các hạng mục nhà thầu thang máy thi công như: các vị trí lắp hộp gọi tầng, cửa tầng, lỗ gác dầm động cơ, v.v."
        ]
      },
      {
        id: "mrl-steel-indoor",
        title: "THANG KHÔNG PHÒNG MÁY + KHUNG THÉP TRONG NHÀ",
        mode: "replace",
        items: [
          "Khung thép được lắp đặt từ Pit đến hết OH.",
          "Khung giếng thang ốp kính khuôn tranh từ tầng 1 tới hết khung thép trừ vị trí đặt máy.",
          "Vị trí đặt máy ốp inox mặt trước & sau cao 300mm hoặc kính có cắt khuyết.",
          "Ốp bao che bao gồm cả tum thang và tấm che nóc thang máy.",
          "Nhà thầu cung cấp khung, kính và cửa nhôm (kính) tiếp cận khu vực đặt động cơ.",
          "Chủ đầu tư hoàn thiện khe hở giữa khung giếng thang - công trình sau khi lắp xong thang.",
          "Khối lượng khung thép theo bảng khối lượng đi kèm."
        ]
      },
      {
        id: "mrl-steel-indoor-outdoor-top",
        title: "THANG KHÔNG PHÒNG MÁY + KHUNG THÉP TRONG NHÀ - TUM NGOÀI TRỜI",
        mode: "replace",
        items: [
          "Khung thép được lắp đặt từ Pit đến hết OH.",
          "Khung giếng thang ốp kính khuôn tranh từ tầng 1 tới hết khung thép.",
          "Tum thang chủ đầu tư xây bao che ngoài trời hoặc ốp kính phủ theo yêu cầu kỹ thuật từ nhà thầu thang máy.",
          "Chủ đầu tư bố trí cửa tiếp cận tum thang máy tại vị trí đặt động cơ.",
          "Chủ đầu tư hoàn thiện khe hở giữa khung giếng thang - công trình sau khi lắp xong thang.",
          "Khối lượng khung thép theo bảng khối lượng đi kèm."
        ]
      },
      {
        id: "mrl-steel-outdoor",
        title: "THANG KHÔNG PHÒNG MÁY + KHUNG THÉP NGOÀI TRỜI",
        mode: "replace",
        items: [
          "Ốp kính cường lực chịu nhiệt 2 lớp bao quanh giếng thang đến vị trí gác máy.",
          "Từ điểm gác máy ốp kính Solar cường lực 2 lớp chịu nhiệt xung quanh và nóc giếng thang.",
          "Nhà thầu cung cấp khung, kính và cửa nhôm (kính) tiếp cận khu vực đặt động cơ.",
          "Chủ đầu tư hoàn thiện khe hở giữa khung giếng thang - công trình sau khi lắp xong thang.",
          "Khối lượng khung thép theo bảng khối lượng đi kèm."
        ]
      },
      {
        id: "mrl-steel-homelift",
        title: "THANG KHÔNG PHÒNG MÁY + KHUNG THÉP TRONG NHÀ - HOMELIFT",
        mode: "replace",
        items: [
          "Khung thép được lắp đặt từ Pit đến hết OH.",
          "Khung giếng thang ốp kính khuôn tranh từ tầng 1 tới hết khung thép trừ vị trí đặt máy.",
          "Vị trí đặt máy ốp inox mặt trước & sau cao 300mm hoặc kính có cắt khuyết.",
          "Nhà thầu cung cấp khung, kính và cửa nhôm (kính) tiếp cận khu vực đặt động cơ.",
          "Chủ đầu tư hoàn thiện khe hở giữa khung giếng thang - công trình sau khi lắp xong thang.",
          "Thang có tốc độ chạy 0.3 m/s theo QCVN 32:2018/BLĐTBXH.",
          "Nhà máy cấp thêm 1 thiết bị chặn cơ khí (cột chống) đảm bảo khoảng không gian giữa đáy giếng thang và cabin phải chứa được một khối chữ nhật kích thước nhỏ nhất 1370×450×600 mm hoặc 600×500×1290 mm (theo mục 3.3.2 - QCVN 32:2018/BLĐTBXH).",
          "Nhà máy thiết kế tay nối cáp G.O.V đảm bảo không va chạm với đối trọng G.O.V khi lắp đặt.",
          "Khối lượng khung thép theo bảng khối lượng đi kèm."
        ]
      },
      {
        id: "low-pit",
        title: "PIT THẤP <= 1000mm",
        mode: "append",
        items: [
          "Thang máy có Pit thấp không đảm bảo cao độ hố Pit theo QCVN 02:2019/BLĐTBXH.",
          "Công trình kiểm định tư nhân do không đảm bảo không gian an toàn phía trên (dưới) giếng thang.",
          "Nhà máy thiết kế tay nối cáp G.O.V đảm bảo không va chạm với đối trọng G.O.V khi lắp đặt."
        ]
      }
    ];

    function renderNoteTemplateMenu() {
      const dd = document.getElementById("noteTplDropdown");
      if (!dd) return;
      const replaceCards = NOTE_TEMPLATES.filter(t => t.mode !== "append");
      const appendCards = NOTE_TEMPLATES.filter(t => t.mode === "append");
      const buildCard = (t) => {
        const isAppend = t.mode === "append";
        return `
          <button type="button" class="note-tpl-card${isAppend ? " is-append" : ""}" role="menuitem" onclick="applyNoteTemplate('${escapeHtml(t.id)}')">
            <span class="note-tpl-title">${escapeHtml(t.title)}</span>
            <span class="note-tpl-meta">
              <span>${t.items.length} mục lưu ý</span>
              <span class="note-tpl-badge${isAppend ? " append" : ""}">${isAppend ? "+ Cộng thêm vào cuối" : "Điền từ mục 7"}</span>
            </span>
          </button>
        `;
      };
      dd.innerHTML = `
        <div class="note-tpl-head">
          Chọn mẫu cấu hình để giữ nguyên <b>6 mục lưu ý đầu</b> và tự điền từ <b>mục 7</b>. Thẻ <b>PIT THẤP</b> sẽ cộng thêm vào cuối mà không ghi đè.
        </div>
        ${replaceCards.map(buildCard).join("")}
        ${appendCards.length ? `<div class="note-tpl-divider"></div>${appendCards.map(buildCard).join("")}` : ""}
      `;
    }

    function toggleNoteTemplateMenu(e) {
      if (e) e.stopPropagation();
      const dd = document.getElementById("noteTplDropdown");
      const btn = document.getElementById("btnNoteTplMenu");
      if (!dd) return;
      if (!dd.hasChildNodes()) renderNoteTemplateMenu();
      const willOpen = !dd.classList.contains("open");
      dd.classList.toggle("open", willOpen);
      if (btn) btn.setAttribute("aria-expanded", String(willOpen));
    }

    function closeNoteTemplateMenu() {
      const dd = document.getElementById("noteTplDropdown");
      const btn = document.getElementById("btnNoteTplMenu");
      if (dd) dd.classList.remove("open");
      if (btn) btn.setAttribute("aria-expanded", "false");
    }

    function applyNoteTemplate(tplId) {
      const tpl = NOTE_TEMPLATES.find(t => t.id === tplId);
      if (!tpl) return;
      if (!Array.isArray(state.notes)) state.notes = [];

      if (tpl.mode === "append") {
        const existing = new Set(state.notes.map(x => String(x || "").trim()).filter(Boolean));
        const toAdd = tpl.items.filter(line => !existing.has(line.trim()));
        closeNoteTemplateMenu();
        if (!toAdd.length) {
          showToast(`Các lưu ý "${tpl.title}" đã có sẵn trong danh sách.`);
          return;
        }
        state.notes.push(...toAdd);
        saveAllOptions();
        renderNotesEditor();
        const box = document.getElementById("notesEditorContainer");
        if (box && box.lastElementChild) {
          box.lastElementChild.scrollIntoView({ behavior: "smooth", block: "nearest" });
        }
        showToast(`Đã cộng thêm ${toAdd.length} lưu ý "${tpl.title}".`);
        return;
      }

      const base = state.notes.slice(0, 6);
      state.notes = base.concat(tpl.items);
      saveAllOptions();
      renderNotesEditor();
      closeNoteTemplateMenu();
      const box = document.getElementById("notesEditorContainer");
      if (box && box.children[base.length]) {
        box.children[base.length].scrollIntoView({ behavior: "smooth", block: "nearest" });
      }
      showToast(`Đã điền ${tpl.items.length} lưu ý mẫu "${tpl.title}" từ mục ${base.length + 1} (giữ nguyên ${base.length} mục đầu).`);
    }

    document.addEventListener("DOMContentLoaded", renderNoteTemplateMenu);
    document.addEventListener("click", (e) => {
      const menu = document.getElementById("noteTplMenu");
      if (menu && !menu.contains(e.target)) {
        closeNoteTemplateMenu();
      }
    });
    document.addEventListener("keydown", (e) => {
      if (e.key === "Escape") closeNoteTemplateMenu();
    });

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

    function syncCompChainInputs() {
      const active = document.activeElement;
      const map = [
        ["selCompChainUse", "compChainUse"],
        ["inpChainType", "compChainType"],
        ["selCompChainDia", "compChainDia"],
        ["selCompChainStrands", "compChainStrands"],
        ["inpChainLen", "compChainLength"]
      ];
      map.forEach(([id, key]) => {
        const el = document.getElementById(id);
        if (!el || el === active) return;
        const nextVal = state[key] ?? "";
        if (String(el.value) !== String(nextVal)) el.value = nextVal;
      });
    }

    function onAutoCatalogApplied() {
      if (typeof applyCompChainAuto === "function") {
        applyCompChainAuto(state, "auto");
        syncCompChainInputs();
      }
      saveAllOptions();
      updateAllDynamicUI();
      renderOptionTabs();
    }

    function recalcCompChainManual() {
      if (typeof applyCompChainAuto !== "function") return;
      const res = applyCompChainAuto(state, "auto");
      syncCompChainInputs();
      saveAllOptions();
      updateAllDynamicUI();
      if (res.isCompRopeRequired) {
        showToast("Tốc độ > 3 m/s: đã tự chuyển Mục 26 sang Cáp bù tải (KL do nhà cung cấp tính toán).");
      } else if (state.compChainUse === "Có sử dụng" && res.hasValidChainPick) {
        showToast(`Đã chọn tự động ${state.compChainType || "FWBS"} ${res.selStrands} sợi Ø${res.selDia} — Tổng ${res.totalChainLenM} m (${res.pct}%).`);
      } else if (!res.ropeDiaFound) {
        showToast(`Chưa có đơn trọng kg/m cho cáp tải Ø${res.ropeDia} mm trong bảng tra.`);
      } else {
        showToast("Chưa vượt ngưỡng nội bộ cần xích — giữ Không sử dụng.");
      }
    }

    function applyCompChainSuggestion(strands, dia) {
      if (typeof applyCompChainAuto !== "function") return;
      state.compChainUse = "Có sử dụng";
      if (!state.compChainType || state.compChainType === "Cáp bù tải") state.compChainType = "FWBS";
      state.compChainStrands = Number(strands);
      state.compChainDia = Number(dia);
      applyCompChainAuto(state, "keepChoice");
      syncCompChainInputs();
      saveAllOptions();
      updateAllDynamicUI();
      showToast(`Đã áp dụng ${state.compChainStrands} sợi Ø${state.compChainDia} — Tổng ${state.compChainLength} m.`);
    }

    function updateCompChainUI() {
      if (typeof ensureCompChainDefaults === "function") ensureCompChainDefaults(state);
      if (typeof calcCompChain !== "function") return;

      const res = calcCompChain(state);
      const titleEl = document.getElementById("lblCompChainTitle");
      const boxEl = document.getElementById("boxCompChain");
      const useEl = document.getElementById("selCompChainUse");
      const specsWrap = document.getElementById("compChainSpecFields");
      const ropeNotice = document.getElementById("compRopeVendorNotice");
      const btnRecalc = document.getElementById("btnRecalcCompChain");
      const hintEl = document.getElementById("compChainHint");
      const ct = document.getElementById("inpChainType");
      const cd = document.getElementById("selCompChainDia");
      const cs = document.getElementById("selCompChainStrands");
      const cl = document.getElementById("inpChainLen");

      // Sync if v > 3 m/s forces Comp Rope mode even on newly opened old .json files
      if (res.isCompRopeRequired) {
        state.compChainUse = "Có sử dụng";
        state.compChainType = "Cáp bù tải";
        state.compChainLength = "";
        if (titleEl) titleEl.textContent = "Cáp bù tải";
        if (boxEl) boxEl.classList.add("is-comp-rope");
        if (useEl) {
          useEl.value = "Có sử dụng";
          useEl.disabled = true;
        }
        if (specsWrap) specsWrap.style.display = "none";
        if (ropeNotice) ropeNotice.style.display = "flex";
        if (btnRecalc) btnRecalc.style.display = "none";
        if (hintEl) {
          hintEl.className = "hint-box danger comp-chain-hint";
          hintEl.innerHTML = `<div><b>⚠️ Cáp bù tải:</b> Tốc độ <b>${escapeHtml(String(res.speedVal))} m/s &gt; 3 m/s</b> — theo tiêu chuẩn bắt buộc dùng cáp bù tải. Khối lượng do nhà cung cấp tính toán.</div>`;
        }
        return;
      }

      // Normal Chain mode (v <= 3 m/s)
      if (titleEl) titleEl.textContent = "Xích bù tải";
      if (boxEl) boxEl.classList.remove("is-comp-rope");
      if (useEl) useEl.disabled = false;
      if (specsWrap) specsWrap.style.display = "flex";
      if (ropeNotice) ropeNotice.style.display = "none";
      if (btnRecalc) btnRecalc.style.display = "inline-flex";

      syncCompChainInputs();
      const noChain = state.compChainUse === "Không sử dụng";
      if (ct) ct.disabled = noChain;
      if (cd) cd.disabled = noChain;
      if (cs) cs.disabled = noChain;
      if (cl) cl.disabled = noChain;

      if (!hintEl) return;

      const guideLine = res.needsDeflectionGuide
        ? `<div class="comp-hint-sub warn-txt">▲ Tốc độ <b>${escapeHtml(String(res.speedVal))} m/s &gt; 1,75 m/s</b>: xích không có bộ căng phải dẫn hướng gần vòng võng.</div>`
        : "";
      const tractionSub = !noChain
        ? `<div class="comp-hint-sub muted-txt">${res.missingTravelCableWeight ? "Chưa nhập cáp điện (q<sub>d</sub> = 0) · " : ""}Kiểm tra lại traction, độ bền xích, điểm treo &amp; khe hở PIT.</div>`
        : "";

      if (noChain) {
        if (res.shouldUseChain) {
          hintEl.className = "hint-box warn comp-chain-hint";
          hintEl.innerHTML = `<div><b>⚠️ Khuyến nghị dùng xích:</b> Vượt ngưỡng nội bộ (${escapeHtml(res.thresholdReasons.join(", "))}). Bấm <b>↻ Tự tính xích</b> hoặc chuyển sang <b>Có</b>.</div>${guideLine}`;
        } else {
          hintEl.className = "hint-box comp-chain-hint";
          hintEl.innerHTML = `<div>ℹ️ Chưa vượt ngưỡng nội bộ cần xích (hành trình <b>${res.hanhTrinhM} m</b> ≤ 25 m) — tự động để <b>Không</b>. Kiểm tra lại traction nếu cần.</div>${guideLine}`;
        }
        return;
      }

      if (!res.ropeDiaFound) {
        hintEl.className = "hint-box warn comp-chain-hint";
        hintEl.innerHTML = `<div><b>⚠️ Thiếu bảng tra cáp tải:</b> ${escapeHtml(res.advicePlain)}</div>${guideLine}${tractionSub}`;
        return;
      }

      if (res.evalStatus === "invalid_qyc" || res.evalStatus === "unset") {
        const applyBtn = res.proposal.best
          ? ` <button type="button" class="btn-comp-apply" onclick="applyCompChainSuggestion(${res.proposal.best.strands}, ${res.proposal.best.dia})">Áp dụng ${res.proposal.best.strands}×Ø${res.proposal.best.dia}</button>`
          : "";
        hintEl.className = "hint-box warn comp-chain-hint";
        hintEl.innerHTML = `<div><b>⚠️ Lưu ý:</b> ${escapeHtml(res.advicePlain)}${applyBtn}</div>${guideLine}${tractionSub}`;
        return;
      }

      const rangeText = `${Math.round(res.minRatio * 100)}%–${Math.round(res.maxRatio * 100)}%`;
      const specSummary = `<b>${escapeHtml(state.compChainType || "FWBS")} ${res.selStrands} sợi Ø${res.selDia}</b> (1 sợi ≈ ${res.singleChainLenM} m · tổng ${res.totalChainLenM} m)`;

      if (res.evalStatus === "ok") {
        hintEl.className = "hint-box ok comp-chain-hint";
        hintEl.innerHTML = `<div>✓ <b>ĐẠT ${res.pct}%</b> (khoảng ${rangeText}) — ${specSummary}.</div>${guideLine}${tractionSub}`;
        return;
      }

      const labelTxt = res.evalStatus === "under" ? `THIẾU BÙ (${res.pct}% &lt; ${Math.round(res.minRatio * 100)}%)` : `DƯ BÙ (${res.pct}% &gt; ${Math.round(res.maxRatio * 100)}%)`;
      const applyBtn = res.proposal.bestInRange
        ? ` <button type="button" class="btn-comp-apply" onclick="applyCompChainSuggestion(${res.proposal.bestInRange.strands}, ${res.proposal.bestInRange.dia})">Áp dụng ${res.proposal.bestInRange.strands}×Ø${res.proposal.bestInRange.dia}</button>`
        : "";
      hintEl.className = "hint-box danger comp-chain-hint";
      hintEl.innerHTML = `<div><b>⚠️ ${labelTxt}:</b> ${escapeHtml(res.advicePlain)}${applyBtn}</div>${guideLine}${tractionSub}`;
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
      updateCompChainUI();

      // Model Cabin right hero preview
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

