    /* ==========================================================================
       4B. VALIDATION SUMMARY BAR, COMPARE OPTIONS & LAPTOP <= 1366px HELPERS
       ========================================================================== */
    function collectValidationWarnings(st = state) {
      const list = [];
      const eff = getEffectiveShaft(st);
      const areaInfo = analyzeCabinArea(st);
      const q = evaluateQCVN(st);
      const isMRL = st.machineRoom === "Thang không phòng máy";

      if (st.standardType === "Phi tiêu chuẩn") {
        list.push({
          key: "standardType",
          title: "Loại thang phi tiêu chuẩn",
          desc: "Đang chọn Loại thang máy = Phi tiêu chuẩn (Mục 2).",
          selector: '[name="standardType"]'
        });
      }
      if ((Number(st.avgFloorHeight) || 0) > 3400) {
        list.push({
          key: "avgFloorHeight",
          title: "Chiều cao tầng trung bình > 3400mm",
          desc: `Cao tầng TB hiện tại = ${st.avgFloorHeight} mm (> 3400 mm tiêu chuẩn).`,
          selector: '[data-bind="avgFloorHeight"]'
        });
      }
      if (areaInfo.status !== "ok") {
        list.push({
          key: "cabinArea",
          title: "Diện tích Cabin lệch khung tải trọng",
          desc: areaInfo.msg.replace(/<[^>]+>/g, ""),
          selector: '[data-bind="cabinW"]'
        });
      }
      if (st.doorCabinType === "CO") {
        const dw = Number(st.doorW) || 0;
        const needW = dw * 2 + 100;
        if (dw < 600 || eff.w < needW) {
          list.push({
            key: "doorCO",
            title: "Cửa CO thiếu chiều rộng hố",
            desc: `Cửa W=${dw}mm cần W ${eff.source} ≥ ${needW}mm (hiện tại ${eff.w}mm).`,
            selector: '[data-bind="doorW"]'
          });
        }
      }
      if (!q.ohOk) {
        list.push({
          key: "oh",
          title: "Chiều cao OH chưa đạt QCVN 02:2019",
          desc: `OH hiện tại = ${st.ohHeight}mm (< tối thiểu ${q.reqOH}mm).`,
          selector: '[data-bind="ohHeight"]'
        });
      }
      if (isMRL && (!q.beamOk || !q.motorSpaceOk)) {
        list.push({
          key: "beam",
          title: "Cao độ dầm máy / Không gian ĐC chưa đạt QCVN",
          desc: `Đáy dầm = ${st.beamHeight}mm (≥ ${q.reqBeam}mm), khoảng ĐC = ${(Number(st.ohHeight)||0) - (Number(st.beamHeight)||0)}mm (≥ ${q.reqMotorSpace}mm).`,
          selector: '[data-bind="beamHeight"]'
        });
      }
      if (!isMRL && !q.roomOk) {
        list.push({
          key: "room",
          title: "Cao độ phòng máy (MR) chưa đạt QCVN",
          desc: `Phòng máy hiện tại = ${st.roomHeight}mm (< tối thiểu ${q.reqRoom}mm).`,
          selector: '[data-bind="roomHeight"]'
        });
      }
      if (!isMRL && !q.pulleyOk) {
        list.push({
          key: "pulley",
          title: "Vị trí Puly cabin chưa phù hợp thang MR",
          desc: "Thang có phòng máy (MR) theo quy chuẩn chỉ sử dụng Puly phía trên Cabin.",
          selector: '[name="pulleyPosTop"]'
        });
      }
      if (!q.pitOk) {
        list.push({
          key: "pit",
          title: "Độ sâu Hố PIT chưa đạt QCVN 02:2019",
          desc: `PIT hiện tại = ${st.pitDepth}mm (< tối thiểu ${q.reqPIT}mm — cần chốt chặn di động).`,
          selector: '[data-bind="pitDepth"]'
        });
      }
      if (st.fireStandard && st.fireStandard !== "Cửa thường") {
        list.push({
          key: "fireStandard",
          title: `Yêu cầu cửa chống cháy ${st.fireStandard}`,
          desc: `Đang áp dụng tiêu chuẩn phòng cháy ${st.fireStandard} — cần xác nhận chi phí & cấu tạo cửa.`,
          selector: '[data-bind="fireStandard"]'
        });
      }
      if (st.doorAlignment === "Cửa lệch tim so với cabin") {
        list.push({
          key: "doorAlignment",
          title: "Cửa lệch tim so với Cabin",
          desc: "Bố trí cửa lệch tim — cần lưu ý kỹ thuật & thẩm mỹ kiến trúc.",
          selector: '[name="doorAlignment"]'
        });
      }
      if (typeof calcCompChain === "function") {
        const cc = calcCompChain(st);
        if (cc.isCompRopeRequired) {
          list.push({
            key: "compRope",
            title: "Tốc độ > 3 m/s — bắt buộc dùng Cáp bù tải",
            desc: "Mục 26 đã tự chuyển sang Cáp bù tải. Khối lượng do nhà cung cấp tính toán.",
            selector: "#selCompChainUse"
          });
        } else if (cc.shouldUseChain && st.compChainUse === "Không sử dụng") {
          list.push({
            key: "compChainNeed",
            title: "Vượt ngưỡng nội bộ — chưa bật xích bù tải",
            desc: cc.advicePlain,
            selector: "#selCompChainUse"
          });
        } else if (st.compChainUse === "Có sử dụng") {
          if (!cc.ropeDiaFound) {
            list.push({
              key: "compRopeDiaMissing",
              title: "Chưa có đơn trọng cáp tải để tính xích bù",
              desc: cc.advicePlain,
              selector: '[data-bind="ropeDiameter"]'
            });
          } else if (cc.evalStatus === "under" || cc.evalStatus === "over") {
            list.push({
              key: "compChainRatio",
              title: cc.evalStatus === "under"
                ? `Xích bù tải THIẾU BÙ (${cc.pct}% < ${Math.round(cc.minRatio * 100)}%)`
                : `Xích bù tải DƯ BÙ (${cc.pct}% > ${Math.round(cc.maxRatio * 100)}%)`,
              desc: cc.advicePlain,
              selector: "#selCompChainDia"
            });
          } else if (cc.evalStatus === "unset" || cc.evalStatus === "invalid_qyc") {
            list.push({
              key: "compChainUnset",
              title: "Xích bù tải chưa đủ thông số chọn cỡ / số sợi",
              desc: cc.advicePlain,
              selector: "#selCompChainDia"
            });
          }
          if (cc.needsDeflectionGuide) {
            list.push({
              key: "compChainGuide",
              title: "v > 1,75 m/s — lưu ý dẫn hướng vòng võng xích bù",
              desc: "Xích không có bộ căng phải dẫn hướng gần vòng võng.",
              selector: "#selCompChainUse"
            });
          }
        }
      }
      return list;
    }

    function updateValidationStatusBar() {
      const btn = document.getElementById("btnValidationStatus");
      const listEl = document.getElementById("validationList");
      const titleEl = document.getElementById("valPopTitle");
      if (!btn || !listEl) return;

      const warns = collectValidationWarnings(state);
      if (warns.length === 0) {
        btn.classList.remove("has-warn");
        btn.textContent = "✓ Đạt chuẩn";
        if (titleEl) titleEl.textContent = "✓ Toàn bộ thông số đạt chuẩn";
        listEl.innerHTML = `<div style="padding:14px;text-align:center;color:#166534;font-weight:700;font-size:12.5px;">✓ Không phát hiện thông số phi tiêu chuẩn hoặc vi phạm QCVN 02:2019.</div>`;
      } else {
        btn.classList.add("has-warn");
        btn.textContent = `⚠️ ${warns.length} cảnh báo`;
        if (titleEl) titleEl.textContent = `⚠️ Phát hiện ${warns.length} mục cần lưu ý / chỉnh sửa`;
        listEl.innerHTML = warns.map((w, idx) => `
          <button type="button" class="val-item" onclick="jumpToValidationField(${idx})">
            <span class="val-item-icon">▲</span>
            <div>
              <div class="val-item-title">${escapeHtml(w.title)}</div>
              <div class="val-item-desc">${escapeHtml(w.desc)}</div>
            </div>
          </button>
        `).join("");
      }
    }

    function toggleValidationPopover(e) {
      if (e) e.stopPropagation();
      const pop = document.getElementById("validationPopover");
      if (pop) pop.classList.toggle("open");
    }

    function closeValidationPopover() {
      const pop = document.getElementById("validationPopover");
      if (pop) pop.classList.remove("open");
    }

    function jumpToValidationField(idx) {
      const warns = collectValidationWarnings(state);
      const item = warns[idx];
      closeValidationPopover();
      if (!item) return;
      if (currentViewMode !== "edit") setViewMode("edit");

      const target = document.querySelector(item.selector);
      if (!target) return;

      // Expand parent card if collapsed on laptop <= 1366px
      const parentCard = target.closest(".card");
      if (parentCard && parentCard.classList.contains("collapsed")) {
        parentCard.classList.remove("collapsed");
        const accBtn = parentCard.querySelector(".card-acc-btn");
        if (accBtn) accBtn.textContent = "▾ Thu gọn";
      }

      const fieldWrap = target.closest(".field") || target;
      fieldWrap.scrollIntoView({ behavior: "smooth", block: "center" });
      fieldWrap.classList.remove("field-flash");
      void fieldWrap.offsetWidth;
      fieldWrap.classList.add("field-flash");
      setTimeout(() => {
        try { target.focus({ preventScroll: true }); } catch (e) {}
      }, 350);
    }

    // Topbar profile dropdown (<= 1366px)
    function toggleProfileMenu(e) {
      if (e) e.stopPropagation();
      const dd = document.getElementById("topbarProfileDropdown");
      if (dd) dd.classList.toggle("open");
    }
    function closeProfileMenu() {
      const dd = document.getElementById("topbarProfileDropdown");
      if (dd) dd.classList.remove("open");
    }

    // Accordion per card (active only on <= 1366px)
    function toggleCardAccordion(btn, e) {
      if (e) e.stopPropagation();
      const card = btn.closest(".card");
      if (!card) return;
      const collapsed = card.classList.toggle("collapsed");
      btn.textContent = collapsed ? "▸ Mở rộng" : "▾ Thu gọn";
    }
    function onCardHeaderClick(headerEl, e) {
      if (window.innerWidth > 1366) return;
      if (e.target.closest("button")) return;
      const btn = headerEl.querySelector(".card-acc-btn");
      if (btn) toggleCardAccordion(btn);
    }

    // Compare Options Modal (⚖️ So sánh PA)
    function openCompareModal() {
      renderCompareTable();
      openModal("compareModal");
    }

    function renderCompareTable() {
      const body = document.getElementById("compareModalBody");
      const diffOnly = Boolean(document.getElementById("chkCompareDiffOnly")?.checked);
      if (!body) return;

      const rowsSpec = [
        { label: "Mã hiệu thang", get: o => o.elevatorCode },
        { label: "Loại thang / Vai trò", get: o => `${o.standardType} — ${o.elevatorRole}` },
        { label: "Kiểu phòng máy", get: o => o.machineRoom },
        { label: "Tải trọng / Tốc độ", get: o => `${o.loadKg} kg — ${o.speed} m/s (${Math.round((Number(o.speed)||0)*60)} m/ph)` },
        { label: "Số tầng / F-S-D", get: o => `${o.floors}/${o.stops}/${o.doors} (${o.floorLabels})` },
        { label: "Cao tầng TB / Hành trình", get: o => `${o.avgFloorHeight} mm / ${o.travelHeight} mm` },
        { label: "Kết cấu hố thang", get: o => o.shaftStructure },
        { label: "Kích thước hố chờ (W×D)", get: o => `${o.shaftW} × ${o.shaftD} mm` },
        { label: "Lọt lòng khung thép", get: o => isSteelShaft(o) ? `${o.steelInnerW} × ${o.steelInnerD} mm` : "— (Hố bê tông)" },
        { label: "Kích thước Cabin (W×D×C)", get: o => `${o.cabinW} × ${o.cabinD} × ${o.cabinH} mm` },
        { label: "Kích thước Cửa (W×C) & Loại", get: o => `${o.doorW} × ${o.doorH} mm (${o.doorCabinType})` },
        { label: "Vị trí đối trọng", get: o => o.cwtPosition },
        { label: "Chiều cao OH", get: o => `${o.ohHeight} mm` },
        { label: "Dầm máy / Phòng máy", get: o => o.machineRoom === "Thang không phòng máy" ? `Dầm ${o.beamHeight} mm (${o.beamLayout})` : `Phòng máy ${o.roomHeight} mm` },
        { label: "Độ sâu Hố PIT", get: o => `${o.pitDepth} mm` },
        { label: "Động cơ — Công suất", get: o => `${o.motorBrand === "Loại khác" ? (o.motorBrandCustom || "Loại khác") : o.motorBrand} ${o.motorModel} (${o.motorPower} kW)` },
        { label: "Biến tần / Cáp tải", get: o => `${o.inverterPower} kW · ${o.ropeStrands}×Ø${o.ropeDiameter} (${o.ropeLength}m)` },
        { label: "Xích / Cáp bù tải", get: o => typeof formatCompChainCompareText === "function" ? formatCompChainCompareText(o) : (o.compChainUse === "Không sử dụng" ? "Không sử dụng" : `${o.compChainType || "FWBS"} (${o.compChainLength || 0}m)`) },
        { label: "Rail Cabin / Đối trọng", get: o => `${o.railCabinType} (SL ${o.railCabinQty}) / ${o.railCwtType} (SL ${o.railCwtQty})` },
        { label: "Model Carbin", get: o => o.cabinModelMode === "Chọn theo mẫu" ? o.cabinModel : "Kinh doanh chỉ định" },
        { label: "Tiêu chuẩn Phòng cháy", get: o => o.fireStandard },
        { label: "Vị trí Puly / Cửa lệch tim", get: o => `${o.pulleyPos} · ${o.doorAlignment}` },
        { label: "Trạng thái QCVN / Cảnh báo", get: o => { const w = collectValidationWarnings(o); return w.length === 0 ? "✓ Đạt chuẩn" : `⚠️ ${w.length} cảnh báo`; } }
      ];

      let noticeHtml = "";
      if (optionsList.length < 2) {
        noticeHtml = `<div class="hint-box warn" style="margin-bottom:10px;">ℹ️ Hiện mới có <b>1 phương án (PA ${escapeHtml(optionsList[0].optionNumber)})</b>. Hãy bấm <b>+ Nhân bản phương án mới</b> để tạo PA 02 và so sánh sự khác biệt song song.</div>`;
      }

      const thCols = optionsList.map((o, i) => `
        <th>
          <div style="color:var(--red);font-size:13px;">PA ${escapeHtml(o.optionNumber)} ${i === activeOptionIdx ? '<span style="font-size:10.5px;background:var(--red-soft);padding:1px 6px;border-radius:10px;">Đang chọn</span>' : ""}</div>
          <div style="font-size:11px;font-weight:600;color:var(--muted);">${o.loadKg}kg · ${o.speed}m/s · ${o.floors}F</div>
        </th>
      `).join("");

      let diffCount = 0;
      const trs = rowsSpec.map(r => {
        const vals = optionsList.map(o => String(r.get(o) ?? ""));
        const isDiff = optionsList.length > 1 && new Set(vals).size > 1;
        if (isDiff) diffCount++;
        const cls = `${isDiff ? "cmp-diff-row" : ""} ${diffOnly && !isDiff ? "cmp-hidden" : ""}`.trim();
        return `<tr class="${cls}">
          <td style="width:230px;font-weight:700;">${escapeHtml(r.label)}</td>
          ${vals.map(v => `<td>${escapeHtml(v)}</td>`).join("")}
        </tr>`;
      }).join("");

      const emptyDiffMsg = diffOnly && optionsList.length > 1 && diffCount === 0
        ? `<div class="hint-box ok" style="margin-top:10px;">✓ Các phương án hiện đang có thông số hoàn toàn giống nhau.</div>`
        : "";

      body.innerHTML = `${noticeHtml}<div style="overflow-x:auto;"><table class="cmp-table"><thead><tr><th>Hạng mục đối chiếu</th>${thCols}</tr></thead><tbody>${trs}</tbody></table></div>${emptyDiffMsg}`;
    }

