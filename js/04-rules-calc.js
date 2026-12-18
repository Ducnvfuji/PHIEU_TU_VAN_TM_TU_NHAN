    /* ==========================================================================
       3. ROLE RESOLVERS & ENGINEERING CALCULATORS
       ========================================================================== */
    function getSalesRole(name) {
      if (name === "Lê Hải Lưu") return "Trưởng ban Kinh doanh";
      if (name === "Đặng Tần Thúc Bảo") return "Trưởng phòng Kinh doanh";
      const leaders = ["Mai Quý Dương", "Vũ Thanh Quang", "Vũ Hoài Nam", "Vũ Thành Nam", "Sầm Đức Thắng"];
      if (leaders.includes(name)) return "Trưởng nhóm Kinh doanh";
      return "Chuyên viên Kinh doanh";
    }

    function getCheckerRole(name) {
      if (name === "Cao Thế Anh") return "Trưởng phòng Kỹ thuật";
      if (name === "Nguyễn Việt Đức") return "Trưởng nhóm Thiết kế";
      return "Kiểm tra & Xác nhận";
    }

    function isSteelShaft(st = state) {
      const found = SHAFT_STRUCTURE_MAP.find(x => x.label === st.shaftStructure);
      return found ? found.isSteel : false;
    }

    function getEffectiveShaft(st = state) {
      if (isSteelShaft(st)) {
        return {
          w: Number(st.steelInnerW) || 0,
          d: Number(st.steelInnerD) || 0,
          source: "lọt lòng khung thép"
        };
      }
      return {
        w: Number(st.shaftW) || 0,
        d: Number(st.shaftD) || 0,
        source: "hố thang chờ thô"
      };
    }

    function floor50(n) {
      return Math.floor((Number(n) || 0) / 50) * 50;
    }

    function calcRecommendedCabin(st = state) {
      if (st.elevatorRole !== "Thang máy tải khách") return null;
      const eff = getEffectiveShaft(st);
      const wBase = floor50(eff.w);
      const dBase = floor50(eff.d);
      const isMRL = st.machineRoom === "Thang không phòng máy";
      const isSide = st.cwtPosition !== "Phía sau Cabin";
      const load = Number(st.loadKg) || 450;

      let wStd, dStd;
      if (isSide) {
        wStd = wBase - 700;
        dStd = dBase - 350;
      } else {
        wStd = isMRL ? (wBase - 450) : (wBase - 400);
        const dSub = load <= 450 ? 550 : (load <= 1000 ? 600 : 650);
        dStd = dBase - dSub;
      }
      return { wBase, dBase, wStd: Math.max(500, wStd), dStd: Math.max(500, dStd), source: eff.source };
    }

    // Exact area comparison (NO ROUNDING!)
    function analyzeCabinArea(st = state) {
      const w = Number(st.cabinW) || 0;
      const d = Number(st.cabinD) || 0;
      const load = Number(st.loadKg) || 450;
      const exactArea = (w * d) / 1000000;
      const areaStr = exactArea.toFixed(4).replace(/0+$/, "").replace(/\.$/, "");

      const curRowIdx = AREA_LOAD_TABLE.findIndex(r => r.load === load);
      const curRow = curRowIdx >= 0 ? AREA_LOAD_TABLE[curRowIdx] : null;
      const prevRow = curRowIdx > 0 ? AREA_LOAD_TABLE[curRowIdx - 1] : null;

      // Find equivalent load tier whose max area >= exactArea
      const eqRow = AREA_LOAD_TABLE.find(r => exactArea <= r.area) || AREA_LOAD_TABLE[AREA_LOAD_TABLE.length - 1];

      if (!curRow) {
        return { status: "ok", msg: `Diện tích Cabin thực tế: <b>S = ${areaStr} m²</b> (tương đương tải ${eqRow.load} kg).` };
      }

      if (exactArea > curRow.area) {
        return {
          status: "warn",
          msg: `⚠️ <b>Vượt diện tích tải trọng ${load} kg</b>: S thực tế = <b>${areaStr} m²</b> > chuẩn tối đa ${curRow.area} m² → tương đương tải trọng <b>${eqRow.load} kg</b>.`
        };
      }
      if (prevRow && exactArea <= prevRow.area) {
        return {
          status: "warn",
          msg: `ℹ️ <b>Cabin nhỏ hơn khung tải ${load} kg</b>: S thực tế = <b>${areaStr} m²</b> (≤ chuẩn ${prevRow.area} m²) → tương đương tải trọng <b>${eqRow.load} kg</b>.`
        };
      }
      return {
        status: "ok",
        msg: `✓ Diện tích Cabin thực tế: <b>S = ${areaStr} m²</b> — đạt đúng khung tải trọng <b>${load} kg</b> (≤ ${curRow.area} m²).`
      };
    }

    // Updated QCVN 02:2019 & TCVN 6396-20:2017 from PDF _2
    function evaluateQCVN(st = state) {
      const isMRL = st.machineRoom === "Thang không phòng máy";
      const isSide = st.cwtPosition !== "Phía sau Cabin";
      const isPulleyBottom = st.pulleyPos === "Phía dưới Cabin";
      const load = Number(st.loadKg) || 450;
      const isSmallLoad = load <= 450;
      const isCrossBeam = st.beamLayout === "Vắt ngang";
      const eff = getEffectiveShaft(st);

      const oh = Number(st.ohHeight) || 0;
      const pit = Number(st.pitDepth) || 0;
      const beam = Number(st.beamHeight) || 0;
      const room = Number(st.roomHeight) || 0;

      const issues = [];
      const notes = [];
      let reqOH = 3900, reqPIT = 1400, reqBeam = 0, reqMotorSpace = 0, reqRoom = 2000;
      let ohOk = true, pitOk = true, beamOk = true, motorSpaceOk = true, roomOk = true, pulleyOk = true;

      if (load > 1000) {
        notes.push("Tải trọng > 1.000 kg: Áp dụng kiểm tra kỹ thuật riêng (bảng chuẩn QCVN tham chiếu dải ≤ 1.000 kg).");
      }

      if (!isMRL) {
        reqOH = isSmallLoad ? 3900 : 4000;
        reqPIT = 1400;
        reqRoom = 2000;
        if (isPulleyBottom) {
          pulleyOk = false;
          issues.push("Thang có phòng máy (MR) theo quy chuẩn chỉ sử dụng Puly trên nóc cabin.");
        }
        if (room < reqRoom) {
          roomOk = false;
          issues.push(`Cao độ phòng máy (${room}mm) < tối thiểu 2.000mm.`);
        }
        if (oh < reqOH) {
          ohOk = false;
          issues.push(`OH (${oh}mm) < tối thiểu ${reqOH}mm (MR, tải ${isSmallLoad ? "≤450kg" : "550–1000kg"}).`);
        }
        if (pit < reqPIT) {
          pitOk = false;
          issues.push(`PIT (${pit}mm) < tối thiểu ${reqPIT}mm — cần lắp chốt chặn di động dưới hố PIT (Mục 2.1.4.11 - QCVN 02:2019).`);
        }
        notes.push(`MR (${isSide ? "Đối trọng bên" : "Đối trọng sau"}, Puly nóc cabin): OH ≥ ${reqOH}mm | Phòng máy ≥ 2.000mm | PIT ≥ ${reqPIT}mm | Lánh nạn PIT Loại 3 (700×1000×500mm).`);
      } else {
        reqMotorSpace = isSmallLoad ? 900 : 1200;
        if (!isSide && isPulleyBottom) {
          if (isSmallLoad) {
            reqBeam = isCrossBeam ? 3850 : 3100;
            reqOH = isCrossBeam ? 4800 : 4100;
            const isCompactOr350 = (eff.w > 0 && eff.d > 0 && eff.w <= 1500 && eff.d <= 1500) || load <= 350;
            reqPIT = isCompactOr350 ? 1600 : 1400;
            notes.push("PIT chuẩn MRL đối trọng sau (puly đáy cabin, ≤450kg): ≥ 1.400mm; riêng thang hố ≤ 1.500×1.500mm hoặc tải ≤ 350kg thì PIT ≥ 1.600mm (Lánh nạn Loại 2: 500×700×1000mm).");
          } else {
            reqBeam = isCrossBeam ? 3900 : 3100;
            reqOH = isCrossBeam ? 5100 : 4300;
            reqPIT = 1400;
            notes.push("PIT chuẩn MRL đối trọng sau (puly đáy cabin, 550–1000kg): ≥ 1.400mm (lệch puly) hoặc ≥ 1.700mm (dưới puly); Lánh nạn Loại 3.");
          }
        } else if (!isSide && !isPulleyBottom) {
          if (isSmallLoad) {
            reqBeam = isCrossBeam ? 3900 : 3100;
            reqOH = isCrossBeam ? 4800 : 4100;
            reqPIT = 1400;
          } else {
            reqBeam = isCrossBeam ? 3900 : 3200;
            reqOH = isCrossBeam ? 5100 : 4500;
            reqPIT = 1500;
          }
        } else {
          if (isSmallLoad) {
            reqBeam = isCrossBeam ? 3800 : 3200;
            reqOH = isCrossBeam ? 4800 : 4200;
            reqPIT = 1400;
          } else {
            reqBeam = isCrossBeam ? 3900 : 3300;
            reqOH = isCrossBeam ? 5100 : 4500;
            reqPIT = 1400;
          }
        }

        if (beam < reqBeam) {
          beamOk = false;
          issues.push(`Cao độ đáy dầm máy (${beam}mm) < tối thiểu ${reqBeam}mm (${st.beamLayout}).`);
        }
        if (oh < reqOH) {
          ohOk = false;
          issues.push(`OH (${oh}mm) < tối thiểu ${reqOH}mm (${st.beamLayout}).`);
        }
        if ((oh - beam) < reqMotorSpace) {
          motorSpaceOk = false;
          issues.push(`Không gian động cơ (OH − Dầm = ${oh - beam}mm) < yêu cầu ${reqMotorSpace}mm.`);
        }
        if (pit < reqPIT) {
          pitOk = false;
          issues.push(`PIT (${pit}mm) < tối thiểu ${reqPIT}mm — cần lắp cơ cấu chốt chặn di động dưới hố PIT (Mục 2.1.4.11 - QCVN 02:2019).`);
        }
        notes.unshift(`MRL (${isSide ? "Đối trọng bên" : "Đối trọng sau"}, ${isPulleyBottom ? "Puly đáy" : "Puly nóc"}, Dầm ${st.beamLayout}): Đáy dầm ≥ ${reqBeam}mm | OH ≥ ${reqOH}mm | Không gian ĐC ≥ ${reqMotorSpace}mm | PIT ≥ ${reqPIT}mm.`);
      }
      return {
        ok: issues.length === 0,
        issues,
        notes,
        ohOk,
        pitOk,
        beamOk,
        motorSpaceOk,
        roomOk,
        pulleyOk,
        reqOH,
        reqPIT,
        reqBeam,
        reqMotorSpace,
        reqRoom
      };
    }

    function autoGenerateElevatorCode(st = state) {
      const pax = Math.max(1, Math.round((Number(st.loadKg) || 450) / 75));
      const spdMpm = Math.round((Number(st.speed) || 1) * 60);
      const door = st.doorCabinType || "CO";
      const rolePrefix = st.elevatorRole === "Thang Homelift" ? "HL" :
                         st.elevatorRole.includes("tải hàng") ? "F" :
                         st.elevatorRole.includes("băng ca") ? "B" : "P";
      st.elevatorCode = `AP-${rolePrefix}${pax}-${door}-${spdMpm}-${st.floors}/${st.stops}/${st.doors}`;
      const el = document.querySelector('[data-bind="elevatorCode"]');
      if (el) el.value = st.elevatorCode;
    }

    function syncFloorCountAndTravel(resetUniform = false) {
      const fCount = Math.max(2, Math.min(40, Number(state.floors) || 2));
      const segments = fCount - 1;
      const avg = Number(state.avgFloorHeight) || 3400;

      if (!Array.isArray(state.floorHeights)) state.floorHeights = [];
      if (resetUniform) {
        state.floorHeights = Array.from({ length: segments }, () => avg);
      } else {
        while (state.floorHeights.length < segments) state.floorHeights.push(avg);
        if (state.floorHeights.length > segments) state.floorHeights = state.floorHeights.slice(0, segments);
      }

      const totalTravel = state.floorHeights.reduce((a, b) => a + (Number(b) || 0), 0);
      state.travelHeight = totalTravel;
      if (!resetUniform && segments > 0) {
        state.avgFloorHeight = Math.round(totalTravel / segments);
      }

      // Sync labels if default numeric sequence
      const curLabels = String(state.floorLabels || "").split(",").map(s => s.trim()).filter(Boolean);
      if (curLabels.length !== fCount) {
        state.floorLabels = Array.from({ length: fCount }, (_, i) => String(i + 1)).join(",");
      }

      recalcRopeLength(false);
    }

    // Group ONLY consecutive equal floor heights: e.g. 1F=2F=3600; 3F=3200; 4F=3600; 5F(OH)=4600 (mm)
    function formatGroupedFloorHeights(st = state) {
      const fCount = Math.max(2, Number(st.floors) || 2);
      const labelsRaw = String(st.floorLabels || "").split(",").map(s => s.trim()).filter(Boolean);
      const getLabel = (idx) => {
        const raw = labelsRaw[idx] || String(idx + 1);
        return /F$/i.test(raw) ? raw : `${raw}F`;
      };

      const arr = Array.isArray(st.floorHeights) ? st.floorHeights : [];
      const parts = [];
      let i = 0;
      while (i < arr.length) {
        const val = Number(arr[i]) || 0;
        const grp = [getLabel(i)];
        let j = i + 1;
        while (j < arr.length && (Number(arr[j]) || 0) === val) {
          grp.push(getLabel(j));
          j++;
        }
        parts.push(`${grp.join("=")}=${val}`);
        i = j;
      }
      const topLabel = getLabel(fCount - 1);
      parts.push(`${topLabel}(OH)=${Number(st.ohHeight) || 0}`);
      return parts.join("; ") + " (mm)";
    }

    function recalcRopeLength(notify = false) {
      const ohM = (Number(state.ohHeight) || 0) / 1000;
      const pitM = (Number(state.pitDepth) || 0) / 1000;
      const travelM = (Number(state.travelHeight) || 0) / 1000;
      const strands = Number(state.ropeStrands) || 4;
      const ratioMult = state.tractionRatio === "2:1" ? 2 : (state.tractionRatio === "4:1" ? 4 : 1);
      const rawLen = ((ohM + pitM + travelM) * ratioMult + 9) * strands;
      const rounded = Math.ceil(rawLen / 50) * 50;
      state.ropeLength = rounded;
      const el = document.querySelector('[data-bind="ropeLength"]');
      if (el) el.value = rounded;
      if (notify) showToast(`Đã tính tổng chiều dài cáp tải: ${rounded} m (làm tròn lên bội 50m).`);
    }

    function applyCabinFormula() {
      const rec = calcRecommendedCabin();
      if (!rec) {
        showToast("Công thức tự động hiện áp dụng cho Thang máy tải khách.");
        return;
      }
      state.cabinW = rec.wStd;
      state.cabinD = rec.dStd;
      syncStateToInputs();
      updateAllDynamicUI();
      saveAllOptions();
      showToast(`Đã áp dụng kích thước Cabin chuẩn: W=${rec.wStd} × D=${rec.dStd} mm.`);
    }

 function getMatchingMotors(brand, loadKg, speed) {
      const targetLoad = Number(loadKg);
      const targetSpeed = Number(speed);
      return MOTOR_CATALOG.filter(m =>
        m.brand === brand &&
        m.load === targetLoad &&
        Math.abs(m.speed - targetSpeed) < 0.01
      );
    }

    function getBrandMaxLoad(brand) {
      const list = MOTOR_CATALOG.filter(m => m.brand === brand);
      return list.length ? Math.max(...list.map(m => m.load)) : 0;
    }

    function applyMotorRecord(motor) {
      if (!motor) return;
      state.motorModel = motor.model;
      state.motorPower = motor.power;
      state.inverterPower = motor.inverter;
      state.ropeStrands = motor.strands;
      state.ropeDiameter = motor.dia;
      recalcRopeLength(false);
    }

    function updateMotorModelDatalist() {
      const dl = document.getElementById("motorModelList");
      const hint = document.getElementById("motorCatalogHint");
      const brand = state.motorBrand || "NIDEC";

      if (brand === "Loại khác") {
        if (dl) dl.innerHTML = "";
        if (hint) {
          hint.style.color = "var(--accent, #0284C7)";
          hint.textContent = "Chế độ nhập thủ công — nhập hãng, mã hiệu, công suất, tủ điện/biến tần, số sợi & Ø cáp; tổng mét cáp vẫn tự tính theo công thức.";
        }
        return;
      }

      const load = Number(state.loadKg) || 450;
      const speed = Number(state.speed) || 1.0;
      const matches = getMatchingMotors(brand, load, speed);

      if (dl) {
        dl.innerHTML = matches.map(m =>
          `<option value="${m.model}">${m.power} kW · Biến tần ${m.inverter} kW · Cáp ${m.strands}×Ø${m.dia}</option>`
        ).join("");
      }

      if (hint) {
        if (matches.length > 1) {
          hint.style.color = "var(--accent, #0284C7)";
          hint.textContent = `Có ${matches.length} mã phù hợp (${matches.map(m => m.model).join(" / ")}) — bấm vào ô Mã hiệu để đổi.`;
        } else if (matches.length === 1) {
          hint.style.color = "var(--muted, #64748B)";
          hint.textContent = `Khớp chuẩn catalog: ${matches[0].model} (${matches[0].power} kW · Biến tần ${matches[0].inverter} kW · Cáp ${matches[0].strands}×Ø${matches[0].dia}).`;
        } else {
          const maxLoad = getBrandMaxLoad(brand);
          hint.style.color = "#DC2626";
          if (load > maxLoad) {
            hint.textContent = `⚠ Vượt quá tải trọng hãng ${brand} (tối đa ${maxLoad} kg). Vui lòng đổi hãng hoặc chọn "Loại khác".`;
          } else {
            const availSpeeds = [...new Set(MOTOR_CATALOG.filter(m => m.brand === brand && m.load === load).map(m => m.speed))].sort((a, b) => a - b);
            hint.textContent = availSpeeds.length
              ? `⚠ Hãng ${brand} (${load} kg) chỉ có tốc độ: ${availSpeeds.join(", ")} m/s.`
              : `⚠ Hãng ${brand} chưa có mã chuẩn cho ${load} kg – ${speed} m/s. Vui lòng đổi hãng hoặc chọn "Loại khác".`;
          }
        }
      }
    }

    function onMotorModelSelected() {
      const brand = state.motorBrand || "NIDEC";
      if (brand === "Loại khác") return;
      const load = Number(state.loadKg) || 450;
      const speed = Number(state.speed) || 1.0;
      const val = String(state.motorModel || "").trim();
      if (!val) return;
      const matches = getMatchingMotors(brand, load, speed);
      const found = matches.find(m => m.model === val) ||
                    MOTOR_CATALOG.find(m => m.brand === brand && m.model === val);
      if (found) {
        applyMotorRecord(found);
        syncStateToInputs();
      }
    }

    function getRailSuggestion(loadKg, speedVal) {
      const load = Number(loadKg) || 450;
      const speed = Number(speedVal) || 1.0;
      if (speed > 2.5) return { manualRequired: true };
      const tierList = speed <= 1.0 ? RAIL_CATALOG.low : RAIL_CATALOG.high;
      const matched = tierList.find(r => load <= r.maxLoad) || tierList[tierList.length - 1];
      return { manualRequired: false, cabin: matched.cabin, cwt: matched.cwt };
    }

    function updateRailSpeedHint() {
      const railCwtInp = document.querySelector('[data-bind="railCwtType"]');
      if (!railCwtInp) return;
      const fieldWrap = railCwtInp.closest(".field");
      let railHint = document.getElementById("railSpeedHint");
      if (!railHint && fieldWrap) {
        railHint = document.createElement("div");
        railHint.id = "railSpeedHint";
        fieldWrap.appendChild(railHint);
      }
      if (!railHint) return;
      const spd = Number(state.speed) || 0;
      if (spd > 2.5) {
        railHint.style.display = "block";
        railHint.className = "hint-box warn";
        railHint.style.marginTop = "6px";
        railHint.innerHTML = `⚠️ <b>Tốc độ &gt; 2,5 m/s (${spd} m/s):</b> Dữ liệu update sau, yêu cầu nhập tay Rail cabin &amp; Rail đối trọng.`;
      } else {
        const recRail = getRailSuggestion(state.loadKg, spd);
        railHint.style.display = "block";
        railHint.className = "hint-box ok";
        railHint.style.marginTop = "6px";
        railHint.innerHTML = `✓ Chuẩn Rail (${state.loadKg} kg · ${spd} m/s): Cabin <b>${recRail.cabin}</b> / Đối trọng <b>${recRail.cwt}</b>.`;
      }
    }

    function applyCatalogSuggestion(notify = false) {
      const load = Number(state.loadKg) || 450;
      const speed = Number(state.speed) || 1.0;
      const brand = state.motorBrand || "NIDEC";
      const isOther = brand === "Loại khác";

      if (!isOther) {
        const exact = getMatchingMotors(brand, load, speed);
        let motor = exact[0] || null;
        if (!motor) {
          const candidates = MOTOR_CATALOG.filter(m => m.brand === brand);
          motor = candidates.find(m => (typeof m.load === "number" ? m.load >= load : load <= m.maxLoad)) || null;
        }
        if (motor) {
          state.motorModel = motor.model;
          state.motorPower = motor.power;
          state.inverterPower = motor.inverter;
          state.ropeStrands = motor.strands;
          state.ropeDiameter = motor.dia;
        }
      }

      const rail = getRailSuggestion(load, speed);
      if (!rail.manualRequired) {
        state.railCabinType = rail.cabin;
        state.railCwtType = rail.cwt;
      }

      recalcRopeLength(false);
      syncStateToInputs();
      updateAllDynamicUI();
      saveAllOptions();

      if (notify) {
        if (isOther) {
          showToast(rail.manualRequired
            ? "Giữ nguyên thông số động cơ tùy chỉnh. Rail > 2,5 m/s: vui lòng nhập tay."
            : `Giữ nguyên thông số động cơ tùy chỉnh & đã gợi ý Rail ${state.railCabinType}/${state.railCwtType}.`);
        } else if (rail.manualRequired) {
          showToast(`Đã gợi ý động cơ ${state.motorModel}. Riêng Rail tốc độ > 2,5 m/s: dữ liệu update sau, yêu cầu nhập tay.`);
        } else {
          showToast(`Đã gợi ý động cơ ${state.motorModel} (${state.motorPower} kW) & Rail ${state.railCabinType}/${state.railCwtType}.`);
        }
      }
    }

    function applyAvgToAllFloors() {
      syncFloorCountAndTravel(true);
      syncStateToInputs();
      renderFloorHeightsRow();
      updateAllDynamicUI();
      saveAllOptions();
      showToast(`Đã chia đều ${state.floors - 1} tầng × ${state.avgFloorHeight} mm.`);
    }
