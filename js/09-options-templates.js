    /* ==========================================================================
       7. MULTI-OPTION MANAGEMENT (PA 01, PA 02, PA 03...)
       ========================================================================== */
    function renderOptionTabs() {
      const renderInto = (id) => {
        const el = document.getElementById(id);
        if (!el) return;
        el.innerHTML = optionsList.map((opt, idx) => {
          const isAct = idx === activeOptionIdx;
          const mrShort = opt.machineRoom === "Thang không phòng máy" ? "MRL" : "MR";
          return `<div class="option-tab ${isAct ? "active" : ""}" onclick="switchOption(${idx})">
            <span class="option-tab-code">PA ${escapeHtml(opt.optionNumber)}</span>
            <span class="option-tab-meta">${opt.loadKg}kg · ${mrShort} · ${opt.floors}F</span>
            ${optionsList.length > 1 ? `<button type="button" class="option-tab-del" title="Xóa phương án này" onclick="event.stopPropagation(); deleteOption(${idx});">×</button>` : ""}
          </div>`;
        }).join("");
      };
      renderInto("editorOptionTabs");
      renderInto("previewOptionTabs");

      const btnAll = document.getElementById("btnPrintAll");
      if (btnAll) {
        btnAll.textContent = `🖨️ In tất cả (${optionsList.length} PA)`;
        btnAll.style.display = optionsList.length > 1 ? "inline-flex" : "none";
      }
    }

    function switchOption(idx) {
      if (idx < 0 || idx >= optionsList.length) return;
      activeOptionIdx = idx;
      state = optionsList[activeOptionIdx];
      syncStateToInputs();
      renderFloorHeightsRow();
      renderNotesEditor();
      updateAllDynamicUI();
      renderOptionTabs();
      if (currentViewMode === "preview") renderPreview([state]);
    }

    function duplicateOption() {
      const clone = JSON.parse(JSON.stringify(state));
      const maxNum = optionsList.reduce((mx, o) => Math.max(mx, parseInt(o.optionNumber, 10) || 0), 0);
      clone.optionNumber = String(maxNum + 1).padStart(2, "0");
      optionsList.push(clone);
      activeOptionIdx = optionsList.length - 1;
      state = optionsList[activeOptionIdx];
      saveAllOptions();
      syncStateToInputs();
      renderFloorHeightsRow();
      renderNotesEditor();
      updateAllDynamicUI();
      renderOptionTabs();
      if (currentViewMode === "preview") renderPreview([state]);
      showToast(`Đã giữ nguyên PA trước và tạo Phương án ${clone.optionNumber}!`);
    }

    function deleteOption(idx) {
      if (optionsList.length <= 1) return;
      const num = optionsList[idx].optionNumber;
      openConfirmModal(
        `Xóa Phương án ${num}?`,
        `Bạn có chắc muốn xóa Phương án ${num} khỏi dự án hiện tại?`,
        () => {
          optionsList.splice(idx, 1);
          activeOptionIdx = Math.min(activeOptionIdx, optionsList.length - 1);
          state = optionsList[activeOptionIdx];
          saveAllOptions();
          syncStateToInputs();
          renderFloorHeightsRow();
          renderNotesEditor();
          updateAllDynamicUI();
          renderOptionTabs();
          if (currentViewMode === "preview") renderPreview([state]);
          showToast(`Đã xóa Phương án ${num}.`);
        }
      );
    }

    /* ==========================================================================
       8. TEMPLATES (MAX 8) & LOCAL STORAGE
       ========================================================================== */
    function getDefaultTemplates() {
      const t1 = createDefaultOption("01");
      const t2 = createDefaultOption("01");
      t2.elevatorRole = "Thang Homelift";
      t2.loadKg = 350;
      t2.speed = "0.5";
      t2.shaftStructure = "Khung thép chấn [tiêu chuẩn]";
      t2.machineBeamType = "Trên dầm khung thép";
      t2.shaftW = 1450; t2.shaftD = 1450;
      t2.steelOuterW = 1430; t2.steelOuterD = 1430;
      t2.steelInnerW = 1350; t2.steelInnerD = 1350;
      t2.cabinW = 900; t2.cabinD = 900; t2.cabinH = 2150;
      t2.doorW = 650; t2.doorH = 2000;
      t2.cwtMatConcrete = false; t2.cwtMatSteel = true;
      t2.cwtWeightNote = "Khối lượng: 100% bo thép";
      t2.safetyGearPos = "Bố trí theo thang homelift";
      t2.pulleyPos = "Bố trí theo thang homelift";
      autoGenerateElevatorCode(t2);
      return [
        { name: "Thang tải khách 450kg MRL — Hố BT tường gạch 1600×1600 (5 tầng)", data: t1 },
        { name: "Biệt thự Homelift 350kg — Khung thép (5 tầng)", data: t2 }
      ];
    }

    function loadTemplatesList() {
      try {
        const raw = localStorage.getItem(STORAGE_TEMPLATES_KEY);
        if (raw) {
          const arr = JSON.parse(raw);
          if (Array.isArray(arr) && arr.length) return arr;
        }
      } catch (e) {}
      const def = getDefaultTemplates();
      try { localStorage.setItem(STORAGE_TEMPLATES_KEY, JSON.stringify(def)); } catch (e) {}
      return def;
    }

    function openSaveTemplateModal() {
      const list = loadTemplatesList();
      const inp = document.getElementById("inpTplName");
      const info = document.getElementById("tplCountInfo");
      if (inp) inp.value = `${(state.projectType || "").trim() || "Phương án"} ${state.loadKg}kg ${state.machineRoom === "Thang không phòng máy" ? "MRL" : "MR"} (${state.floors}F)`;
      if (info) info.textContent = `Hiện có ${list.length}/8 mẫu đã lưu. Nếu đủ 8 mẫu, cần xóa bớt trước khi lưu thêm.`;
      openModal("saveTplModal");
    }

    function confirmSaveTemplate() {
      const list = loadTemplatesList();
      if (list.length >= 8) {
        showToast("Đã đạt tối đa 8 mẫu! Vui lòng xóa bớt mẫu cũ trong mục Nạp mẫu.");
        return;
      }
      const inp = document.getElementById("inpTplName");
      const name = (inp ? inp.value.trim() : "") || `Mẫu thang ${state.loadKg}kg`;
      list.push({ name, data: JSON.parse(JSON.stringify(state)) });
      try { localStorage.setItem(STORAGE_TEMPLATES_KEY, JSON.stringify(list)); } catch (e) {}
      closeModal("saveTplModal");
      showToast(`Đã lưu mẫu "${name}" (${list.length}/8).`);
    }

    function openLoadTemplateModal() {
      const list = loadTemplatesList();
      const box = document.getElementById("loadTplList");
      if (!box) return;
      if (!list.length) {
        box.innerHTML = `<div style="color:var(--muted);text-align:center;padding:20px;">Chưa có mẫu nào được lưu.</div>`;
      } else {
        box.innerHTML = list.map((tpl, idx) => `
          <div class="tpl-row">
            <div>
              <div style="font-weight:700;color:var(--ink);">${escapeHtml(tpl.name)}</div>
              <div style="font-size:11.5px;color:var(--muted);">${tpl.data.loadKg}kg · ${tpl.data.speed}m/s · ${tpl.data.floors} tầng · ${escapeHtml(tpl.data.shaftStructure)}</div>
            </div>
            <div style="display:flex;gap:6px;">
              <button type="button" class="btn btn-sm btn-primary" onclick="applyTemplate(${idx})">Nạp</button>
              <button type="button" class="btn btn-sm" onclick="removeTemplate(${idx})">🗑️</button>
            </div>
          </div>
        `).join("");
      }
      openModal("loadTplModal");
    }

    function applyTemplate(idx) {
      const list = loadTemplatesList();
      if (!list[idx]) return;
      const keepOptNum = state.optionNumber;
      const loaded = Object.assign(createDefaultOption(keepOptNum), JSON.parse(JSON.stringify(list[idx].data)));
      loaded.optionNumber = keepOptNum;
      optionsList[activeOptionIdx] = loaded;
      state = loaded;
      saveAllOptions();
      syncStateToInputs();
      renderFloorHeightsRow();
      renderNotesEditor();
      updateAllDynamicUI();
      renderOptionTabs();
      closeModal("loadTplModal");
      showToast(`Đã nạp mẫu "${list[idx].name}" vào PA ${keepOptNum}.`);
    }

    function removeTemplate(idx) {
      const list = loadTemplatesList();
      list.splice(idx, 1);
      try { localStorage.setItem(STORAGE_TEMPLATES_KEY, JSON.stringify(list)); } catch (e) {}
      openLoadTemplateModal();
    }

    function saveAllOptions() {
      try {
        localStorage.setItem(STORAGE_DRAFT_KEY, JSON.stringify({ optionsList, activeOptionIdx }));
      } catch (e) {}
    }

    function loadDraftOptions() {
      try {
        const raw = localStorage.getItem(STORAGE_DRAFT_KEY);
        if (!raw) return;
        const parsed = JSON.parse(raw);
        if (parsed && Array.isArray(parsed.optionsList) && parsed.optionsList.length) {
          optionsList = parsed.optionsList.map((o, i) =>
            Object.assign(createDefaultOption(String(i + 1).padStart(2, "0")), o)
          );
          activeOptionIdx = Math.min(parsed.activeOptionIdx || 0, optionsList.length - 1);
          state = optionsList[activeOptionIdx];
        }
      } catch (e) {}
    }

    function confirmResetNew() {
      openConfirmModal(
        "Tạo hồ sơ tư vấn mới?",
        "Thao tác này sẽ đưa toàn bộ thông số hiện tại về biểu mẫu mặc định (PA 01).",
        () => {
          optionsList = [createDefaultOption("01")];
          activeOptionIdx = 0;
          state = optionsList[0];
          lastProjectFileHandle = null;
          lastProjectFileName = "";
          saveAllOptions();
          syncStateToInputs();
          renderFloorHeightsRow();
          renderNotesEditor();
          updateAllDynamicUI();
          renderOptionTabs();
          if (currentViewMode === "preview") renderPreview([state]);
          showToast("Đã tạo hồ sơ tư vấn mới (PA 01).");
        }
      );
    }

    /* ==========================================================================
       9. PROJECT FILE PACK / OPEN (.JSON), DRAG & DROP, CTRL+S
       ========================================================================== */
    const PROJECT_FILE_SCHEMA = "fujialpha-elevator-consult";
    const PROJECT_FILE_VERSION = 1;
    let lastProjectFileHandle = null;
    let lastProjectFileName = "";

    function buildSafeProjectFileName() {
      const cur = state || (Array.isArray(optionsList) && optionsList[0]) || {};
      const rawName = cur.investorName || cur.elevatorCode || cur.projectType || "HoSo";
      const slug = String(rawName)
        .normalize("NFD")
        .replace(/[\u0300-\u036f]/g, "")
        .replace(/[đĐ]/g, "d")
        .replace(/[^a-zA-Z0-9]+/g, "_")
        .replace(/^_+|_+$/g, "")
        .slice(0, 40) || "HoSo";
      const loadPart = cur.loadKg ? `${cur.loadKg}kg` : "thang";
      const floorPart = cur.floors ? `${cur.floors}F` : "";
      const now = new Date();
      const datePart = [
        now.getFullYear(),
        String(now.getMonth() + 1).padStart(2, "0"),
        String(now.getDate()).padStart(2, "0")
      ].join("-");
      return ["FUJIALPHA", slug, loadPart, floorPart, datePart].filter(Boolean).join("_") + ".json";
    }

    function buildProjectPayload() {
      return {
        schema: PROJECT_FILE_SCHEMA,
        version: PROJECT_FILE_VERSION,
        app: "FUJIALPHA - Bảng Tư Vấn Thông Số Kỹ Thuật Thang Máy",
        savedAt: new Date().toISOString(),
        activeOptionIdx: activeOptionIdx,
        optionsList: JSON.parse(JSON.stringify(optionsList))
      };
    }

    function triggerJsonDownload(jsonText, fileName) {
      const blob = new Blob([jsonText], { type: "application/json;charset=utf-8" });
      const url = URL.createObjectURL(blob);
      const a = document.createElement("a");
      a.href = url;
      a.download = fileName;
      a.style.display = "none";
      document.body.appendChild(a);
      a.click();
      document.body.removeChild(a);
      setTimeout(() => URL.revokeObjectURL(url), 1000);
    }

    async function packProjectToJsonFile(quickSave = false) {
      try {
        if (!Array.isArray(optionsList) || !optionsList.length) {
          showToast("Không có dữ liệu phương án để đóng gói.");
          return false;
        }
        saveAllOptions();
        const fileName = lastProjectFileName && quickSave ? lastProjectFileName : buildSafeProjectFileName();
        const jsonText = JSON.stringify(buildProjectPayload(), null, 2);

        // Ghi đè nhanh nếu đã có file handle hợp lệ
        if (quickSave && lastProjectFileHandle && typeof lastProjectFileHandle.createWritable === "function") {
          const writable = await lastProjectFileHandle.createWritable();
          await writable.write(jsonText);
          await writable.close();
          showToast(`Đã lưu nhanh hồ sơ (${optionsList.length} PA): ${lastProjectFileHandle.name || fileName}`);
          return true;
        }

        // Hộp thoại chọn thư mục lưu (Chrome/Edge trên HTTPS hoặc localhost)
        if (typeof window.showSaveFilePicker === "function" && window.isSecureContext) {
          try {
            const handle = await window.showSaveFilePicker({
              suggestedName: fileName,
              types: [
                {
                  description: "Hồ sơ tư vấn thang máy (.json)",
                  accept: { "application/json": [".json"] }
                }
              ]
            });
            const writable = await handle.createWritable();
            await writable.write(jsonText);
            await writable.close();
            lastProjectFileHandle = handle;
            lastProjectFileName = handle.name || fileName;
            showToast(`Đã đóng gói hồ sơ (${optionsList.length} PA): ${lastProjectFileName}`);
            return true;
          } catch (pickerErr) {
            if (pickerErr && pickerErr.name === "AbortError") return false;
            // Nếu mở qua file:// hoặc bị chặn quyền, tự động chuyển sang tải xuống thông thường
          }
        }

        triggerJsonDownload(jsonText, fileName);
        lastProjectFileName = fileName;
        showToast(`Đã xuất file hồ sơ (${optionsList.length} PA): ${fileName}`);
        return true;
      } catch (err) {
        console.error("Pack project error:", err);
        showToast("Lỗi khi đóng gói hồ sơ. Vui lòng thử lại.");
        return false;
      }
    }

    function parseAndValidateProjectJson(rawText) {
      let parsed;
      try {
        const cleaned = String(rawText || "").replace(/^\uFEFF/, "");
        parsed = JSON.parse(cleaned);
      } catch (e) {
        throw new Error("File không đúng định dạng JSON hợp lệ.");
      }

      let rawList = null;
      let idx = 0;

      if (parsed && Array.isArray(parsed.optionsList) && parsed.optionsList.length > 0) {
        rawList = parsed.optionsList;
        idx = Number.isInteger(parsed.activeOptionIdx) ? parsed.activeOptionIdx : 0;
      } else if (Array.isArray(parsed) && parsed.length > 0) {
        rawList = parsed;
      } else if (parsed && typeof parsed === "object" && (parsed.loadKg !== undefined || parsed.floors !== undefined || parsed.shaftW !== undefined)) {
        rawList = [parsed];
      }

      if (!rawList || rawList.some(item => !item || typeof item !== "object" || Array.isArray(item))) {
        throw new Error("Cấu trúc file hồ sơ .json không đúng định dạng bảng tư vấn FUJIALPHA.");
      }

      return { optionsList: rawList, activeOptionIdx: idx };
    }

    function applyImportedProject(parsedData, sourceName, fileHandle = null) {
      const normalized = parsedData.optionsList.map((o, i) => {
        const merged = Object.assign(createDefaultOption(String(i + 1).padStart(2, "0")), o);
        if (!merged.optionNumber) merged.optionNumber = String(i + 1).padStart(2, "0");
        return merged;
      });
      optionsList = normalized;
      activeOptionIdx = Math.max(0, Math.min(parsedData.activeOptionIdx || 0, optionsList.length - 1));
      state = optionsList[activeOptionIdx];
      lastProjectFileHandle = fileHandle || null;
      lastProjectFileName = sourceName || "";

      saveAllOptions();
      syncStateToInputs();
      renderFloorHeightsRow();
      renderNotesEditor();
      updateAllDynamicUI();
      renderOptionTabs();
      if (currentViewMode === "preview") renderPreview([state]);
      showToast(`Đã mở hồ sơ "${sourceName}" (${optionsList.length} PA).`);
    }

    async function importProjectFileObject(file, fileHandle = null) {
      if (!file) return;
      try {
        const text = await file.text();
        const data = parseAndValidateProjectJson(text);
        const count = data.optionsList.length;
        openConfirmModal(
          "Mở hồ sơ tư vấn?",
          `File "${file.name}" gồm ${count} phương án. Thao tác này sẽ thay thế dữ liệu đang hiển thị trên màn hình.`,
          () => applyImportedProject(data, file.name, fileHandle)
        );
      } catch (err) {
        showToast(err && err.message ? err.message : "Không thể đọc file hồ sơ.");
      }
    }

    function openProjectWithFileInput() {
      const inp = document.createElement("input");
      inp.type = "file";
      inp.accept = ".json,application/json";
      inp.style.display = "none";
      const cleanup = () => {
        if (inp.parentNode) inp.parentNode.removeChild(inp);
      };
      inp.addEventListener("change", () => {
        const file = inp.files && inp.files[0];
        if (file) importProjectFileObject(file, null);
        cleanup();
      });
      inp.addEventListener("cancel", cleanup);
      document.body.appendChild(inp);
      inp.click();
    }

    async function openProjectFromJsonFile() {
      if (typeof window.showOpenFilePicker === "function" && window.isSecureContext) {
        try {
          const [handle] = await window.showOpenFilePicker({
            multiple: false,
            types: [
              {
                description: "Hồ sơ tư vấn thang máy (.json)",
                accept: { "application/json": [".json"] }
              }
            ]
          });
          if (!handle) return;
          const file = await handle.getFile();
          await importProjectFileObject(file, handle);
          return;
        } catch (pickerErr) {
          if (pickerErr && pickerErr.name === "AbortError") return;
          // Chuyển sang hộp thoại chọn file truyền thống nếu API không khả dụng
        }
      }
      openProjectWithFileInput();
    }

    function setupProjectFileShortcutsAndDrop() {
      if (window.__projectFileIoBound) return;
      window.__projectFileIoBound = true;

      // Phím tắt Ctrl+S / Cmd+S để đóng gói hồ sơ & Esc để ẩn overlay kéo-thả nếu bị kẹt
      document.addEventListener("keydown", (e) => {
        if (e.key === "Escape") {
          document.body.classList.remove("project-drag-over");
          return;
        }
        if ((e.ctrlKey || e.metaKey) && !e.altKey && String(e.key || "").toLowerCase() === "s") {
          e.preventDefault();
          packProjectToJsonFile(false);
        }
      });

      // Kéo-thả file .json vào trang để mở hồ sơ
      let dragDepth = 0;
      const hasFiles = (e) => e.dataTransfer && Array.from(e.dataTransfer.types || []).includes("Files");
      const resetDrag = () => {
        dragDepth = 0;
        document.body.classList.remove("project-drag-over");
      };

      window.addEventListener("blur", resetDrag);

      document.addEventListener("dragenter", (e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        dragDepth += 1;
        document.body.classList.add("project-drag-over");
      });

      document.addEventListener("dragover", (e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        if (e.dataTransfer) e.dataTransfer.dropEffect = "copy";
      });

      document.addEventListener("dragleave", (e) => {
        if (!hasFiles(e)) return;
        dragDepth = Math.max(0, dragDepth - 1);
        if (dragDepth === 0) document.body.classList.remove("project-drag-over");
      });

      document.addEventListener("drop", (e) => {
        if (!hasFiles(e)) return;
        e.preventDefault();
        resetDrag();
        const files = Array.from(e.dataTransfer.files || []);
        if (!files.length) return;
        const jsonFile = files.find(f => /\.json$/i.test(f.name) || f.type === "application/json");
        if (!jsonFile) {
          showToast("Vui lòng kéo-thả file hồ sơ có đuôi .json.");
          return;
        }
        importProjectFileObject(jsonFile, null);
      });
    }

    if (document.readyState === "loading") {
      document.addEventListener("DOMContentLoaded", setupProjectFileShortcutsAndDrop);
    } else {
      setupProjectFileShortcutsAndDrop();
    }
