    /* ==========================================================================
       9. PRINT / PREVIEW GENERATOR (2 PAGES A4 PER OPTION)
       ========================================================================== */
    function formatVnDate(isoStr) {
      if (!isoStr) return "Hà Nội, ngày ..... tháng ..... năm 20....";
      const parts = String(isoStr).split("-");
      if (parts.length !== 3) return isoStr;
      return `Hà Nội, ngày ${parts[2]} tháng ${parts[1]} năm ${parts[0]}`;
    }

    function getDoorDesc(code) {
      const found = DOOR_TYPES.find(d => d.code === code);
      return found ? `${found.code} — ${found.desc}` : code;
    }

    function renderPrintHeaderHtml() {
      return `
        <div class="p-header">
          <div class="p-logo-wrap">
            <img src="${EMBEDDED_LOGO_DATA_URI}" alt="FUJIALPHA" />
            <div class="p-slogan">Thang máy của kiến trúc sư</div>
          </div>
          <div class="p-co-info">
            <div class="p-co-name">CÔNG TY CỔ PHẦN THANG MÁY FUJIALPHA</div>
            <div>Văn phòng tại Hà Nội: Tầng 3, Tòa nhà King Palace,<br />108 Nguyễn Trãi, P. Thượng Đình, Q. Thanh Xuân, Hà Nội</div>
            <div>Email: cskh@fujialpha.com &nbsp;|&nbsp; Website: www.fujialpha.vn</div>
          </div>
        </div>
      `;
    }

    function buildOptionPrintHtml(st) {
      const steel = isSteelShaft(st);
      const isMRL = st.machineRoom === "Thang không phòng máy";
      const spdMpm = Math.round((Number(st.speed) || 0) * 60);
      const eff = getEffectiveShaft(st);
      const areaInfo = analyzeCabinArea(st);
      const qcvn = evaluateQCVN(st);
      const totalPages = printIncludeCad ? 3 : 2;

      // Warning flags for ▲ on A4 print
      const wStdType = st.standardType === "Phi tiêu chuẩn";
      const wAvgFloor = (Number(st.avgFloorHeight) || 0) > 3400;
      const wCabinArea = areaInfo.status !== "ok";
      const wDoorCO = st.doorCabinType === "CO" && ((Number(st.doorW) || 0) < 600 || eff.w < ((Number(st.doorW) || 0) * 2 + 100));
      const wOHBlock = !qcvn.ohOk || (isMRL ? (!qcvn.beamOk || !qcvn.motorSpaceOk) : !qcvn.roomOk);
      const wPit = !qcvn.pitOk;
      const wFire = Boolean(st.fireStandard && st.fireStandard !== "Cửa thường");
      const wPulley = !isMRL && !qcvn.pulleyOk;
      const wDoorAlign = st.doorAlignment === "Cửa lệch tim so với cabin";
      const ccInfo = typeof calcCompChain === "function" ? calcCompChain(st) : null;
      const isCompRope = ccInfo ? ccInfo.isCompRopeRequired : (Number(String(st.speed ?? "").replace(",", ".")) > 3);
      const wCompChain = Boolean(
        isCompRope ||
        (ccInfo && ccInfo.shouldUseChain && st.compChainUse === "Không sử dụng") ||
        (ccInfo && st.compChainUse === "Có sử dụng" && (ccInfo.evalStatus === "under" || ccInfo.evalStatus === "over" || !ccInfo.ropeDiaFound || ccInfo.needsDeflectionGuide))
      );

      const warnReasons = [];
      if (wStdType) warnReasons.push("Loại thang phi tiêu chuẩn");
      if (wAvgFloor) warnReasons.push(`Cao tầng TB (${st.avgFloorHeight}mm) > 3400mm`);
      if (wCabinArea) warnReasons.push("Diện tích Cabin lệch khung tải");
      if (wDoorCO) warnReasons.push("Cửa CO thiếu chiều rộng hố");
      if (wOHBlock) warnReasons.push(isMRL ? "OH / Dầm đặt máy chưa đạt QCVN" : "OH / Phòng máy chưa đạt QCVN");
      if (wPit) warnReasons.push("Hố PIT chưa đạt QCVN");
      if (wFire) warnReasons.push(`Tiêu chuẩn chống cháy ${st.fireStandard}`);
      if (wPulley) warnReasons.push("Vị trí Puly cabin chưa phù hợp thang MR");
      if (wDoorAlign) warnReasons.push("Cửa lệch tim so với cabin");
      if (isCompRope) {
        warnReasons.push("Tốc độ > 3 m/s: bắt buộc dùng cáp bù tải (khối lượng do nhà cung cấp tính toán)");
      } else if (ccInfo) {
        if (ccInfo.shouldUseChain && st.compChainUse === "Không sử dụng") {
          warnReasons.push("Vượt ngưỡng nội bộ cần xem xét xích bù tải");
        } else if (st.compChainUse === "Có sử dụng") {
          if (!ccInfo.ropeDiaFound) warnReasons.push(`Chưa có đơn trọng cáp Ø${ccInfo.ropeDia}mm trong bảng tra xích`);
          else if (ccInfo.evalStatus === "under") warnReasons.push(`Xích bù tải thiếu bù (${ccInfo.pct}%)`);
          else if (ccInfo.evalStatus === "over") warnReasons.push(`Xích bù tải dư bù (${ccInfo.pct}%)`);
          if (ccInfo.needsDeflectionGuide) warnReasons.push("v > 1,75 m/s: xích không có bộ căng phải dẫn hướng gần vòng võng");
        }
      }

      const tri = (cond) => cond ? `<span class="p-warn-tri" title="Thông số phi tiêu chuẩn / cần lưu ý QCVN">▲</span>` : "";

      let rowNo = 0;
      const nextNo = () => ++rowNo;
      const tr = (label, valHtml) => `<tr><td class="p-no-col">${nextNo()}</td><td class="p-lbl-col">${label}</td><td class="p-val-col">${valHtml}</td></tr>`;

      // Page 1 rows
      let p1Rows = "";
      p1Rows += `<tr class="p-sec-row"><td colspan="3">ĐẶC TÍNH CHUNG THANG MÁY</td></tr>`;
      p1Rows += tr("Mã hiệu thang máy", `<b class="p-red-text">${escapeHtml(st.elevatorCode)}</b>`);
      p1Rows += tr("Loại thang máy", `<b>${escapeHtml(st.standardType)}</b>${tri(wStdType)}`);
      p1Rows += tr("Vai trò thang máy", `<b>${escapeHtml(st.elevatorRole)}</b>`);
      p1Rows += tr("Tum thang máy thuộc kiểu", `<b>${escapeHtml(st.machineRoom)}</b>`);
      p1Rows += tr("Số thang", `<b>${st.quantity}</b> (Thang)`);
      p1Rows += tr("Tải trọng", `<b>${st.loadKg}</b> (kg)`);
      p1Rows += tr("Tốc độ", `<b>${st.speed}</b> (m/s) &nbsp;—&nbsp; <b>${spdMpm}</b> (m/ph)`);
      p1Rows += tr("Vị trí thang máy", escapeHtml(st.locationType));
      p1Rows += tr("Vị trí đối trọng", escapeHtml(st.cwtPosition));
      p1Rows += tr("Kết cấu hố thang", escapeHtml(st.shaftStructure));
      p1Rows += tr("Móc treo", escapeHtml(st.liftingHook));
      p1Rows += tr("Tỉ số truyền", `<b>${escapeHtml(st.tractionRatio)}</b>`);
      p1Rows += tr("Chiều cao tầng trung bình (tiêu chuẩn ≤ 3400mm)", `<b>${st.avgFloorHeight}</b> (mm/tầng)${tri(wAvgFloor)} &nbsp;|&nbsp; Hành trình: <b>${st.travelHeight}</b> (mm)`);
      p1Rows += tr("Số tầng / Điểm dừng / Cửa tầng (F/S/D)", `<b>${st.floors} / ${st.stops} / ${st.doors}</b> &nbsp;|&nbsp; Ký hiệu tầng: <b>${escapeHtml(st.floorLabels)}</b>`);
      p1Rows += tr("Dầm đặt giá máy", escapeHtml(st.machineBeamType));

      p1Rows += `<tr class="p-sec-row"><td colspan="3">THÔNG SỐ KÍCH THƯỚC &amp; THIẾT BỊ CHÍNH</td></tr>`;
      p1Rows += tr(steel ? "Hố thang chờ thô lắp khung (W × D)" : "Kích thước hố thang chờ thô (W × D)", `W = <b>${st.shaftW}</b> × D = <b>${st.shaftD}</b> (mm)`);
      if (steel) {
        p1Rows += tr("Kích thước phủ bì khung thép (W × D)", `W = <b>${st.steelOuterW}</b> × D = <b>${st.steelOuterD}</b> (mm)`);
        p1Rows += tr("Kích thước lọt lòng khung thép (W × D)", `W = <b>${st.steelInnerW}</b> × D = <b>${st.steelInnerD}</b> (mm)`);
      }
      p1Rows += tr("Kích thước Cabin (W × D × C)", `W = <b>${st.cabinW}</b> × D = <b>${st.cabinD}</b> × C = <b>${st.cabinH}</b> (mm)${tri(wCabinArea)}`);
      p1Rows += tr("Kích thước cửa cabin (W × C)", `W = <b>${st.doorW}</b> × C = <b>${st.doorH}</b> (mm)${tri(wDoorCO)}`);
      if (isMRL) {
        p1Rows += tr("Chiều cao OH &amp; Cao độ dầm đặt máy", `OH = <b>${st.ohHeight}</b> (mm) &nbsp;|&nbsp; Cao độ đáy dầm đặt máy (${escapeHtml(st.beamLayout)}) = <b>${st.beamHeight}</b> (mm)${tri(wOHBlock)}`);
      } else {
        p1Rows += tr("Chiều cao OH &amp; Cao độ phòng máy", `OH = <b>${st.ohHeight}</b> (mm) &nbsp;|&nbsp; Cao độ phòng máy = <b>${st.roomHeight}</b> (mm)${tri(wOHBlock)}`);
      }
      p1Rows += tr("Độ sâu Hố Pít (hoàn thiện)", `PIT = <b>${st.pitDepth}</b> (mm)${tri(wPit)}`);
      p1Rows += tr("Cao độ các tầng", `<b>${escapeHtml(formatGroupedFloorHeights(st))}</b>`);

      const displayMotorBrand = st.motorBrand === "Loại khác" ? (st.motorBrandCustom || "Loại khác") : st.motorBrand;
      p1Rows += tr("Loại Động Cơ - Mã Hiệu - Công suất", `Type: <b>${escapeHtml(displayMotorBrand)}</b> &nbsp;|&nbsp; Model: <b>${escapeHtml(st.motorModel)}</b> &nbsp;|&nbsp; Power = <b>${st.motorPower}</b> (kW)`);
      p1Rows += tr("Tủ điều khiển - Công suất biến tần", `${escapeHtml(st.controllerType)} &nbsp;|&nbsp; Công suất biến tần = <b>${st.inverterPower}</b> (kW)`);
      p1Rows += tr("Loại cáp tải - Tổng số mét cáp", `Cáp tải: <b>${st.ropeStrands} × Ø${st.ropeDiameter}</b> (mm) &nbsp;|&nbsp; Tổng số mét cáp = <b>${st.ropeLength}</b> (mét)`);
      if (isCompRope) {
        p1Rows += tr("Cáp bù tải", `<b>Có sử dụng</b> — Khối lượng do nhà cung cấp tính toán.${tri(true)}`);
      } else if (st.compChainUse === "Không sử dụng") {
        p1Rows += tr("Xích bù tải", `Không sử dụng${tri(wCompChain)}`);
      } else {
        const chType = String(st.compChainType || "FWBS").trim() || "FWBS";
        const chainLen = (st.compChainLength !== "" && st.compChainLength !== undefined && st.compChainLength !== null) ? st.compChainLength : 0;
        const hasPick = Number(st.compChainDia) > 0 && Number(st.compChainStrands) > 0;
        const specPart = hasPick
          ? `<b>${escapeHtml(chType)} ${escapeHtml(String(st.compChainStrands))}×Ø${escapeHtml(String(st.compChainDia))}</b> | Tổng: <b>${chainLen}</b> (mét)`
          : `Loại: <b>${escapeHtml(chType)}</b> | Tổng: <b>${chainLen}</b> (mét)`;
        p1Rows += tr("Xích bù tải", `Có — ${specPart}${tri(wCompChain)}`);
      }
      p1Rows += tr("Rail dẫn hướng cabin", `<b>${escapeHtml(st.railCabinType)}</b> &nbsp;|&nbsp; Số lượng: <b>${st.railCabinQty}</b>`);
      p1Rows += tr("Rail dẫn hướng đối trọng", `<b>${escapeHtml(st.railCwtType)}</b> &nbsp;|&nbsp; Số lượng: <b>${st.railCwtQty}</b>`);

      // Page 2 rows
      let p2Rows = "";
      p2Rows += `<tr class="p-sec-row"><td colspan="3">ĐẶC TÍNH CABIN - CỬA THANG MÁY - KHUNG BAO [PHẦN TRÁCH NHIỆM KINH DOANH XÁC NHẬN]</td></tr>`;
      p2Rows += tr("Model Carbin", st.cabinModelMode === "Chọn theo mẫu" ? `<b>${escapeHtml(st.cabinModel)}</b>` : "Do Kinh doanh chỉ định");
      const fmtWall = (mode, mat) => mode === "Đồng bộ theo model cabin" ? "Đồng bộ theo model cabin" : `Do kinh doanh chỉ định — <b>${escapeHtml(mat)}</b>`;
      p2Rows += tr("Vách trước Carbin", fmtWall(st.wallFrontMode, st.wallFrontMat));
      p2Rows += tr("Hai vách bên Carbin", fmtWall(st.wallSideMode, st.wallSideMat));
      p2Rows += tr("Vách sau Carbin", fmtWall(st.wallBackMode, st.wallBackMat));
      p2Rows += tr("Sàn cabin", st.cabinFloorMode === "Fuji cung cấp theo model chỉ định"
        ? `Fuji cung cấp theo model: <b>${escapeHtml(st.cabinFloorModel)}</b>`
        : escapeHtml(st.cabinFloorMode));
      p2Rows += tr("Trần cabin (Trần giả)", st.cabinCeilingMode === "Fuji cung cấp theo model chỉ định"
        ? `Fuji cung cấp theo model: <b>${escapeHtml(st.cabinCeilingModel)}</b>`
        : escapeHtml(st.cabinCeilingMode));
      p2Rows += tr("Tay vịn Carbin", st.handrailMode === "Tùy chọn mẫu"
        ? `Mẫu: <b>${escapeHtml(st.handrailModel)}</b> &nbsp;|&nbsp; Số lượng: <b>${st.handrailQty}</b> (cái)`
        : "Theo model cabin");

      p2Rows += tr("Cửa Carbin", `<b>${escapeHtml(st.doorCabinMat)}</b> &nbsp;|&nbsp; Loại: <b>${escapeHtml(getDoorDesc(st.doorCabinType))}</b>`);
      p2Rows += tr("Cửa Tầng chính", `<b>${escapeHtml(st.doorMainMat)}</b> &nbsp;|&nbsp; Loại: <b>${escapeHtml(getDoorDesc(st.doorMainType))}</b>`);
      p2Rows += tr("Cửa Tầng khác", `<b>${escapeHtml(st.doorOtherMat)}</b> &nbsp;|&nbsp; Loại: <b>${escapeHtml(getDoorDesc(st.doorOtherType))}</b>`);
      p2Rows += tr("Khung bao cửa tầng chính", `<b>${escapeHtml(st.jambMain)}</b> &nbsp;|&nbsp; Hiển thị ngang tầng chính: <b>${escapeHtml(st.horzDispMain)}</b>`);
      p2Rows += tr("Khung bao cửa tầng khác", `<b>${escapeHtml(st.jambOther)}</b> &nbsp;|&nbsp; Hiển thị ngang tầng khác: <b>${escapeHtml(st.horzDispOther)}</b>`);
      p2Rows += tr("Tiêu chuẩn Phòng cháy", wFire ? `<span class="p-red-text">${escapeHtml(st.fireStandard)}</span>${tri(true)}` : escapeHtml(st.fireStandard));

      const cwtMats = [];
      if (st.cwtMatConcrete) cwtMats.push("Bo bê tông bọc thép");
      if (st.cwtMatSteel) cwtMats.push("Bo thép");
      const cwtMatText = cwtMats.length ? cwtMats.join(" + ") : "Chưa chọn";
      p2Rows += tr("Đối trọng &amp; Vật liệu bo đối trọng", `<b>${escapeHtml(st.cwtType)}</b> &nbsp;|&nbsp; Vật liệu: <b>${escapeHtml(cwtMatText)}</b> &nbsp;|&nbsp; ${escapeHtml(st.cwtWeightNote)}`);
      p2Rows += tr("Giảm chấn cabin", `<b>${escapeHtml(st.bufferCabin)}</b> &nbsp;|&nbsp; Số lượng: <b>${st.bufferCabinQty}</b>`);
      p2Rows += tr("Giảm chấn đối trọng", `<b>${escapeHtml(st.bufferCwt)}</b> &nbsp;|&nbsp; Số lượng: <b>${st.bufferCwtQty}</b>`);

      p2Rows += `<tr class="p-sec-row"><td colspan="3">ĐẶC TÍNH KHÁC [PHẦN TRÁCH NHIỆM KỸ THUẬT XÁC NHẬN]</td></tr>`;
      p2Rows += tr("Vị trí phanh thang máy (Thắng cơ)", `<b>${escapeHtml(st.safetyGearPos)}</b>`);
      p2Rows += tr("Vị trí Puly cabin thang máy", `<b>${escapeHtml(st.pulleyPos)}</b>${tri(wPulley)}`);
      p2Rows += tr("Cửa thoát hiểm &amp; Lan can nóc cabin", `Cửa thoát hiểm: <b>${escapeHtml(st.escapeHatch)}</b> &nbsp;|&nbsp; Lan can an toàn nóc cabin: <b>${escapeHtml(st.roofBalustrade)}</b>`);
      p2Rows += tr("Cửa Cabin so với Cabin thang máy", `<b>${escapeHtml(st.doorAlignment)}</b>${tri(wDoorAlign)}`);

      if (steel) {
        p2Rows += `<tr class="p-sec-row"><td colspan="3">ĐẶC TÍNH KHUNG THÉP</td></tr>`;
        p2Rows += tr("Đơn vị cung cấp khung thép", `<b>${escapeHtml(st.steelSupplier)}</b>`);
        p2Rows += tr("Màu sơn khung thép", escapeHtml(st.steelPaintColor));
        p2Rows += tr("Màu sơn khung Cabin", escapeHtml(st.cabinFrameColor));
        p2Rows += tr("Màu kính giếng thang máy", escapeHtml(st.shaftGlassColor));
        p2Rows += tr("Tấm ốp bao che ngoài vách cabin", `${escapeHtml(st.cabinCladdingUse)}${st.cabinCladdingUse === "Có sử dụng" ? ` — <b>${escapeHtml(st.cabinCladdingMat)}</b>` : ""}`);
        p2Rows += tr("Tấm ốp bao che ngoài đối trọng", `${escapeHtml(st.cwtCladdingUse)}${st.cwtCladdingUse === "Có sử dụng" ? ` — <b>${escapeHtml(st.cwtCladdingMat)}</b>` : ""}`);
      }

      const dimBadge = `<span class="p-shaft-highlight">${st.shaftW} × ${st.shaftD} mm</span>`;
      const notesHtml = (st.notes || [])
        .filter(n => String(n || "").trim() !== "")
        .map((n, idx) => {
          const escaped = escapeHtml(n).replace(/\{\{SHAFT_DIM\}\}/g, dimBadge);
          return `<div class="p-note-row"><span class="p-note-num">${idx + 1}.</span><span>${escaped}</span></div>`;
        }).join("");

      const warnLegendHtml = warnReasons.length > 0
        ? `<div class="p-warn-legend"><b>Chú thích ký hiệu (▲):</b> Thông số phi tiêu chuẩn / chưa đạt QCVN 02:2019 hoặc cần xác nhận đặc biệt — gồm: ${escapeHtml(warnReasons.join("; "))}.</div>`
        : `<div class="p-warn-legend" style="border-left-color:#15803D;background:#F0FDF4;color:#166534;"><b>Ghi chú kiểm tra QCVN 02:2019:</b> Toàn bộ thông số kích thước chính của phương án đều đạt chuẩn (không có cảnh báo ▲).</div>`;

      const page1 = `
        <div class="a4-page">
          <div class="a4-page-body">
            ${renderPrintHeaderHtml()}
            <div class="p-doc-title">BẢNG TƯ VẤN THÔNG SỐ KỸ THUẬT THANG MÁY</div>
            <div class="p-doc-date">${escapeHtml(formatVnDate(st.consultDate))} &nbsp;|&nbsp; Phương án tư vấn số: <b style="color:#C8102E;">${escapeHtml(st.optionNumber)}</b></div>

            <div class="p-project-meta">
              <div><span class="p-meta-lbl">Công trình:</span> <span class="p-meta-val">${escapeHtml(st.projectType)}</span></div>
              <div><span class="p-meta-lbl">Chủ đầu tư / Khách hàng:</span> <span class="p-meta-val">${escapeHtml(st.investorName)}</span></div>
              <div class="p-meta-full"><span class="p-meta-lbl">Địa điểm:</span> <span class="p-meta-val">${escapeHtml(st.projectAddress)}</span></div>
            </div>

            <table class="p-table p-staff-table">
              <thead>
                <tr>
                  <th style="width:18%;">No.</th>
                  <th style="width:30%;">Chức vụ</th>
                  <th style="width:30%;">Họ và tên</th>
                  <th class="sig-col">Ký xác nhận</th>
                </tr>
              </thead>
              <tbody>
                <tr><td>Cơ hội từ</td><td>${escapeHtml(getSalesRole(st.salesPerson))}</td><td><b>${escapeHtml(st.salesPerson)}</b></td><td></td></tr>
                <tr><td>Tư vấn bởi</td><td>Chuyên viên Thiết kế</td><td><b>${escapeHtml(st.designerName)}</b></td><td></td></tr>
                <tr><td>Kiểm tra &amp; xác nhận</td><td>${escapeHtml(getCheckerRole(st.checkerName))}</td><td><b>${escapeHtml(st.checkerName)}</b></td><td></td></tr>
                <tr><td>Duyệt bởi</td><td>Phó Tổng giám đốc TT</td><td><b>${escapeHtml(st.approverName)}</b></td><td></td></tr>
              </tbody>
            </table>

            <div class="p-config-line">
              <b>Cấu hình thang máy tư vấn:</b> &nbsp;☑ ${escapeHtml(st.consultBasis)}
            </div>

            <table class="p-table">
              <thead>
                <tr>
                  <th class="p-no-col">No.</th>
                  <th class="p-lbl-col">HẠNG MỤC</th>
                  <th class="p-val-col">NỘI DUNG ĐẶC TÍNH THANG</th>
                </tr>
              </thead>
              <tbody>${p1Rows}</tbody>
            </table>
          </div>
          <div class="p-footer">
            <span>CÔNG TY CỔ PHẦN THANG MÁY FUJIALPHA — Phương án số ${escapeHtml(st.optionNumber)}</span>
            <span>Trang 1/${totalPages}</span>
          </div>
        </div>
      `;

      const page2 = `
        <div class="a4-page">
          <div class="a4-page-body">
            ${renderPrintHeaderHtml()}
            <table class="p-table">
              <thead>
                <tr>
                  <th class="p-no-col">No.</th>
                  <th class="p-lbl-col">HẠNG MỤC</th>
                  <th class="p-val-col">NỘI DUNG ĐẶC TÍNH THANG</th>
                </tr>
              </thead>
              <tbody>${p2Rows}</tbody>
            </table>

            <div class="p-notes-wrap">
              <div class="p-notes-title">PHẦN NỘI DUNG LƯU Ý VỀ THANG MÁY [PHÒNG QLHĐ &amp; KINH DOANH ĐỌC KỸ]</div>
              ${notesHtml}
            </div>
            ${warnLegendHtml}
          </div>
          <div class="p-footer">
            <span>CÔNG TY CỔ PHẦN THANG MÁY FUJIALPHA — Phương án số ${escapeHtml(st.optionNumber)}</span>
            <span>Trang 2/${totalPages}</span>
          </div>
        </div>
      `;

      let page3 = "";
      if (printIncludeCad) {
        const uid = `p${escapeHtml(st.optionNumber)}_${Math.random().toString(36).slice(2, 6)}`;
        page3 = `
          <div class="a4-page">
            <div class="a4-page-body">
              ${renderPrintHeaderHtml()}
              <div class="p-doc-title" style="font-size:12.5px;margin-bottom:4px;">PHỤ LỤC BẢN VẼ KỸ THUẬT CAD 2D — PHƯƠNG ÁN ${escapeHtml(st.optionNumber)} (${escapeHtml(st.elevatorCode)})</div>
              <div class="p-cad-section-title">1. BẢN VẼ MẶT BẰNG HỐ THANG — CABIN — ĐỐI TRỌNG — CỬA</div>
              <div class="p-cad-frame">${buildCadPlanSvg(st, "light", uid + "_plan")}</div>
              <div class="p-cad-section-title">2. BẢN VẼ MẶT CẮT ĐỨNG GIẾNG THANG — ĐỐI CHIẾU QCVN 02:2019</div>
              <div class="p-cad-frame">${buildCadElevationSvg(st, "light", uid + "_elev")}</div>
            </div>
            <div class="p-footer">
              <span>CÔNG TY CỔ PHẦN THANG MÁY FUJIALPHA — Phương án số ${escapeHtml(st.optionNumber)}</span>
              <span>Trang 3/3</span>
            </div>
          </div>
        `;
      }

      return page1 + page2 + page3;
    }

    function renderPreview(listToRender) {
      lastPreviewList = listToRender;
      const container = document.getElementById("printContainer");
      if (!container) return;
      container.innerHTML = listToRender.map(opt => buildOptionPrintHtml(opt)).join("");
      applyPreviewZoom();
    }

    function applyPreviewZoom(forceFull = false) {
      const container = document.getElementById("printContainer");
      if (!container) return;
      let scale = 1;
      if (!forceFull) {
        if (previewZoomMode === "75") {
          scale = 0.75;
        } else if (previewZoomMode === "fit") {
          const avail = Math.max(320, window.innerWidth - 48);
          scale = Math.min(1.15, Math.max(0.45, avail / 794));
        }
      }
      container.style.transform = scale === 1 ? "none" : `scale(${scale})`;
      // Adjust vertical space so scaled content doesn't leave huge blank footer gap
      const rawH = container.scrollHeight || 0;
      container.style.marginBottom = scale < 1 ? `${Math.round(rawH * (scale - 1))}px` : "0px";
    }

    function setPreviewZoom(mode) {
      previewZoomMode = mode;
      document.querySelectorAll(".p-zoom-btn").forEach(b => {
        b.classList.toggle("active", b.getAttribute("data-pzoom") === mode);
      });
      applyPreviewZoom(false);
    }

    function togglePrintIncludeCad(checked) {
      printIncludeCad = Boolean(checked);
      if (currentViewMode === "preview") {
        renderPreview(lastPreviewList || [state]);
      }
    }

    function setViewMode(mode) {
      currentViewMode = mode;
      const ed = document.getElementById("editorView");
      const pv = document.getElementById("previewView");
      const bEd = document.getElementById("btnModeEdit");
      const bPv = document.getElementById("btnModePreview");
      if (ed) ed.style.display = mode === "edit" ? "block" : "none";
      if (pv) pv.style.display = mode === "preview" ? "block" : "none";
      if (bEd) bEd.classList.toggle("active", mode === "edit");
      if (bPv) bPv.classList.toggle("active", mode === "preview");
      document.body.classList.toggle("preview-mode", mode === "preview");
      if (mode === "preview") {
        renderOptionTabs();
        renderPreview([state]);
        window.scrollTo({ top: 0, behavior: "instant" });
      }
    }

    function printCurrentOption() {
      if (currentViewMode !== "preview") {
        setViewMode("preview");
      } else {
        renderPreview([state]);
      }
      applyPreviewZoom(true);
      window.addEventListener("afterprint", () => applyPreviewZoom(false), { once: true });
      requestAnimationFrame(() => setTimeout(() => window.print(), 180));
    }

    function printAllOptions() {
      if (currentViewMode !== "preview") {
        setViewMode("preview");
      }
      renderPreview(optionsList);
      applyPreviewZoom(true);
      window.addEventListener("afterprint", () => applyPreviewZoom(false), { once: true });
      requestAnimationFrame(() => setTimeout(() => window.print(), 180));
    }

