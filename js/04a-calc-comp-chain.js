    /* ==========================================================================
       3B. TÍNH TOÁN XÍCH BÙ TẢI / CÁP BÙ TẢI TỰ ĐỘNG (ĐỘC LẬP VỚI CÁP TƯ VẤN)
       --------------------------------------------------------------------------
       Lưu ý kiến trúc:
       - Mét cáp hiển thị tư vấn ở Mục 25 (state.ropeLength) tính tròn 50m trong
         js/04-rules-calc.js và KHÔNG tham gia vào phép tính xích bù tải.
       - Mét cáp chuẩn & khối lượng cáp chuẩn ở file này chỉ tính ngầm trong bộ
         nhớ để xét ngưỡng nội bộ & mức bù xích, KHÔNG lưu state, KHÔNG hiển thị
         ra giao diện hay bản in A4.
       ========================================================================== */

    const COMP_ROPE_KG_PER_M = {
      8: 0.22,
      10: 0.343,
      12: 0.494,
      16: 0.879
    };

    const COMP_CHAIN_LIST = [
      { dia: 8,  kgPerM: 1.50 },
      { dia: 9,  kgPerM: 2.03 },
      { dia: 10, kgPerM: 2.39 },
      { dia: 11, kgPerM: 2.95 },
      { dia: 12, kgPerM: 3.33 },
      { dia: 13, kgPerM: 4.30 },
      { dia: 14, kgPerM: 4.90 },
      { dia: 16, kgPerM: 6.15 }
    ];

    const COMP_CHAIN_DEFAULTS = {
      compChainType: "FWBS",
      compChainDia: "",
      compChainStrands: "",
      travelCableQty: 1,
      travelCableKgPerM: 0,
      ropeExtraLen: 12,
      ropeEndTieLen: 14.4,
      chainExtraLen: 3,
      compRatioMin: 0.8,
      compRatioMax: 1.05
    };

    function compToNumber(val, fallback) {
      if (val === undefined || val === null || val === "") return fallback;
      const n = Number(String(val).trim().replace(",", "."));
      return Number.isFinite(n) ? n : fallback;
    }

    function compRoundLen(val) {
      return Math.round((Number(val) || 0) * 100) / 100;
    }

    function parseCompTractionRatio(val) {
      if (typeof val === "number" && Number.isFinite(val) && val > 0) return val;
      const s = String(val || "2:1").trim();
      const m = s.match(/(\d+(?:\.\d+)?)\s*:\s*(\d+(?:\.\d+)?)/);
      if (m) {
        const a = Number(m[1]);
        const b = Number(m[2]);
        if (a > 0 && b > 0) return a / b;
      }
      const n = compToNumber(s, 2);
      return n > 0 ? n : 2;
    }

    function getCompChainKgPerM(dia) {
      const d = compToNumber(dia, NaN);
      const found = COMP_CHAIN_LIST.find(item => item.dia === d);
      return found ? found.kgPerM : 0;
    }

    function getCompRopeKgPerM(dia) {
      const d = compToNumber(dia, NaN);
      if (!Number.isFinite(d)) return null;
      const hit = Object.prototype.hasOwnProperty.call(COMP_ROPE_KG_PER_M, d)
        ? COMP_ROPE_KG_PER_M[d]
        : null;
      return hit;
    }

    function getCompTravelHeightM(st) {
      const fCount = Math.max(2, Math.round(compToNumber(st.floors, 2)));
      const expectedSegs = fCount - 1;
      if (Array.isArray(st.floorHeights) && st.floorHeights.length === expectedSegs) {
        const sumMm = st.floorHeights.reduce((acc, v) => acc + Math.max(0, compToNumber(v, 0)), 0);
        if (sumMm > 0) return sumMm / 1000;
      }
      return Math.max(0, compToNumber(st.travelHeight, 0)) / 1000;
    }

    function ensureCompChainDefaults(st) {
      if (!st || typeof st !== "object") return st;
      if (st.compChainType === undefined || st.compChainType === null) st.compChainType = "FWBS";
      if (st.compChainDia === undefined || st.compChainDia === null) st.compChainDia = "";
      if (st.compChainStrands === undefined || st.compChainStrands === null) st.compChainStrands = "";
      if (st.travelCableQty === undefined || st.travelCableQty === null || st.travelCableQty === "") st.travelCableQty = COMP_CHAIN_DEFAULTS.travelCableQty;
      if (st.travelCableKgPerM === undefined || st.travelCableKgPerM === null || st.travelCableKgPerM === "") st.travelCableKgPerM = COMP_CHAIN_DEFAULTS.travelCableKgPerM;
      if (st.ropeExtraLen === undefined || st.ropeExtraLen === null || st.ropeExtraLen === "") st.ropeExtraLen = COMP_CHAIN_DEFAULTS.ropeExtraLen;
      if (st.ropeEndTieLen === undefined || st.ropeEndTieLen === null || st.ropeEndTieLen === "") st.ropeEndTieLen = COMP_CHAIN_DEFAULTS.ropeEndTieLen;
      if (st.chainExtraLen === undefined || st.chainExtraLen === null || st.chainExtraLen === "") st.chainExtraLen = COMP_CHAIN_DEFAULTS.chainExtraLen;
      if (st.compRatioMin === undefined || st.compRatioMin === null || st.compRatioMin === "") st.compRatioMin = COMP_CHAIN_DEFAULTS.compRatioMin;
      if (st.compRatioMax === undefined || st.compRatioMax === null || st.compRatioMax === "") st.compRatioMax = COMP_CHAIN_DEFAULTS.compRatioMax;
      return st;
    }

    function findBestCompChain(qYc, minRatio, maxRatio) {
      if (!(qYc > 0)) return { best: null, bestInRange: null, bestOverall: null };
      const inRange = [];
      const all = [];
      for (let nx = 1; nx <= 3; nx++) {
        for (const item of COMP_CHAIN_LIST) {
          const qChain = nx * item.kgPerM;
          const ratio = qChain / qYc;
          const cand = {
            strands: nx,
            dia: item.dia,
            kgPerM: item.kgPerM,
            qChain,
            ratio,
            pct: Math.round(ratio * 100),
            diffFrom100: Math.abs(ratio - 1.0),
            inRange: ratio >= minRatio - 1e-9 && ratio <= maxRatio + 1e-9
          };
          all.push(cand);
          if (cand.inRange) inRange.push(cand);
        }
      }
      const sortFn = (a, b) => {
        if (Math.abs(a.diffFrom100 - b.diffFrom100) > 1e-9) return a.diffFrom100 - b.diffFrom100;
        if (a.strands !== b.strands) return a.strands - b.strands;
        return a.dia - b.dia;
      };
      inRange.sort(sortFn);
      all.sort(sortFn);
      const bestInRange = inRange[0] || null;
      const bestOverall = all[0] || null;
      return {
        best: bestInRange || bestOverall,
        bestInRange,
        bestOverall
      };
    }

    function buildOutOfRangeAdvice(direction, qYc, curDia, curStrands, minRatio, maxRatio, bestInRange) {
      const pctMin = Math.round(minRatio * 100);
      const pctMax = Math.round(maxRatio * 100);
      const minAvail = COMP_CHAIN_LIST[0];
      const maxAvail = COMP_CHAIN_LIST[COMP_CHAIN_LIST.length - 1];

      if (direction === "under") {
        const maxPossibleRatio = (3 * maxAvail.kgPerM) / qYc;
        const canLargerDiaSameStrand = curStrands > 0 && COMP_CHAIN_LIST.some(x => x.dia > curDia && (curStrands * x.kgPerM) / qYc >= minRatio - 1e-9);
        const canMoreStrands = curStrands > 0 && curStrands < 3;
        const tips = [];
        if (canLargerDiaSameStrand) tips.push("đổi sang xích to hơn");
        if (canMoreStrands) tips.push("tăng số sợi");
        if (!tips.length) {
          if (maxPossibleRatio < minRatio - 1e-9) {
            return `Vượt khả năng của 3 sợi Ø${maxAvail.dia} trong bảng tra — cần tăng số sợi (> 3 sợi), dùng cỡ xích lớn hơn ngoài bảng tra hoặc cân nhắc cáp bù tải.`;
          }
          tips.push("đổi sang xích to hơn hoặc tăng số sợi");
        }
        let msg = `Ngoài khoảng ${pctMin}%–${pctMax}%: cần ${tips.join(" hoặc ")}.`;
        if (bestInRange) {
          msg += ` Gợi ý đạt chuẩn gần 100%: ${bestInRange.strands} sợi Ø${bestInRange.dia} (${bestInRange.pct}%).`;
        }
        return msg;
      }

      // direction === "over"
      const minPossibleRatio = (1 * minAvail.kgPerM) / qYc;
      const canSmallerDiaSameStrand = curStrands > 0 && COMP_CHAIN_LIST.some(x => x.dia < curDia && (curStrands * x.kgPerM) / qYc <= maxRatio + 1e-9);
      const canFewerStrands = curStrands > 1;
      const tips = [];
      if (canSmallerDiaSameStrand) tips.push("đổi sang xích nhỏ hơn");
      if (canFewerStrands) tips.push("giảm số sợi");
      if (!tips.length) {
        if (minPossibleRatio > maxRatio + 1e-9) {
          return `Ngay cả 1 sợi Ø${minAvail.dia} (nhỏ nhất bảng tra) vẫn vượt ${pctMax}% — cần chọn xích nhỏ hơn ngoài bảng tra hoặc kiểm tra lại nhu cầu dùng xích bù.`;
        }
        tips.push("đổi sang xích nhỏ hơn hoặc giảm số sợi");
      }
      let msg = `Ngoài khoảng ${pctMin}%–${pctMax}%: cần ${tips.join(" hoặc ")}.`;
      if (bestInRange) {
        msg += ` Gợi ý đạt chuẩn gần 100%: ${bestInRange.strands} sợi Ø${bestInRange.dia} (${bestInRange.pct}%).`;
      }
      return msg;
    }

    function calcCompChain(st = (typeof state !== "undefined" ? state : {})) {
      const i = parseCompTractionRatio(st.tractionRatio);
      const nC = Math.max(0, compToNumber(st.ropeStrands, 0));
      const dC = compToNumber(st.ropeDiameter, NaN);
      const qCRaw = getCompRopeKgPerM(dC);
      const ropeDiaFound = qCRaw !== null;
      const qC = ropeDiaFound ? qCRaw : 0;

      const nD = Math.max(0, compToNumber(st.travelCableQty, COMP_CHAIN_DEFAULTS.travelCableQty));
      const qD = Math.max(0, compToNumber(st.travelCableKgPerM, COMP_CHAIN_DEFAULTS.travelCableKgPerM));
      const ropeExtraLen = Math.max(0, compToNumber(st.ropeExtraLen, COMP_CHAIN_DEFAULTS.ropeExtraLen));
      const ropeEndTieLen = Math.max(0, compToNumber(st.ropeEndTieLen, COMP_CHAIN_DEFAULTS.ropeEndTieLen));
      const chainExtraLen = Math.max(0, compToNumber(st.chainExtraLen, COMP_CHAIN_DEFAULTS.chainExtraLen));

      const rawMin = compToNumber(st.compRatioMin, COMP_CHAIN_DEFAULTS.compRatioMin);
      const rawMax = compToNumber(st.compRatioMax, COMP_CHAIN_DEFAULTS.compRatioMax);
      const minRatio = Math.max(0.1, Math.min(rawMin, rawMax));
      const maxRatio = Math.max(minRatio, Math.max(rawMin, rawMax));

      const speedRaw = st.speed;
      const hasSpeed = speedRaw !== undefined && speedRaw !== null && String(speedRaw).trim() !== "" && Number.isFinite(compToNumber(speedRaw, NaN));
      const speedVal = hasSpeed ? compToNumber(speedRaw, NaN) : NaN;
      const isCompRopeRequired = hasSpeed && speedVal > 3;
      const needsDeflectionGuide = hasSpeed && speedVal > 1.75 && speedVal <= 3;

      const hanhTrinhM = getCompTravelHeightM(st);
      const ohM = Math.max(0, compToNumber(st.ohHeight, 0)) / 1000;
      const pitM = Math.max(0, compToNumber(st.pitDepth, 0)) / 1000;
      const tongCaoM = hanhTrinhM + ohM + pitM;

      // PHÉP TÍNH NGẦM (KHÔNG XUẤT RA GIAO DIỆN / BẢN IN)
      const _stdRopeLen1 = tongCaoM * i + ropeEndTieLen + ropeExtraLen;
      const _stdRopeMass = _stdRopeLen1 * nC * qC;

      const qYc = ropeDiaFound ? (i * nC * qC - (nD * qD) / 4) : 0;

      const needsChainByWeight = ropeDiaFound && (
        (i === 1 && _stdRopeMass >= 80) ||
        (i === 2 && _stdRopeMass >= 160) ||
        (i === 4 && _stdRopeMass >= 320)
      );
      const needsChainByTravel = hanhTrinhM > 25;
      const shouldUseChain = isCompRopeRequired ? false : (needsChainByTravel || needsChainByWeight);

      const thresholdReasons = [];
      if (needsChainByTravel) thresholdReasons.push(`hành trình ${compRoundLen(hanhTrinhM)} m > 25 m`);
      if (needsChainByWeight) thresholdReasons.push(`vượt ngưỡng khối lượng theo tỷ số truyền ${i}:1`);

      const proposal = (ropeDiaFound && qYc > 0)
        ? findBestCompChain(qYc, minRatio, maxRatio)
        : { best: null, bestInRange: null, bestOverall: null };

      const selDia = compToNumber(st.compChainDia, 0);
      const selStrands = Math.max(0, Math.round(compToNumber(st.compChainStrands, 0)));
      const selKgPerM = getCompChainKgPerM(selDia);
      const hasValidChainPick = selDia > 0 && selStrands > 0 && selKgPerM > 0;

      const singleChainLenM = compRoundLen(hanhTrinhM + chainExtraLen);
      const totalChainLenM = hasValidChainPick ? compRoundLen(singleChainLenM * selStrands) : 0;
      const qChainSel = hasValidChainPick ? selStrands * selKgPerM : 0;
      const ratio = (qYc > 0 && hasValidChainPick) ? (qChainSel / qYc) : 0;
      const pct = ratio > 0 ? Math.round(ratio * 100) : 0;

      let evalStatus = "none"; // "rope" | "off" | "missing_rope_dia" | "invalid_qyc" | "ok" | "under" | "over" | "unset"
      let advicePlain = "";

      if (isCompRopeRequired) {
        evalStatus = "rope";
        advicePlain = `Tốc độ ${speedVal} m/s > 3 m/s: theo tiêu chuẩn bắt buộc dùng cáp bù tải. Khối lượng do nhà cung cấp tính toán.`;
      } else if (st.compChainUse === "Không sử dụng") {
        evalStatus = "off";
        if (shouldUseChain) {
          advicePlain = `Đang vượt ngưỡng nội bộ (${thresholdReasons.join(", ")}) — nên bật sử dụng xích bù tải.`;
        } else {
          advicePlain = `Chưa vượt ngưỡng nội bộ cần xích (hành trình ${compRoundLen(hanhTrinhM)} m ≤ 25 m). Kiểm tra lại traction.`;
        }
      } else if (!ropeDiaFound) {
        evalStatus = "missing_rope_dia";
        advicePlain = `Chưa có đơn trọng kg/m cho cáp tải Ø${Number.isFinite(dC) ? dC : "?"} mm trong bảng tra (hỗ trợ: Ø8, Ø10, Ø12, Ø16) — không thể tự tính mức bù.`;
      } else if (!(qYc > 0)) {
        evalStatus = "invalid_qyc";
        advicePlain = "Thông số lực bù yêu cầu ≤ 0 — kiểm tra lại số sợi cáp tải hoặc khối lượng cáp điện.";
      } else if (!hasValidChainPick) {
        evalStatus = "unset";
        advicePlain = proposal.best
          ? `Chưa chọn cỡ xích / số sợi. Đề xuất gần 100%: ${proposal.best.strands} sợi Ø${proposal.best.dia} (${proposal.best.pct}%).`
          : "Chưa chọn cỡ xích / số sợi.";
      } else if (ratio < minRatio - 1e-9) {
        evalStatus = "under";
        advicePlain = buildOutOfRangeAdvice("under", qYc, selDia, selStrands, minRatio, maxRatio, proposal.bestInRange);
      } else if (ratio > maxRatio + 1e-9) {
        evalStatus = "over";
        advicePlain = buildOutOfRangeAdvice("over", qYc, selDia, selStrands, minRatio, maxRatio, proposal.bestInRange);
      } else {
        evalStatus = "ok";
        advicePlain = `ĐẠT khoảng bù ${Math.round(minRatio * 100)}%–${Math.round(maxRatio * 100)}% (${pct}%).`;
      }

      return {
        tractionI: i,
        ropeDia: dC,
        ropeDiaFound,
        supportedRopeDias: Object.keys(COMP_ROPE_KG_PER_M).map(Number),
        speedVal,
        hasSpeed,
        isCompRopeRequired,
        needsDeflectionGuide,
        travelCableQty: nD,
        travelCableKgPerM: qD,
        missingTravelCableWeight: qD === 0,
        hanhTrinhM: compRoundLen(hanhTrinhM),
        singleChainLenM,
        totalChainLenM,
        qYc,
        qChainSel,
        minRatio,
        maxRatio,
        ratio,
        pct,
        needsChainByWeight,
        needsChainByTravel,
        shouldUseChain,
        thresholdReasons,
        proposal,
        selDia,
        selStrands,
        hasValidChainPick,
        evalStatus,
        advicePlain
      };
    }

    /**
     * Áp dụng tính toán tự động vào state.
     * mode:
     *  - "auto": đổi thông số đầu vào -> tự bật/tắt, tự điền phương án gần 100% nhất & tổng mét.
     *  - "keepChoice": người dùng tự chỉnh Ø hoặc số sợi -> giữ lựa chọn, chỉ tính lại tổng mét.
     *  - "fillIfEmpty": người dùng tự bật "Có" -> điền FWBS + phương án tối ưu nếu còn trống, tính tổng mét.
     */
    function applyCompChainAuto(st = (typeof state !== "undefined" ? state : {}), mode = "auto") {
      ensureCompChainDefaults(st);
      const res = calcCompChain(st);

      // Ưu tiên cao nhất: v > 3 m/s -> bắt buộc Cáp bù tải
      if (res.isCompRopeRequired) {
        st.compChainUse = "Có sử dụng";
        st.compChainType = "Cáp bù tải";
        st.compChainLength = "";
        return calcCompChain(st);
      }

      // Nếu trước đó đang ở chế độ Cáp bù tải mà tốc độ hạ xuống <= 3 m/s thì trả lại nhãn FWBS
      if (!String(st.compChainType || "").trim() || String(st.compChainType).trim() === "Cáp bù tải") {
        st.compChainType = "FWBS";
      }

      if (mode === "auto") {
        if (!res.ropeDiaFound) {
          // Vẫn tự bật nếu hành trình > 25m, tính tổng mét nếu đã có số sợi; không tự xóa lựa chọn cũ
          if (res.needsChainByTravel) {
            st.compChainUse = "Có sử dụng";
            if (!st.compChainType) st.compChainType = "FWBS";
            if (res.hasValidChainPick) st.compChainLength = res.totalChainLenM;
          }
          return calcCompChain(st);
        }

        if (res.shouldUseChain) {
          st.compChainUse = "Có sử dụng";
          st.compChainType = st.compChainType || "FWBS";
          if (res.proposal.best) {
            st.compChainDia = res.proposal.best.dia;
            st.compChainStrands = res.proposal.best.strands;
            const single = compRoundLen(res.hanhTrinhM + Math.max(0, compToNumber(st.chainExtraLen, COMP_CHAIN_DEFAULTS.chainExtraLen)));
            st.compChainLength = compRoundLen(single * st.compChainStrands);
          } else {
            st.compChainLength = "";
          }
        } else {
          st.compChainUse = "Không sử dụng";
          st.compChainLength = "";
        }
        return calcCompChain(st);
      }

      if (mode === "fillIfEmpty") {
        if (st.compChainUse === "Có sử dụng") {
          st.compChainType = st.compChainType || "FWBS";
          const hasPick = compToNumber(st.compChainDia, 0) > 0 && compToNumber(st.compChainStrands, 0) > 0;
          if (!hasPick && res.proposal.best) {
            st.compChainDia = res.proposal.best.dia;
            st.compChainStrands = res.proposal.best.strands;
          }
          const refreshed = calcCompChain(st);
          st.compChainLength = refreshed.hasValidChainPick ? refreshed.totalChainLenM : "";
        } else {
          st.compChainLength = "";
        }
        return calcCompChain(st);
      }

      // mode === "keepChoice"
      if (st.compChainUse === "Có sử dụng") {
        st.compChainType = st.compChainType || "FWBS";
        st.compChainLength = res.hasValidChainPick ? res.totalChainLenM : "";
      } else {
        st.compChainLength = "";
      }
      return calcCompChain(st);
    }

    function formatCompChainCompareText(st) {
      const res = calcCompChain(st);
      if (res.isCompRopeRequired) return "Cáp bù tải — KL do NCC tính toán";
      if (st.compChainUse === "Không sử dụng") return "Không sử dụng";
      const typeTxt = String(st.compChainType || "FWBS").trim() || "FWBS";
      if (res.hasValidChainPick) {
        const lenTxt = st.compChainLength !== "" && st.compChainLength !== undefined ? `${st.compChainLength}m` : `${res.totalChainLenM}m`;
        const pctTxt = res.pct > 0 ? ` · ${res.pct}%` : "";
        return `${typeTxt} ${res.selStrands}×Ø${res.selDia} (${lenTxt}${pctTxt})`;
      }
      return `${typeTxt} (${st.compChainLength || 0}m)`;
    }
