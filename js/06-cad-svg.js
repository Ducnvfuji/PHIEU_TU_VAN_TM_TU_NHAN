/* ==========================================================================
 4D. CAD 2D LIVE — MẶT BẰNG & MẶT CẮT ĐỨNG CHUẨN KỸ THUẬT
 ========================================================================== */

// Đường kích thước ngang chuẩn CAD (có đường gióng + gạch chéo kiến trúc 45°)
function cadDimH(x1, x2, yDim, yRef, label, stroke, textColor, labelBelow = false) {
  const n = v => Math.round(v * 100) / 100;
  const dir = yDim < yRef ? -1 : 1;
  const extStart = yRef + dir * 3;
  const extEnd = yDim + dir * 4.5;
  const textY = labelBelow ? (yDim + 12.5) : (yDim - 5);
  return `
    <g class="cad-dim">
      <line x1="${n(x1)}" y1="${n(extStart)}" x2="${n(x1)}" y2="${n(extEnd)}" stroke="${stroke}" stroke-width="0.65" opacity="0.8"/>
      <line x1="${n(x2)}" y1="${n(extStart)}" x2="${n(x2)}" y2="${n(extEnd)}" stroke="${stroke}" stroke-width="0.65" opacity="0.8"/>
      <line x1="${n(x1 - 3)}" y1="${n(yDim)}" x2="${n(x2 + 3)}" y2="${n(yDim)}" stroke="${stroke}" stroke-width="0.9"/>
      <line x1="${n(x1 - 2.6)}" y1="${n(yDim + 2.6)}" x2="${n(x1 + 2.6)}" y2="${n(yDim - 2.6)}" stroke="${stroke}" stroke-width="1.35"/>
      <line x1="${n(x2 - 2.6)}" y1="${n(yDim + 2.6)}" x2="${n(x2 + 2.6)}" y2="${n(yDim - 2.6)}" stroke="${stroke}" stroke-width="1.35"/>
      <text x="${n((x1 + x2) / 2)}" y="${n(textY)}" text-anchor="middle" font-size="9" font-weight="700" fill="${textColor}">${label}</text>
    </g>`;
}

// Đường kích thước dọc chuẩn CAD
function cadDimV(y1, y2, xDim, xRef, label, stroke, textColor, labelRight = false) {
  const n = v => Math.round(v * 100) / 100;
  const dir = xDim < xRef ? -1 : 1;
  const extStart = xRef + dir * 3;
  const extEnd = xDim + dir * 4.5;
  const midY = (y1 + y2) / 2;
  const textEl = labelRight
    ? `<text x="${n(xDim + 7)}" y="${n(midY + 3)}" text-anchor="start" font-size="8.4" font-weight="700" fill="${textColor}">${label}</text>`
    : `<text x="${n(xDim - 6)}" y="${n(midY)}" text-anchor="middle" font-size="8.8" font-weight="700" fill="${textColor}" transform="rotate(-90 ${n(xDim - 6)} ${n(midY)})">${label}</text>`;
  return `
    <g class="cad-dim">
      <line x1="${n(extStart)}" y1="${n(y1)}" x2="${n(extEnd)}" y2="${n(y1)}" stroke="${stroke}" stroke-width="0.65" opacity="0.8"/>
      <line x1="${n(extStart)}" y1="${n(y2)}" x2="${n(extEnd)}" y2="${n(y2)}" stroke="${stroke}" stroke-width="0.65" opacity="0.8"/>
      <line x1="${n(xDim)}" y1="${n(y1 - 3)}" x2="${n(xDim)}" y2="${n(y2 + 3)}" stroke="${stroke}" stroke-width="0.9"/>
      <line x1="${n(xDim - 2.6)}" y1="${n(y1 + 2.6)}" x2="${n(xDim + 2.6)}" y2="${n(y1 - 2.6)}" stroke="${stroke}" stroke-width="1.35"/>
      <line x1="${n(xDim - 2.6)}" y1="${n(y2 + 2.6)}" x2="${n(xDim + 2.6)}" y2="${n(y2 - 2.6)}" stroke="${stroke}" stroke-width="1.35"/>
      ${textEl}
    </g>`;
}

function buildCadPlanSvg(st = state, theme = cadTheme, idSuffix = "live") {
  const p = getCadPalette(theme);
  const steel = isSteelShaft(st);
  const kind = getCadKind(st);
  const kindLabel = CAD_KIND_LABEL[kind] || "Hố thang máy";
  const rawW = Math.max(800, Number(st.shaftW) || 1600);
  const rawD = Math.max(800, Number(st.shaftD) || 1500);
  const eff = getEffectiveShaft(st);
  const effW = Math.max(700, eff.w || rawW);
  const effD = Math.max(700, eff.d || rawD);
  const cabW = Math.max(400, Number(st.cabinW) || 1100);
  const cabD = Math.max(400, Number(st.cabinD) || 950);
  const doorW = Math.max(500, Number(st.doorW) || 700);

  const isLeftCwt = st.cwtPosition === "Phía bên Trái Cabin";
  const isRightCwt = st.cwtPosition === "Phía bên Phải Cabin";
  const isOffsetDoor = st.doorAlignment === "Cửa lệch tim so với cabin";
  const isHomelift = st.elevatorRole === "Thang Homelift"
    || st.pulleyPos === "Bố trí theo thang homelift"
    || st.safetyGearPos === "Bố trí theo thang homelift";

  const cabExceed = cabW >= effW - 120 || cabD >= effD - 120;
  const doorWarn = st.doorCabinType === "CO" && (doorW < 600 || effW < (doorW * 2 + 100));

  const safeDoorType = escapeHtml(st.doorCabinType || "CO");
  const safeRailCab = escapeHtml(st.railCabinType || "T78");
  const safeRailCwt = escapeHtml(st.railCwtType || "T78");
  const safeSpeed = escapeHtml(st.speed || "1.0");

  const vbW = 580, vbH = 260;
  const padL = 62, padT = 42, padR = 192, padB = 46;
  const availW = vbW - padL - padR;
  const availH = vbH - padT - padB;
  const scale = Math.min(availW / rawW, availH / rawD);

  const sW = rawW * scale;
  const sD = rawD * scale;
  const sx = padL + (availW - sW) / 2;
  const sy = padT + (availH - sD) / 2;

  const eW = Math.min(sW, effW * scale);
  const eD = Math.min(sD, effD * scale);
  const ex = sx + (sW - eW) / 2;
  const ey = sy + (sD - eD) / 2;

  const cW = Math.min(eW - 10, cabW * scale);
  const cD = Math.min(eD - 10, cabD * scale);

  const frontGap = Math.max(10, 130 * scale);
  const cwtThick = Math.max(9, 140 * scale);
  let cx, cy, cwtRect = "";

  const gridId = `cadGrid_${idSuffix}`;
  const hatchId = `cadHatch_${idSuffix}`;
  const n = v => Math.round(v * 100) / 100;

  let cDDraw = cD;
  let railsSvg = "";
  if (isHomelift) {
    // Bố trí Homelift: đối trọng giữa phía sau cabin, 2 rail đối trọng sát 2 tai ĐT,
    // 2 rail cabin đặt lệch ra ngoài và sát vách sau cabin hơn, song song đối trọng
    const rearClusterSpace = Math.max(30, 320 * scale);
    cx = ex + (eW - cW) / 2;
    const maxCD = Math.max(24, eD - frontGap - rearClusterSpace);
    cDDraw = Math.min(cD, maxCD);
    cy = ey + eD - cDDraw - frontGap;

    const cabCenterX = cx + cW / 2;
    const cwW = Math.min(cW * 0.56, eW * 0.44);
    const cwD = Math.max(9, Math.min(15, rearClusterSpace * 0.42));
    const earW = 4.5;
    const earH = cwD * 0.46;
    const cwX = cabCenterX - cwW / 2;
    const cwY = ey + Math.max(5, (rearClusterSpace - cwD) * 0.30);
    const cwMidY = cwY + cwD / 2;

    const xCwtRailL = cwX - earW - 3.5;
    const xCwtRailR = cwX + cwW + earW + 3.5;
    const yCarRail = Math.min(cy - 6, cwMidY + cwD * 0.45);
    const carRailOffset = Math.max(10, Math.min(18, (eW - (cwW + earW * 2 + 16)) * 0.32));
    const xCarRailL = Math.max(ex + 6, xCwtRailL - carRailOffset);
    const xCarRailR = Math.min(ex + eW - 6, xCwtRailR + carRailOffset);

    const cwtPath = `M${n(cwX)},${n(cwY)} h${n(cwW)} v${n((cwD - earH) / 2)} h${n(earW)} v${n(earH)} h${n(-earW)} v${n((cwD - earH) / 2)} h${n(-cwW)} v${n(-(cwD - earH) / 2)} h${n(-earW)} v${n(-earH)} h${n(earW)} Z`;

    cwtRect = `
      <path d="${cwtPath}" fill="url(#${hatchId})" stroke="${p.cwtStroke}" stroke-width="1.3"/>
      <text x="${n(cabCenterX)}" y="${n(cwMidY + 2.4)}" text-anchor="middle" font-size="6.4" fill="${p.cwtText}" font-weight="800">ĐỐI TRỌNG</text>
      <!-- 2 rail đối trọng (sát 2 tai ĐT) -->
      <g stroke="${p.cwtStroke}" fill="none" stroke-width="1.6">
        <path d="M${n(xCwtRailL)},${n(cwMidY - 5)} v10 M${n(xCwtRailL)},${n(cwMidY)} h-5"/>
        <path d="M${n(xCwtRailR)},${n(cwMidY - 5)} v10 M${n(xCwtRailR)},${n(cwMidY)} h5"/>
      </g>`;

    railsSvg = `
      <!-- 2 rail cabin phía sau cabin, song song đối trọng (không đặt ở 2 hông) -->
      <g stroke="${p.rail}" fill="none">
        <line x1="${n(xCarRailL)}" y1="${n(ey)}" x2="${n(xCarRailL)}" y2="${n(yCarRail - 5.5)}" stroke-width="0.9" opacity="0.7"/>
        <line x1="${n(xCarRailR)}" y1="${n(ey)}" x2="${n(xCarRailR)}" y2="${n(yCarRail - 5.5)}" stroke-width="0.9" opacity="0.7"/>
        <line x1="${n(xCarRailL)}" y1="${n(yCarRail)}" x2="${n(cx + 12)}" y2="${n(cy)}" stroke-width="0.75" stroke-dasharray="2,2" opacity="0.6"/>
        <line x1="${n(xCarRailR)}" y1="${n(yCarRail)}" x2="${n(cx + cW - 12)}" y2="${n(cy)}" stroke-width="0.75" stroke-dasharray="2,2" opacity="0.6"/>
        <path d="M${n(xCarRailL)},${n(yCarRail - 5.5)} v11 M${n(xCarRailL)},${n(yCarRail)} h5" stroke-width="1.9"/>
        <path d="M${n(xCarRailR)},${n(yCarRail - 5.5)} v11 M${n(xCarRailR)},${n(yCarRail)} h-5" stroke-width="1.9"/>
      </g>`;
  } else {
    // Đối trọng + cặp ray dẫn hướng đối trọng (giữ nguyên cho thang tiêu chuẩn)
    if (isLeftCwt) {
      cx = ex + eW - cW - Math.max(7, 120 * scale);
      cy = ey + eD - cD - frontGap;
      const cwH = Math.min(cD * 0.78, eD * 0.64);
      const cwY = cy + (cD - cwH) / 2;
      const cwX = ex + 6;
      const cwMidX = cwX + cwtThick / 2;
      cwtRect = `
        <rect x="${n(cwX)}" y="${n(cwY)}" width="${n(cwtThick)}" height="${n(cwH)}" fill="url(#${hatchId})" stroke="${p.cwtStroke}" stroke-width="1.3"/>
        <path d="M${n(cwMidX - 3)},${n(cwY - 3)} h6 M${n(cwMidX)},${n(cwY - 3)} v3 M${n(cwMidX - 3)},${n(cwY + cwH + 3)} h6 M${n(cwMidX)},${n(cwY + cwH)} v3" stroke="${p.rail}" stroke-width="1.4"/>
        <text x="${n(cwMidX)}" y="${n(cwY + cwH / 2 + 2.5)}" text-anchor="middle" font-size="7" fill="${p.cwtText}" font-weight="800">ĐT</text>`;
    } else if (isRightCwt) {
      cx = ex + Math.max(7, 120 * scale);
      cy = ey + eD - cD - frontGap;
      const cwH = Math.min(cD * 0.78, eD * 0.64);
      const cwY = cy + (cD - cwH) / 2;
      const cwX = ex + eW - cwtThick - 6;
      const cwMidX = cwX + cwtThick / 2;
      cwtRect = `
        <rect x="${n(cwX)}" y="${n(cwY)}" width="${n(cwtThick)}" height="${n(cwH)}" fill="url(#${hatchId})" stroke="${p.cwtStroke}" stroke-width="1.3"/>
        <path d="M${n(cwMidX - 3)},${n(cwY - 3)} h6 M${n(cwMidX)},${n(cwY - 3)} v3 M${n(cwMidX - 3)},${n(cwY + cwH + 3)} h6 M${n(cwMidX)},${n(cwY + cwH)} v3" stroke="${p.rail}" stroke-width="1.4"/>
        <text x="${n(cwMidX)}" y="${n(cwY + cwH / 2 + 2.5)}" text-anchor="middle" font-size="7" fill="${p.cwtText}" font-weight="800">ĐT</text>`;
    } else {
      cx = ex + (eW - cW) / 2;
      cy = ey + eD - cD - frontGap;
      const cwW = Math.min(cW * 0.82, eW * 0.64);
      const cwX = cx + (cW - cwW) / 2;
      const cwY = ey + 6;
      const cwMidY = cwY + cwtThick / 2;
      cwtRect = `
        <rect x="${n(cwX)}" y="${n(cwY)}" width="${n(cwW)}" height="${n(cwtThick)}" fill="url(#${hatchId})" stroke="${p.cwtStroke}" stroke-width="1.3"/>
        <path d="M${n(cwX - 3)},${n(cwMidY - 3)} v6 M${n(cwX - 3)},${n(cwMidY)} h3 M${n(cwX + cwW + 3)},${n(cwMidY - 3)} v6 M${n(cwX + cwW)},${n(cwMidY)} h3" stroke="${p.rail}" stroke-width="1.4"/>
        <text x="${n(cwX + cwW / 2)}" y="${n(cwMidY + 2.5)}" text-anchor="middle" font-size="7.2" fill="${p.cwtText}" font-weight="800">ĐỐI TRỌNG</text>`;
    }

    // Ray dẫn hướng cabin chữ T + bát kẹp về tường hố
    const railY = cy + cD / 2;
    const railLX = cx - 5;
    const railRX = cx + cW + 5;
    railsSvg = `
      <g stroke="${p.rail}" fill="none">
        <!-- Bát kẹp ray trái/phải -->
        ${!isLeftCwt ? `<line x1="${n(ex)}" y1="${n(railY)}" x2="${n(railLX)}" y2="${n(railY)}" stroke-width="0.9" opacity="0.7"/>` : ""}
        ${!isRightCwt ? `<line x1="${n(railRX)}" y1="${n(railY)}" x2="${n(ex + eW)}" y2="${n(railY)}" stroke-width="0.9" opacity="0.7"/>` : ""}
        <!-- Mặt cắt ray chữ T -->
        <path d="M${n(railLX)},${n(railY - 5.5)} v11 M${n(railLX)},${n(railY)} h5" stroke-width="1.9"/>
        <path d="M${n(railRX)},${n(railY - 5.5)} v11 M${n(railRX)},${n(railY)} h-5" stroke-width="1.9"/>
      </g>`;
  }

  // Hệ cửa cabin + cửa tầng + mũi tên hướng mở cửa
  const dW = Math.min(cW - 6, doorW * scale);
  const dx = isOffsetDoor ? (cx + 8) : (cx + (cW - dW) / 2);
  const dy = cy + cDDraw;
  const yLanding = sy + sD;
  const doorColor = doorWarn ? "#DC2626" : p.doorOk;
  const dMidX = dx + dW / 2;

  const doorDetailSvg = st.doorCabinType === "SO"
    ? `
      <!-- Cửa cabin & cửa tầng mở lùa SO -->
      <line x1="${n(dx)}" y1="${n(dy)}" x2="${n(dx + dW)}" y2="${n(dy)}" stroke="${doorColor}" stroke-width="2.6"/>
      <line x1="${n(dx)}" y1="${n(yLanding)}" x2="${n(dx + dW)}" y2="${n(yLanding)}" stroke="${doorColor}" stroke-width="2.2" stroke-dasharray="5,2"/>
      <!-- Mũi tên chỉ hướng mở lùa -->
      <path d="M${n(dx + dW - 8)} ${n(dy + 4.5)} H${n(dx + 6)} l3 -2.2 m-3 2.2 l3 2.2" fill="none" stroke="${doorColor}" stroke-width="0.9"/>`
    : `
      <!-- Cửa cabin & cửa tầng mở tim CO -->
      <line x1="${n(dx)}" y1="${n(dy)}" x2="${n(dMidX - 1)}" y2="${n(dy)}" stroke="${doorColor}" stroke-width="2.6"/>
      <line x1="${n(dMidX + 1)}" y1="${n(dy)}" x2="${n(dx + dW)}" y2="${n(dy)}" stroke="${doorColor}" stroke-width="2.6"/>
      <line x1="${n(dx)}" y1="${n(yLanding)}" x2="${n(dMidX - 1)}" y2="${n(yLanding)}" stroke="${doorColor}" stroke-width="2.2"/>
      <line x1="${n(dMidX + 1)}" y1="${n(yLanding)}" x2="${n(dx + dW)}" y2="${n(yLanding)}" stroke="${doorColor}" stroke-width="2.2"/>
      <!-- Mũi tên mở 2 phía -->
      <path d="M${n(dMidX - 3)} ${n(dy + 4.5)} H${n(dx + 5)} l2.6 -2 m-2.6 2 l2.6 2" fill="none" stroke="${doorColor}" stroke-width="0.85"/>
      <path d="M${n(dMidX + 3)} ${n(dy + 4.5)} H${n(dx + dW - 5)} l-2.6 -2 m2.6 2 l-2.6 2" fill="none" stroke="${doorColor}" stroke-width="0.85"/>`;

  // Ký hiệu mũi tên lối vào
  const entranceSvg = `
    <g fill="${doorColor}" opacity="0.85">
      <polygon points="${n(dMidX)},${n(yLanding + 5)} ${n(dMidX - 4)},${n(yLanding + 11)} ${n(dMidX + 4)},${n(yLanding + 11)}"/>
    </g>`;

  const shaftPlan = cadShaftPlan({
    kind, p, id: idSuffix,
    sx, sy, sW, sD, ex, ey, eW, eD, scale,
    openCx: dMidX,
    openW: Math.max(dW + 8, (doorW + 200) * scale),
    bandPx: Math.max(0, ((Number(st.steelOuterW) || 0) - (Number(st.steelInnerW) || 0)) / 2) * scale
  });

  const cabStroke = cabExceed ? "#DC2626" : p.cabStroke;
  const gapW = effW - cabW;
  const gapD = effD - cabD;

  // Trục tim (Centerline CL) đi qua tâm cabin
  const cabCx = cx + cW / 2;
  const cabCy = cy + cDDraw / 2;
  const centerLinesSvg = `
    <g stroke="${p.dim}" stroke-width="0.65" stroke-dasharray="8,3,1.5,3" opacity="0.55">
      <line x1="${n(cabCx)}" y1="${n(sy - 12)}" x2="${n(cabCx)}" y2="${n(sy + sD + 12)}"/>
      <line x1="${n(sx - 12)}" y1="${n(cabCy)}" x2="${n(sx + sW + 12)}" y2="${n(cabCy)}"/>
    </g>
    <text x="${n(cabCx + 3)}" y="${n(sy - 6)}" font-size="6.8" font-weight="700" fill="${p.dim}" opacity="0.75">CL</text>`;

  // Khung kích thước chuẩn CAD
  const dimW = cadDimH(sx, sx + sW, sy - 20, sy - 8, `W = ${rawW}${steel ? ` (LL ${effW})` : ""}`, p.dim, p.dimText, false);
  const dimD = cadDimV(sy, sy + sD, sx - 20, sx - 8, `D = ${rawD}${steel ? ` (LL ${effD})` : ""}`, p.dim, p.dimText, false);
  const dimDoor = cadDimH(dx, dx + dW, sy + sD + 22, sy + sD + 10, `Cửa DW = ${doorW} (${safeDoorType})`, doorColor, doorColor, true);

  return `<svg viewBox="0 0 ${vbW} ${vbH}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="${gridId}" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M 16 0 L 0 0 0 16" fill="none" stroke="${p.grid}" stroke-width="0.65"/>
      </pattern>
      <pattern id="${hatchId}" width="5" height="5" patternTransform="rotate(45 0 0)" patternUnits="userSpaceOnUse">
        <line x1="0" y1="0" x2="0" y2="5" stroke="${p.cwtStroke}" stroke-width="1" opacity="0.6"/>
      </pattern>
      ${shaftPlan.defs}
    </defs>

    <rect width="${vbW}" height="${vbH}" fill="${p.bg}"/>
    <rect width="${vbW}" height="${vbH}" fill="url(#${gridId})"/>

    <!-- Tiêu đề góc bản vẽ -->
    <text x="10" y="15" font-family="Segoe UI, Arial, sans-serif" font-size="8.5" font-weight="800" fill="${p.panelTitle}" letter-spacing="0.4">MẶT BẰNG HỐ THANG</text>
    <text x="10" y="25" font-family="Segoe UI, Arial, sans-serif" font-size="7.5" fill="${p.panelMuted}">${escapeHtml(kindLabel)}</text>

    ${shaftPlan.svg}
    ${centerLinesSvg}
    ${cwtRect}
    ${railsSvg}

    <!-- Cabin 2 lớp vách + tay vịn vách sau -->
    <rect x="${n(cx)}" y="${n(cy)}" width="${n(cW)}" height="${n(cDDraw)}" fill="${p.cabFill}" stroke="${cabStroke}" stroke-width="1.6"/>
    <rect x="${n(cx + 3)}" y="${n(cy + 3)}" width="${n(Math.max(4, cW - 6))}" height="${n(Math.max(4, cDDraw - 6))}" fill="none" stroke="${cabStroke}" stroke-width="0.65" opacity="0.6"/>
    <!-- Tay vịn vách sau -->
    <line x1="${n(cx + 8)}" y1="${n(cy + 6.5)}" x2="${n(cx + cW - 8)}" y2="${n(cy + 6.5)}" stroke="${cabStroke}" stroke-width="1.1" opacity="0.55"/>
    <!-- Đường chéo tâm cabin -->
    <line x1="${n(cx + 3)}" y1="${n(cy + 3)}" x2="${n(cx + cW - 3)}" y2="${n(cy + cDDraw - 3)}" stroke="${cabStroke}" stroke-width="0.5" stroke-dasharray="3,3" opacity="0.35"/>
    <line x1="${n(cx + cW - 3)}" y1="${n(cy + 3)}" x2="${n(cx + 3)}" y2="${n(cy + cDDraw - 3)}" stroke="${cabStroke}" stroke-width="0.5" stroke-dasharray="3,3" opacity="0.35"/>

    <text x="${n(cabCx)}" y="${n(cabCy - 2)}" text-anchor="middle" font-size="9" font-weight="800" fill="${p.cabText}">CABIN</text>
    <text x="${n(cabCx)}" y="${n(cabCy + 9.5)}" text-anchor="middle" font-size="8.4" font-weight="700" fill="${p.cabSub}">${cabW}×${cabD}</text>

    ${doorDetailSvg}
    ${entranceSvg}

    <!-- Các đường kích thước -->
    ${dimW}
    ${dimD}
    ${dimDoor}

    <!-- Khung tên thông số mặt bằng -->
    <g transform="translate(398, 12)" font-family="Segoe UI, Arial, sans-serif" font-size="9.4">
      <rect x="0" y="0" width="172" height="236" rx="5" fill="${p.panelBg}" stroke="${p.panelBorder}" stroke-width="1"/>
      <text x="10" y="17" fill="${p.panelTitle}" font-weight="800" font-size="9.8">THÔNG SỐ MẶT BẰNG</text>
      <text x="10" y="29" fill="${p.panelMuted}" font-size="8.2">${escapeHtml(kindLabel)}</text>
      <line x1="10" y1="35" x2="162" y2="35" stroke="${p.panelBorder}" stroke-width="0.9"/>

      <rect x="10" y="43" width="10" height="10" fill="none" stroke="${p.innerStroke}" stroke-width="1.5"/>
      <text x="26" y="51.5" fill="${p.panelText}">Hố chờ: <tspan font-weight="700">${rawW}×${rawD}</tspan></text>

      <rect x="10" y="61" width="10" height="10" fill="${p.cabFill}" stroke="${cabStroke}" stroke-width="1.4"/>
      <text x="26" y="69.5" fill="${p.cabSub}">Cabin: <tspan font-weight="700">${cabW}×${cabD}</tspan></text>

      <rect x="10" y="79" width="10" height="10" fill="url(#${hatchId})" stroke="${p.cwtStroke}" stroke-width="1.2"/>
      <text x="26" y="87.5" fill="${p.cwtText}">ĐT: ${isHomelift ? "Sau (Homelift, rail // ĐT)" : (isLeftCwt ? "Bên trái" : (isRightCwt ? "Bên phải" : "Phía sau"))}</text>

      <line x1="10" y1="102" x2="20" y2="102" stroke="${doorColor}" stroke-width="2.8"/>
      <text x="26" y="105.5" fill="${doorColor}">Cửa: <tspan font-weight="700">${doorW} (${safeDoorType})</tspan></text>

      <path d="M12,116 v8 M12,120 h7" stroke="${p.rail}" stroke-width="1.8" fill="none"/>
      <text x="26" y="123.5" fill="${p.rail}">Rail: ${safeRailCab} / ${safeRailCwt}</text>

      <line x1="10" y1="134" x2="162" y2="134" stroke="${p.panelBorder}" stroke-width="0.8" stroke-dasharray="3,2"/>
      <text x="10" y="150" fill="${p.panelMuted}" font-size="9">Khe hở tổng W: <tspan font-weight="700" fill="${p.panelText}">${gapW} mm</tspan></text>
      <text x="10" y="165" fill="${p.panelMuted}" font-size="9">Khe hở tổng D: <tspan font-weight="700" fill="${p.panelText}">${gapD} mm</tspan></text>
      <text x="10" y="180" fill="${p.panelMuted}" font-size="9">Tim cửa: <tspan font-weight="700" fill="${isOffsetDoor ? p.warn : p.panelText}">${isOffsetDoor ? "Lệch tim" : "Cân tim"}</tspan></text>
      <text x="10" y="195" fill="${p.panelMuted}" font-size="9">Tải / Tốc độ: <tspan font-weight="700" fill="${p.panelText}">${Number(st.loadKg) || 450}kg · ${safeSpeed}m/s</tspan></text>

      <line x1="10" y1="206" x2="162" y2="206" stroke="${p.panelBorder}" stroke-width="0.8"/>
      <text x="10" y="224" fill="${(cabExceed || doorWarn) ? p.warn : p.ok}" font-weight="800" font-size="9.4">
        ${(cabExceed || doorWarn) ? "⚠️ Kiểm tra khe hở / cửa!" : "✓ Mặt bằng hợp lệ"}
      </text>
    </g>
  </svg>`;
}

function buildCadElevationSvg(st = state, theme = cadTheme, idSuffix = "live") {
  const p = getCadPalette(theme);
  const q = evaluateQCVN(st);
  const kind = getCadKind(st);
  const isMRL = st.machineRoom === "Thang không phòng máy";
  const pit = Math.max(400, Number(st.pitDepth) || 1400);
  const oh = Math.max(2500, Number(st.ohHeight) || 4600);
  const beam = Math.max(2000, Number(st.beamHeight) || 3500);
  const room = Math.max(1200, Number(st.roomHeight) || 2200);
  const cabH = Math.max(1800, Number(st.cabinH) || 2350);
  const doorH = Math.max(1800, Number(st.doorH) || 2100);
  const fCount = Math.max(2, Number(st.floors) || 5);
  const floorHeights = Array.isArray(st.floorHeights) && st.floorHeights.length === fCount - 1
    ? st.floorHeights.map(v => Math.max(1000, Number(v) || 3400))
    : Array.from({ length: fCount - 1 }, () => Number(st.avgFloorHeight) || 3400);
  const travel = floorHeights.reduce((a, b) => a + b, 0);

  const labelsRaw = String(st.floorLabels || "").split(",").map(s => s.trim()).filter(Boolean);
  const getFLbl = (idx) => {
    const raw = labelsRaw[idx] || String(idx + 1);
    return /F$/i.test(raw) ? raw : `${raw}F`;
  };

  const vbW = 580, vbH = 260;
  const gridId = `cadElevGrid_${idSuffix}`;
  const n = v => Math.round(v * 100) / 100;

  // Thu gọn bề rộng giếng thang để khu vực kích thước 2 bên rộng rãi, không đè chữ
  const shaftX = 128, shaftW = 112;
  const topPad = 24, botPad = 18;
  const usableH = vbH - topPad - botPad;

  const mrExtraH = isMRL ? 0 : 34;
  const pitDrawH = Math.max(26, Math.min(38, usableH * 0.15));
  const ohDrawH = Math.max(58, Math.min(76, usableH * 0.30));
  const travelDrawH = usableH - mrExtraH - pitDrawH - ohDrawH;

  const yTopMR = topPad;
  const ySlabTop = topPad + mrExtraH;
  const yTopFloor = ySlabTop + ohDrawH;
  const yFirstFloor = yTopFloor + travelDrawH;
  const yPitBottom = yFirstFloor + pitDrawH;

  const pitColor = q.pitOk ? p.ok : "#DC2626";
  const ohColor = q.ohOk ? p.ok : "#DC2626";
  const beamColor = (q.beamOk && q.motorSpaceOk) ? p.ok : "#DC2626";
  const roomColor = q.roomOk ? p.ok : "#DC2626";

  // Các tầng + ký hiệu cao độ tam giác + ô cửa tầng mờ
  let floorsSvg = "";
  let doorsElevSvg = "";
  const floorYs = [];
  let acc = 0;
  const avgStepPx = travelDrawH / Math.max(1, fCount - 1);
  const landingDoorH = Math.max(8, Math.min(18, avgStepPx * 0.62));

  for (let i = 0; i < fCount; i++) {
    const frac = travel > 0 ? (acc / travel) : (i / Math.max(1, fCount - 1));
    const fy = yFirstFloor - frac * travelDrawH;
    floorYs.push(fy);
    const lbl = getFLbl(i);
    const isEdge = (i === 0 || i === fCount - 1);

    // Đường sàn tầng
    floorsSvg += `
      <line x1="${n(shaftX - 24)}" y1="${n(fy)}" x2="${n(shaftX + shaftW + 14)}" y2="${n(fy)}" stroke="${p.floorLine}" stroke-width="${isEdge ? 1.25 : 0.75}" stroke-dasharray="${isEdge ? "none" : "3,2"}"/>
      <!-- Ký hiệu cao độ tam giác chuẩn kiến trúc -->
      <polygon points="${n(shaftX - 18)},${n(fy)} ${n(shaftX - 22)},${n(fy - 4.5)} ${n(shaftX - 14)},${n(fy - 4.5)}" fill="none" stroke="${p.dimText}" stroke-width="0.75"/>
      <text x="${n(shaftX - 25)}" y="${n(fy + 2.5)}" text-anchor="end" font-size="7.8" font-weight="700" fill="${p.dimText}">${escapeHtml(lbl)}</text>`;

    // Ô cửa tầng mờ ở các tầng dưới tầng trên cùng
    if (i < fCount - 1 && avgStepPx >= 12) {
      const doorWDraw = shaftW * 0.44;
      const doorXDraw = shaftX + (shaftW - doorWDraw) / 2 - 4;
      doorsElevSvg += `
        <rect x="${n(doorXDraw)}" y="${n(fy - landingDoorH)}" width="${n(doorWDraw)}" height="${n(landingDoorH)}" fill="none" stroke="${p.doorOk}" stroke-width="0.65" stroke-dasharray="2,2" opacity="0.5"/>
        <line x1="${n(doorXDraw + doorWDraw / 2)}" y1="${n(fy - landingDoorH)}" x2="${n(doorXDraw + doorWDraw / 2)}" y2="${n(fy)}" stroke="${p.doorOk}" stroke-width="0.5" opacity="0.45"/>`;
    }

    if (i < fCount - 1) {
      const nextFrac = travel > 0 ? ((acc + floorHeights[i]) / travel) : ((i + 1) / Math.max(1, fCount - 1));
      const nextFy = yFirstFloor - nextFrac * travelDrawH;
      if (fCount <= 7 && (fy - nextFy) >= 12) {
        floorsSvg += `<text x="${n(shaftX - 25)}" y="${n((fy + nextFy) / 2 + 2.5)}" text-anchor="end" font-size="6.8" fill="${p.panelMuted}">${floorHeights[i]}</text>`;
      }
      acc += floorHeights[i];
    }
  }

  // Mốc cốt ±0.000 tại tầng thấp nhất
  floorsSvg += `<text x="${n(shaftX - 25)}" y="${n(yFirstFloor + 10.5)}" text-anchor="end" font-size="6.6" fill="${p.panelMuted}">±0.000</text>`;

  const shaftElev = cadShaftElev({ kind, p, id: idSuffix, X: shaftX, W: shaftW, yTop: ySlabTop, yBot: yPitBottom, floorYs, isMRL });

  // Cabin tại tầng trên cùng trong vùng OH
  const ohScale = ohDrawH / oh;
  const cabDrawH = Math.max(26, Math.min(ohDrawH - 14, cabH * ohScale));
  const cabDrawW = shaftW - 34;
  const cabX = shaftX + 12;
  const cabY = yTopFloor - cabDrawH;
  const cabMidX = cabX + cabDrawW / 2;

  // Đối trọng nằm bên phải trong giếng thang (vị trí giữa hành trình)
  const cwtX = shaftX + shaftW - 14;
  const cwtW = 9;
  const cwtH = Math.max(18, Math.min(34, travelDrawH * 0.28));
  const cwtY = yTopFloor + (travelDrawH - cwtH) * 0.45;
  const cwtMidX = cwtX + cwtW / 2;

  // Hệ ray dọc giếng thang
  const guideRailsElev = `
    <line x1="${n(cabMidX)}" y1="${n(ySlabTop)}" x2="${n(cabMidX)}" y2="${n(yPitBottom)}" stroke="${p.rail}" stroke-width="0.7" stroke-dasharray="6,3" opacity="0.45"/>
    <line x1="${n(cwtMidX)}" y1="${n(ySlabTop)}" x2="${n(cwtMidX)}" y2="${n(yPitBottom)}" stroke="${p.rail}" stroke-width="0.7" stroke-dasharray="6,3" opacity="0.45"/>`;

  // Máy kéo + puly + cáp tải (MRL vs MR)
  let topMachinerySvg = "";
  let ropesSvg = "";
  if (isMRL) {
    const beamY = Math.max(ySlabTop + 12, Math.min(yTopFloor - 14, yTopFloor - beam * ohScale));
    const motorSpace = oh - beam;
    const sheaveCx = shaftX + shaftW - 22;
    const sheaveCy = Math.max(ySlabTop + 7, beamY - 10);

    ropesSvg = `
      <g stroke="${p.cwtStroke}" stroke-width="0.85" opacity="0.8">
        <line x1="${n(cabMidX - 1.5)}" y1="${n(sheaveCy)}" x2="${n(cabMidX - 1.5)}" y2="${n(cabY - 3)}"/>
        <line x1="${n(cabMidX + 1.5)}" y1="${n(sheaveCy)}" x2="${n(cabMidX + 1.5)}" y2="${n(cabY - 3)}"/>
        <line x1="${n(cwtMidX)}" y1="${n(sheaveCy)}" x2="${n(cwtMidX)}" y2="${n(cwtY)}"/>
        <line x1="${n(cabMidX)}" y1="${n(sheaveCy)}" x2="${n(sheaveCx)}" y2="${n(sheaveCy)}" stroke-dasharray="2,1.5"/>
      </g>`;

    topMachinerySvg = `
      <!-- Dầm I đặt máy MRL -->
      <rect x="${n(shaftX + 1)}" y="${n(beamY - 4.5)}" width="${n(shaftW - 2)}" height="4.5" fill="${p.beamFill}" stroke="${beamColor}" stroke-width="1.1"/>
      <!-- Động cơ + puly kéo MRL -->
      <rect x="${n(sheaveCx - 16)}" y="${n(sheaveCy - 5.5)}" width="16" height="11" rx="2" fill="${p.cwtStroke}" opacity="0.85"/>
      <circle cx="${n(sheaveCx)}" cy="${n(sheaveCy)}" r="5.5" fill="${p.bg}" stroke="${p.cwtStroke}" stroke-width="1.6"/>
      <circle cx="${n(sheaveCx)}" cy="${n(sheaveCy)}" r="1.5" fill="${p.cwtStroke}"/>
      <text x="${n(sheaveCx - 8)}" y="${n(sheaveCy + 2.2)}" text-anchor="middle" font-size="5.6" font-weight="800" fill="#111827">ĐC</text>
      <!-- DIM Dầm máy -->
      ${cadDimV(beamY, yTopFloor, shaftX + shaftW + 22, shaftX + shaftW + 10, `Dầm=${beam} (ĐC:${motorSpace})`, beamColor, beamColor, true)}`;
  } else {
    const sheaveCx = cabMidX + 12;
    const sheaveCy = ySlabTop - 15;
    ropesSvg = `
      <g stroke="${p.cwtStroke}" stroke-width="0.85" opacity="0.8">
        <line x1="${n(cabMidX - 1.5)}" y1="${n(sheaveCy)}" x2="${n(cabMidX - 1.5)}" y2="${n(cabY - 3)}"/>
        <line x1="${n(cabMidX + 1.5)}" y1="${n(sheaveCy)}" x2="${n(cabMidX + 1.5)}" y2="${n(cabY - 3)}"/>
        <line x1="${n(cwtMidX)}" y1="${n(sheaveCy)}" x2="${n(cwtMidX)}" y2="${n(cwtY)}"/>
        <line x1="${n(cabMidX)}" y1="${n(sheaveCy - 5)}" x2="${n(sheaveCx)}" y2="${n(sheaveCy - 5)}"/>
      </g>`;

    topMachinerySvg = `
      <!-- Phòng máy MR -->
      <rect x="${n(shaftX - 12)}" y="${n(yTopMR)}" width="${n(shaftW + 24)}" height="${n(mrExtraH)}" fill="${p.panelBg}" stroke="${roomColor}" stroke-width="1.3"/>
      <!-- Bệ máy + máy kéo + puly -->
      <rect x="${n(sheaveCx - 20)}" y="${n(ySlabTop - 9)}" width="36" height="3.5" fill="${p.beamFill}" stroke="${p.wallStroke}" stroke-width="0.7"/>
      <rect x="${n(sheaveCx - 16)}" y="${n(sheaveCy - 5)}" width="16" height="11" rx="2" fill="${p.cwtStroke}" opacity="0.85"/>
      <circle cx="${n(sheaveCx + 4)}" cy="${n(sheaveCy)}" r="6" fill="${p.bg}" stroke="${p.cwtStroke}" stroke-width="1.6"/>
      <circle cx="${n(sheaveCx + 4)}" cy="${n(sheaveCy)}" r="1.6" fill="${p.cwtStroke}"/>
      <text x="${n(sheaveCx - 8)}" y="${n(sheaveCy + 2.2)}" text-anchor="middle" font-size="5.6" font-weight="800" fill="#111827">MK</text>
      <!-- DIM Phòng máy -->
      ${cadDimV(yTopMR, ySlabTop, shaftX + shaftW + 22, shaftX + shaftW + 12, `PM = ${room}mm`, roomColor, roomColor, true)}`;
  }

  // Giảm chấn lò xo đáy PIT (cabin + đối trọng)
  const bufH = Math.min(12, pitDrawH * 0.42);
  const drawBuffer = (bx) => `
    <g stroke="${p.cwtStroke}" fill="none" stroke-width="1.1">
      <line x1="${n(bx - 5)}" y1="${n(yPitBottom - 1)}" x2="${n(bx + 5)}" y2="${n(yPitBottom - 1)}" stroke-width="1.8"/>
      <path d="M${n(bx - 3.2)} ${n(yPitBottom - 1)} L${n(bx + 3.2)} ${n(yPitBottom - bufH * 0.35)} L${n(bx - 3.2)} ${n(yPitBottom - bufH * 0.7)} L${n(bx + 3.2)} ${n(yPitBottom - bufH)}"/>
      <line x1="${n(bx - 4.5)}" y1="${n(yPitBottom - bufH)}" x2="${n(bx + 4.5)}" y2="${n(yPitBottom - bufH)}" stroke-width="1.5"/>
    </g>`;

  // Đường kích thước chính chuẩn CAD
  const dimOH = cadDimV(ySlabTop, yTopFloor, shaftX - 64, shaftX - 24, `OH=${oh}`, ohColor, ohColor, false);
  const dimHT = cadDimV(yTopFloor, yFirstFloor, shaftX - 90, shaftX - 24, `HT=${travel}`, p.cabStroke, p.cabSub, false);
  const dimPIT = cadDimV(yFirstFloor, yPitBottom, shaftX + shaftW + 22, shaftX + shaftW + 10, `PIT = ${pit}mm`, pitColor, pitColor, true);

  // Bảng đối chiếu QCVN 02:2019 bên phải
  const motorSpaceVal = oh - beam;
  const summaryRows = isMRL ? [
    { lbl: "OH thực / chuẩn:", val: `${oh} / ≥${q.reqOH}`, ok: q.ohOk },
    { lbl: `Dầm (${st.beamLayout}):`, val: `${beam} / ≥${q.reqBeam}`, ok: q.beamOk },
    { lbl: "Khoảng ĐC (OH−D):", val: `${motorSpaceVal} / ≥${q.reqMotorSpace}`, ok: q.motorSpaceOk },
    { lbl: "Hố PIT thực / chuẩn:", val: `${pit} / ≥${q.reqPIT}`, ok: q.pitOk }
  ] : [
    { lbl: "Phòng máy MR:", val: `${room} / ≥${q.reqRoom}`, ok: q.roomOk },
    { lbl: "OH thực / chuẩn:", val: `${oh} / ≥${q.reqOH}`, ok: q.ohOk },
    { lbl: "Hố PIT thực / chuẩn:", val: `${pit} / ≥${q.reqPIT}`, ok: q.pitOk },
    { lbl: "Puly cabin MR:", val: q.pulleyOk ? "Trên cabin" : "Sai quy chuẩn", ok: q.pulleyOk }
  ];

  const summaryHtml = summaryRows.map((r, idx) => `
    <text x="10" y="${78 + idx * 24}" fill="${p.panelMuted}" font-size="8.8">${escapeHtml(r.lbl)}</text>
    <text x="10" y="${90 + idx * 24}" fill="${r.ok ? p.ok : "#DC2626"}" font-weight="800" font-size="9.4">${r.ok ? "✓" : "▲"} ${escapeHtml(r.val)} mm</text>
  `).join("");

  return `<svg viewBox="0 0 ${vbW} ${vbH}" xmlns="http://www.w3.org/2000/svg">
    <defs>
      <pattern id="${gridId}" width="16" height="16" patternUnits="userSpaceOnUse">
        <path d="M 16 0 L 0 0 0 16" fill="none" stroke="${p.grid}" stroke-width="0.65"/>
      </pattern>
      ${shaftElev.defs}
    </defs>

    <rect width="${vbW}" height="${vbH}" fill="${p.bg}"/>
    <rect width="${vbW}" height="${vbH}" fill="url(#${gridId})"/>

    <!-- Tiêu đề góc bản vẽ -->
    <text x="10" y="14" font-family="Segoe UI, Arial, sans-serif" font-size="8.3" font-weight="800" fill="${p.panelTitle}" letter-spacing="0.4">MẶT CẮT ĐỨNG GIẾNG THANG</text>

    <!-- Kết cấu giếng thang -->
    ${shaftElev.svg}

    <!-- Vùng Hố PIT -->
    <rect x="${n(shaftX)}" y="${n(yFirstFloor)}" width="${n(shaftW)}" height="${n(pitDrawH)}" fill="${p.pitFill}"/>

    <!-- Ray dẫn hướng & dây cáp -->
    ${guideRailsElev}
    ${ropesSvg}

    <!-- Các sàn tầng & ô cửa tầng -->
    ${doorsElevSvg}
    ${floorsSvg}

    <!-- Khối đối trọng -->
    <rect x="${n(cwtX)}" y="${n(cwtY)}" width="${n(cwtW)}" height="${n(cwtH)}" fill="${p.panelBg}" stroke="${p.cwtStroke}" stroke-width="1.2"/>
    <line x1="${n(cwtX + 2)}" y1="${n(cwtY + 4)}" x2="${n(cwtX + cwtW - 2)}" y2="${n(cwtY + 4)}" stroke="${p.cwtStroke}" stroke-width="0.7"/>
    <line x1="${n(cwtX + 2)}" y1="${n(cwtY + cwtH - 4)}" x2="${n(cwtX + cwtW - 2)}" y2="${n(cwtY + cwtH - 4)}" stroke="${p.cwtStroke}" stroke-width="0.7"/>

    <!-- Giảm chấn lò xo đáy PIT -->
    ${drawBuffer(cabMidX)}
    ${drawBuffer(cwtMidX)}

    <!-- Cabin tại tầng trên cùng (có khung treo trên + sàn cabin) -->
    <rect x="${n(cabX - 2)}" y="${n(cabY - 3)}" width="${n(cabDrawW + 4)}" height="3" fill="${p.cabStroke}" opacity="0.85"/>
    <rect x="${n(cabX)}" y="${n(cabY)}" width="${n(cabDrawW)}" height="${n(cabDrawH)}" fill="${p.cabFill}" stroke="${p.cabStroke}" stroke-width="1.5"/>
    <rect x="${n(cabX - 2)}" y="${n(yTopFloor - 2.5)}" width="${n(cabDrawW + 4)}" height="2.5" fill="${p.cabStroke}" opacity="0.85"/>
    <text x="${n(cabMidX)}" y="${n(cabY + cabDrawH / 2 - 1.5)}" text-anchor="middle" font-size="8.2" font-weight="800" fill="${p.cabText}">CABIN</text>
    <text x="${n(cabMidX)}" y="${n(cabY + cabDrawH / 2 + 8.5)}" text-anchor="middle" font-size="7.2" font-weight="700" fill="${p.cabSub}">C=${cabH} · Cửa ${doorH}</text>

    <!-- Phòng máy / Dầm máy -->
    ${topMachinerySvg}

    <!-- Các đường kích thước OH, HT, PIT -->
    ${dimOH}
    ${dimHT}
    ${dimPIT}

    <!-- Khung đối chiếu QCVN 02:2019 bên phải -->
    <g transform="translate(388, 12)" font-family="Segoe UI, Arial, sans-serif" font-size="9.4">
      <rect x="0" y="0" width="182" height="236" rx="5" fill="${p.panelBg}" stroke="${p.panelBorder}" stroke-width="1"/>
      <text x="10" y="17" fill="${p.panelTitle}" font-weight="800" font-size="9.6">MẶT CẮT ĐỨNG — QCVN 02:2019</text>
      <line x1="10" y1="24" x2="172" y2="24" stroke="${p.panelBorder}" stroke-width="0.9"/>
      <text x="10" y="40" fill="${p.panelText}" font-size="9">Kiểu: <tspan font-weight="700">${isMRL ? "Không phòng máy (MRL)" : "Có phòng máy (MR)"}</tspan></text>
      <text x="10" y="55" fill="${p.panelText}" font-size="9">Số tầng: <tspan font-weight="700">${fCount}F/${st.stops}S/${st.doors}D</tspan> · HT: <tspan font-weight="700">${travel}</tspan></text>
      <line x1="10" y1="64" x2="172" y2="64" stroke="${p.panelBorder}" stroke-width="0.8" stroke-dasharray="3,2"/>
      ${summaryHtml}
      <line x1="10" y1="180" x2="172" y2="180" stroke="${p.panelBorder}" stroke-width="0.8"/>
      <text x="10" y="197" fill="${p.panelMuted}" font-size="8.8">Cao tầng TB: <tspan font-weight="700" fill="${(Number(st.avgFloorHeight) || 0) > 3400 ? "#DC2626" : p.panelText}">${st.avgFloorHeight} mm</tspan></text>
      <text x="10" y="218" fill="${q.ok ? p.ok : "#DC2626"}" font-weight="800" font-size="9.6">
        ${q.ok ? "✓ Đạt chuẩn QCVN 02:2019" : "⚠️ Có thông số chưa đạt QCVN"}
      </text>
    </g>
  </svg>`;
}

function renderCadPlan() {
  const stage = document.getElementById("cadPlanStage");
  const meta = document.getElementById("cadPlanMeta");
  const box = document.getElementById("cadPlanBox");
  if (!stage) return;

  if (box) box.classList.toggle("cad-light", cadTheme === "light");
  const themeLabel = cadTheme === "dark" ? "☀️ Nền trắng" : "🌙 Nền tối AutoCAD";
  const btnT1 = document.getElementById("btnCadTheme");
  const btnT2 = document.getElementById("btnCadZoomTheme");
  if (btnT1) btnT1.textContent = themeLabel;
  if (btnT2) btnT2.textContent = themeLabel;

  ["btnCadPlan", "btnCadZoomPlan"].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.classList.toggle("active", cadMode === "plan");
  });
  ["btnCadElev", "btnCadZoomElev"].forEach(id => {
    const b = document.getElementById(id);
    if (b) b.classList.toggle("active", cadMode === "elevation");
  });

  const steel = isSteelShaft();
  const isLeftCwt = state.cwtPosition === "Phía bên Trái Cabin";
  const isRightCwt = state.cwtPosition === "Phía bên Phải Cabin";
  if (meta) {
    meta.textContent = cadMode === "plan"
      ? `${steel ? "Khung thép" : "Hố BT"} · ĐT: ${(state.elevatorRole === "Thang Homelift" || state.pulleyPos === "Bố trí theo thang homelift" || state.safetyGearPos === "Bố trí theo thang homelift") ? "Sau (Homelift)" : (isLeftCwt ? "Trái" : (isRightCwt ? "Phải" : "Sau"))} · Cửa ${state.doorCabinType || "CO"}`
      : `${state.machineRoom === "Thang không phòng máy" ? "MRL" : "MR"} · ${state.floors}F · PIT ${state.pitDepth} / OH ${state.ohHeight}`;
  }

  const svgLive = cadMode === "plan"
    ? buildCadPlanSvg(state, cadTheme, "live")
    : buildCadElevationSvg(state, cadTheme, "live");
  stage.innerHTML = svgLive;

  // Sync zoom modal if open
  const zoomModal = document.getElementById("cadZoomModal");
  const zoomStage = document.getElementById("cadZoomStage");
  if (zoomModal && zoomModal.classList.contains("open") && zoomStage) {
    zoomStage.className = `cad-zoom-stage ${cadTheme}`;
    zoomStage.innerHTML = cadMode === "plan"
      ? buildCadPlanSvg(state, cadTheme, "zoom")
      : buildCadElevationSvg(state, cadTheme, "zoom");
  }
}

function setCadMode(mode) {
  cadMode = mode === "elevation" ? "elevation" : "plan";
  renderCadPlan();
  updateValidationStatusBar();
}

function toggleCadTheme() {
  cadTheme = cadTheme === "dark" ? "light" : "dark";
  renderCadPlan();
}

function openCadZoomModal() {
  openModal("cadZoomModal");
  renderCadPlan();
}