/* ==========================================================================
 4C. CAD - KIỂU KẾT CẤU HỐ THANG (MẶT BẰNG + MẶT ĐỨNG)
 Kiểu vẽ lấy từ SHAFT_STRUCTURE_MAP[].cad :
 rc (BTCT toàn bộ) | brick (BT tường gạch) | bent (thép chấn)
 alu (nhôm định hình) | section (thép hình)
 - cadShaftPlan(o) : phần vẽ hố trong buildCadPlanSvg()
 - cadShaftElev(o) : phần vẽ giếng trong buildCadElevationSvg()
 Hình vẽ mang tính minh họa sơ đồ. Kiểm tra QCVN vẫn nằm ở evaluateQCVN().
 ========================================================================== */
const CAD_KIND_LABEL = {
  rc: "Hố bê tông cốt thép",
  brick: "Hố bê tông tường gạch",
  bent: "Khung thép chấn",
  alu: "Khung nhôm định hình",
  section: "Khung thép hình"
};

function getCadKind(st = state) {
  const f = SHAFT_STRUCTURE_MAP.find(x => x.label === st.shaftStructure);
  if (f && f.cad) return f.cad;
  return isSteelShaft(st) ? "bent" : "brick";
}

// Pattern nền: bê tông (nét xiên + chấm cốt liệu) và gạch (nét so le)
function cadPatternDefs(kind, p, id) {
  const rc = `<pattern id="rc_${id}" width="6" height="6" patternUnits="userSpaceOnUse" patternTransform="rotate(45)">
    <rect width="6" height="6" fill="${p.bg}"/>
    <line x1="0" y1="0" x2="0" y2="6" stroke="${p.rcHatch}" stroke-width="1.2" opacity="0.85"/>
    <circle cx="3.2" cy="3.2" r="0.55" fill="${p.rcHatch}" opacity="0.8"/>
  </pattern>`;
  const brick = `<pattern id="brick_${id}" width="10" height="6" patternUnits="userSpaceOnUse">
    <rect width="10" height="6" fill="${p.brickFill}"/>
    <path d="M0 0H10M0 3H10M0 0V3M5 3V6" fill="none" stroke="${p.brickLine}" stroke-width="0.6" opacity="0.9"/>
  </pattern>`;
  if (kind === "rc") return rc;
  if (kind === "brick") return rc + brick;
  return rc; // dùng cho sàn bê tông đỉnh/đáy ở mặt đứng nếu cần
}

function cadShaftPlan(o) {
  const { kind, p, id, sx, sy, sW, sD, ex, ey, eW, eD, scale, openCx, openW, bandPx } = o;
  const n = v => Math.round(v * 100) / 100;
  const cl = (v, a, b) => Math.max(a, Math.min(b, v));
  const defs = cadPatternDefs(kind, p, id + "_p");

  // ---------- Hố bê tông: BTCT toàn bộ / BT tường gạch (có ô mở cửa tầng) ----------
  if (kind === "rc" || kind === "brick") {
    const t = kind === "rc" ? cl(200 * scale, 9, 12) : cl(200 * scale, 8, 11);
    const X0 = sx - t, Y0 = sy - t, X1 = sx + sW + t, Y1 = sy + sD + t, yIn = sy + sD;
    const oW = Math.min(openW, sW - 12);
    const x0 = cl(openCx - oW / 2, sx + 6, sx + sW - 6 - oW);
    const x1 = x0 + oW;
    const fillId = kind === "rc" ? `rc_${id}_p` : `brick_${id}_p`;

    const ringFill = `M${n(X0)} ${n(Y0)}H${n(X1)}V${n(Y1)}H${n(x1)}V${n(yIn)}H${n(x0)}V${n(Y1)}H${n(X0)}Z M${n(sx)} ${n(sy)}H${n(sx + sW)}V${n(yIn)}H${n(sx)}Z`;
    const outer = `M${n(x0)} ${n(yIn)}V${n(Y1)}H${n(X0)}V${n(Y0)}H${n(X1)}V${n(Y1)}H${n(x1)}V${n(yIn)}`;
    const inner = `M${n(x0)} ${n(yIn)}H${n(sx)}V${n(sy)}H${n(sx + sW)}V${n(yIn)}H${n(x1)}`;

    let svg = `
      <path d="${ringFill}" fill="url(#${fillId})" fill-rule="evenodd" stroke="none"/>
      <path d="${outer}" fill="none" stroke="${p.wallStroke}" stroke-width="1.3"/>
      <path d="${inner}" fill="none" stroke="${p.innerStroke}" stroke-width="1.6"/>
      <!-- Bệ ngưỡng cửa tầng (sill) -->
      <line x1="${n(x0)}" y1="${n(Y1)}" x2="${n(x1)}" y2="${n(Y1)}" stroke="${p.wallStroke}" stroke-width="0.7" stroke-dasharray="3,2"/>`;

    if (kind === "brick") {
      const cols = [[X0, Y0], [X1 - t, Y0], [X0, Y1 - t], [X1 - t, Y1 - t]];
      svg += cols.map(([cx, cy]) =>
        `<rect x="${n(cx)}" y="${n(cy)}" width="${n(t)}" height="${n(t)}" fill="url(#rc_${id}_p)" stroke="${p.wallStroke}" stroke-width="1.1"/>`
      ).join("");
    }
    return { defs, svg };
  }

  // ---------- Các kiểu khung thép / nhôm: vẽ quanh lọt lòng (ex, ey, eW, eD) ----------
  const raw = `<rect x="${n(sx)}" y="${n(sy)}" width="${n(sW)}" height="${n(sD)}" fill="none" stroke="${p.steelOuter}" stroke-width="0.8" stroke-dasharray="4,3"/>`;
  let svg = raw;

  if (kind === "bent") {
    const b = cl(bandPx, 4, 6), cs = b + 6;
    const Ox = ex - b, Oy = ey - b, OW = eW + 2 * b, OD = eD + 2 * b;
    const plate = (x, y, w, h) =>
      `<rect x="${n(x)}" y="${n(y)}" width="${n(Math.max(1, w))}" height="${n(Math.max(1, h))}" fill="${p.plateFill}" stroke="${p.innerStroke}" stroke-width="0.9"/>`;
    svg += plate(Ox + cs + 1, Oy, OW - 2 * cs - 2, b)
      + plate(Ox + cs + 1, Oy + OD - b, OW - 2 * cs - 2, b)
      + plate(Ox, Oy + cs + 1, b, OD - 2 * cs - 2)
      + plate(Ox + OW - b, Oy + cs + 1, b, OD - 2 * cs - 2);
    const corner = (tx, ty, mx, my) => `
      <g transform="translate(${n(tx)} ${n(ty)}) scale(${mx} ${my})">
        <path d="M0 0H${n(cs)}V${n(b)}H${n(b)}V${n(cs)}H0Z" fill="${p.plateFill}" stroke="${p.steelAccent}" stroke-width="1.1"/>
        <circle cx="${n(cs - 2.6)}" cy="${n(b / 2)}" r="0.9" fill="none" stroke="${p.innerStroke}" stroke-width="0.6"/>
        <circle cx="${n(b / 2)}" cy="${n(cs - 2.6)}" r="0.9" fill="none" stroke="${p.innerStroke}" stroke-width="0.6"/>
      </g>`;
    svg += corner(Ox, Oy, 1, 1) + corner(Ox + OW, Oy, -1, 1)
      + corner(Ox, Oy + OD, 1, -1) + corner(Ox + OW, Oy + OD, -1, -1);
    return { defs, svg };
  }

  if (kind === "alu") {
    const b = cl(bandPx, 3.5, 5), cs = b + 5;
    const Ox = ex - b, Oy = ey - b, OW = eW + 2 * b, OD = eD + 2 * b;
    svg += `
      <rect x="${n(Ox)}" y="${n(Oy)}" width="${n(OW)}" height="${n(OD)}" fill="none" stroke="${p.innerStroke}" stroke-width="0.9"/>
      <rect x="${n(ex - b / 2)}" y="${n(ey - b / 2)}" width="${n(eW + b)}" height="${n(eD + b)}" fill="none" stroke="${p.steelOuter}" stroke-width="0.5"/>
      <rect x="${n(ex)}" y="${n(ey)}" width="${n(eW)}" height="${n(eD)}" fill="none" stroke="${p.innerStroke}" stroke-width="0.9"/>`;
    const prof = (x, y) => `
      <rect x="${n(x)}" y="${n(y)}" width="${n(cs)}" height="${n(cs)}" fill="${p.steelCol}" fill-opacity="0.22" stroke="${p.innerStroke}" stroke-width="0.9"/>
      <rect x="${n(x + 1.3)}" y="${n(y + 1.3)}" width="${n(cs - 2.6)}" height="${n(cs - 2.6)}" fill="none" stroke="${p.steelOuter}" stroke-width="0.5"/>`;
    svg += prof(Ox, Oy) + prof(Ox + OW - cs, Oy) + prof(Ox, Oy + OD - cs) + prof(Ox + OW - cs, Oy + OD - cs);
    const tick = (tx, ty, mx, my) =>
      `<path d="M7 0H16M0 7V16" transform="translate(${n(tx)} ${n(ty)}) scale(${mx} ${my})" fill="none" stroke="${p.steelAccent}" stroke-width="1.2"/>`;
    svg += tick(ex, ey, 1, 1) + tick(ex + eW, ey, -1, 1) + tick(ex, ey + eD, 1, -1) + tick(ex + eW, ey + eD, -1, -1);
    return { defs, svg };
  }

  // section: thép hình - 4 cột chữ H ở góc + dải dầm bao quanh
  const tc = 10;
  const Ox = ex - tc, Oy = ey - tc, OW = eW + 2 * tc, OD = eD + 2 * tc;
  svg += `
    <path d="M${n(Ox)} ${n(Oy)}h${n(OW)}v${n(OD)}h${n(-OW)}Z M${n(ex)} ${n(ey)}h${n(eW)}v${n(eD)}h${n(-eW)}Z" fill="${p.plateFill}" fill-rule="evenodd" stroke="${p.steelOuter}" stroke-width="0.9"/>
    <rect x="${n(ex)}" y="${n(ey)}" width="${n(eW)}" height="${n(eD)}" fill="none" stroke="${p.innerStroke}" stroke-width="1"/>`;
  const colH = (x, y) => `
    <rect x="${n(x)}" y="${n(y)}" width="${tc}" height="${tc}" fill="${p.plateFill}" stroke="${p.innerStroke}" stroke-width="1.2"/>
    <rect x="${n(x + 1.2)}" y="${n(y + 1.2)}" width="${tc - 2.4}" height="1.8" fill="${p.innerStroke}"/>
    <rect x="${n(x + 1.2)}" y="${n(y + tc - 3)}" width="${tc - 2.4}" height="1.8" fill="${p.innerStroke}"/>
    <line x1="${n(x + tc / 2)}" y1="${n(y + 1.2)}" x2="${n(x + tc / 2)}" y2="${n(y + tc - 1.2)}" stroke="${p.innerStroke}" stroke-width="1.4"/>`;
  svg += colH(Ox, Oy) + colH(Ox + OW - tc, Oy) + colH(Ox, Oy + OD - tc) + colH(Ox + OW - tc, Oy + OD - tc);
  return { defs, svg };
}

function cadShaftElev(o) {
  const { kind, p, id, X, W, yTop, yBot, floorYs, isMRL = true } = o;
  const n = v => Math.round(v * 100) / 100;
  const defs = cadPatternDefs(kind, p, id + "_e");
  const rcF = `url(#rc_${id}_e)`, brF = `url(#brick_${id}_e)`;
  const H = yBot - yTop;
  const rect = (x, y, w, h, fill, stroke, sw) =>
    `<rect x="${n(x)}" y="${n(y)}" width="${n(w)}" height="${n(h)}" fill="${fill}" stroke="${stroke}" stroke-width="${sw}"/>`;

  const clear = `<rect x="${n(X)}" y="${n(yTop)}" width="${n(W)}" height="${n(H)}" fill="${p.bg}"/>`;
  const inLines = `<path d="M${n(X)} ${n(yTop)}V${n(yBot)}H${n(X + W)}V${n(yTop)}" fill="none" stroke="${p.innerStroke}" stroke-width="1.35"/>`;
  let body = "";

  // Sàn đỉnh giếng thang (MRL: sàn kín; MR: sàn phòng máy chừa lỗ cáp ở giữa)
  const drawTopSlab = (tw, fill, stroke) => {
    const sh = 6;
    if (isMRL) {
      return rect(X - tw, yTop - sh, W + 2 * tw, sh, fill, stroke, 1);
    }
    const holeW = 24;
    const leftW = (W - holeW) / 2 + tw;
    return rect(X - tw, yTop - sh, leftW, sh, fill, stroke, 1)
      + rect(X + W / 2 + holeW / 2, yTop - sh, leftW, sh, fill, stroke, 1);
  };

  if (kind === "rc") {
    const tw = 8.5;
    body += rect(X - tw, yTop, tw, H + tw, rcF, p.wallStroke, 1)
      + rect(X + W, yTop, tw, H + tw, rcF, p.wallStroke, 1)
      + rect(X, yBot, W, tw, rcF, p.wallStroke, 1)
      + drawTopSlab(tw, rcF, p.wallStroke);
    floorYs.forEach(fy => {
      body += rect(X - tw - 8, fy - 2, 8, 4, rcF, p.wallStroke, 0.8)
        + rect(X + W + tw, fy - 2, 8, 4, rcF, p.wallStroke, 0.8);
    });
  } else if (kind === "brick") {
    const tw = 8;
    body += rect(X - tw, yTop, tw, H, brF, p.wallStroke, 1)
      + rect(X + W, yTop, tw, H, brF, p.wallStroke, 1)
      + rect(X - tw, yBot, W + 2 * tw, 6, rcF, p.wallStroke, 1)
      + drawTopSlab(tw, rcF, p.wallStroke);
    floorYs.forEach(fy => {
      body += rect(X - tw - 8, fy - 2, tw + 8, 4, rcF, p.wallStroke, 0.8)
        + rect(X + W, fy - 2, tw + 8, 4, rcF, p.wallStroke, 0.8);
    });
  } else if (kind === "bent") {
    const tw = 4;
    body += rect(X - tw, yTop, tw, H, p.plateFill, p.innerStroke, 0.9)
      + rect(X + W, yTop, tw, H, p.plateFill, p.innerStroke, 0.9)
      + rect(X - tw, yBot, W + 2 * tw, 5, rcF, p.wallStroke, 0.9)
      + drawTopSlab(tw, p.plateFill, p.innerStroke);
    floorYs.forEach(fy => {
      body += rect(X - tw - 6, fy - 2, 6, 4, p.plateFill, p.steelAccent, 1)
        + rect(X + W + tw, fy - 2, 6, 4, p.plateFill, p.steelAccent, 1)
        + `<circle cx="${n(X - tw - 3)}" cy="${n(fy)}" r="0.8" fill="none" stroke="${p.innerStroke}" stroke-width="0.6"/>`
        + `<circle cx="${n(X + W + tw + 3)}" cy="${n(fy)}" r="0.8" fill="none" stroke="${p.innerStroke}" stroke-width="0.6"/>`;
    });
  } else if (kind === "alu") {
    const tw = 4.5;
    body += rect(X - tw, yTop, tw, H, p.plateFill, p.innerStroke, 0.8)
      + rect(X + W, yTop, tw, H, p.plateFill, p.innerStroke, 0.8)
      + rect(X - tw, yBot, W + 2 * tw, 5, rcF, p.wallStroke, 0.9)
      + drawTopSlab(tw, p.plateFill, p.innerStroke);
    let ribs = "";
    for (let y = yTop + 3; y < yBot; y += 6) {
      ribs += `M${n(X - tw + 0.8)} ${n(y)}H${n(X - 0.8)}M${n(X + W + 0.8)} ${n(y)}H${n(X + W + tw - 0.8)}`;
    }
    body += `<path d="${ribs}" fill="none" stroke="${p.steelOuter}" stroke-width="0.4"/>`;
    floorYs.forEach(fy => {
      body += `<path d="M${n(X - tw - 5)} ${n(fy)}H${n(X - tw)}M${n(X + W + tw)} ${n(fy)}H${n(X + W + tw + 5)}" stroke="${p.steelAccent}" stroke-width="1.3"/>`;
    });
  } else {
    const tw = 7;
    body += rect(X - tw, yTop, tw, H, p.plateFill, p.innerStroke, 1.1)
      + rect(X + W, yTop, tw, H, p.plateFill, p.innerStroke, 1.1)
      + rect(X - tw, yBot, W + 2 * tw, 5.5, rcF, p.wallStroke, 1)
      + drawTopSlab(tw, p.plateFill, p.innerStroke)
      + `<path d="M${n(X - tw + 1.6)} ${n(yTop)}V${n(yBot)}M${n(X - 1.6)} ${n(yTop)}V${n(yBot)}M${n(X + W + 1.6)} ${n(yTop)}V${n(yBot)}M${n(X + W + tw - 1.6)} ${n(yTop)}V${n(yBot)}" fill="none" stroke="${p.steelOuter}" stroke-width="0.5"/>`;
    floorYs.forEach(fy => {
      body += rect(X - tw - 9, fy - 3, 9, 6, p.plateFill, p.innerStroke, 1)
        + rect(X + W + tw, fy - 3, 9, 6, p.plateFill, p.innerStroke, 1)
        + `<path d="M${n(X - tw - 9)} ${n(fy)}H${n(X - tw)}M${n(X + W + tw)} ${n(fy)}H${n(X + W + tw + 9)}" stroke="${p.steelOuter}" stroke-width="0.5"/>`;
    });
  }
  return { defs, svg: clear + body + inLines };
}