    /* ==========================================================================
       4. VISUAL THUMBNAIL SVG ART (FOR CATALOG SAMPLES & MOTOR ICON ONLY)
       ========================================================================== */
    function hashColor(str) {
      let h = 0;
      for (let i = 0; i < str.length; i++) h = (h * 31 + str.charCodeAt(i)) % 360;
      return h;
    }

    function sampleThumbSvg(code, kind) {
      const hue = hashColor(code);
      if (kind === "cabin") {
        const wall = `hsl(${hue}, 18%, 88%)`;
        const accent = `hsl(${(hue + 20) % 360}, 32%, 52%)`;
        return `<svg viewBox="0 0 90 160" xmlns="http://www.w3.org/2000/svg">
          <rect width="90" height="160" fill="#F8FAFC"/>
          <rect x="8" y="8" width="74" height="144" rx="3" fill="${wall}" stroke="#9CA3AF" stroke-width="1.2"/>
          <polygon points="8,8 82,8 70,22 20,22" fill="#FFFFFF" stroke="#D1D5DB" stroke-width="0.8"/>
          <rect x="22" y="12" width="46" height="6" rx="2" fill="#FEF08A"/>
          <rect x="20" y="22" width="50" height="108" fill="#FFFFFF" stroke="#9CA3AF" stroke-width="0.9"/>
          <rect x="33" y="26" width="24" height="98" fill="${accent}" opacity="0.28"/>
          <line x1="20" y1="88" x2="70" y2="88" stroke="#4B5563" stroke-width="2.5"/>
          <polygon points="8,152 82,152 70,130 20,130" fill="#D1D5DB" stroke="#9CA3AF" stroke-width="0.8"/>
          <text x="45" y="146" text-anchor="middle" font-family="Arial" font-size="7.5" font-weight="700" fill="#111827">${code}</text>
        </svg>`;
      }
      if (kind === "floor") {
        const base = `hsl(${hue}, 16%, 82%)`;
        const vein = `hsl(${hue}, 26%, 45%)`;
        return `<svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
          <rect width="120" height="90" fill="${base}"/>
          <rect x="8" y="8" width="104" height="74" fill="none" stroke="${vein}" stroke-width="2.5"/>
          <rect x="16" y="16" width="88" height="58" fill="#FFFFFF" opacity="0.45" stroke="${vein}" stroke-width="1"/>
          <polygon points="60,22 92,45 60,68 28,45" fill="${vein}" opacity="0.28"/>
          <text x="60" y="84" text-anchor="middle" font-family="Arial" font-size="8.5" font-weight="700" fill="#111827">${code}</text>
        </svg>`;
      }
      if (kind === "ceiling") {
        const frame = `hsl(${hue}, 22%, 34%)`;
        return `<svg viewBox="0 0 120 90" xmlns="http://www.w3.org/2000/svg">
          <rect width="120" height="90" fill="#F3F4F6"/>
          <rect x="8" y="8" width="104" height="74" rx="4" fill="#FFFFFF" stroke="${frame}" stroke-width="2.5"/>
          <rect x="20" y="18" width="80" height="54" rx="3" fill="#FEF9C3" stroke="#EAB308" stroke-width="1.2"/>
          <circle cx="30" cy="28" r="3" fill="#F59E0B"/><circle cx="90" cy="28" r="3" fill="#F59E0B"/>
          <circle cx="30" cy="62" r="3" fill="#F59E0B"/><circle cx="90" cy="62" r="3" fill="#F59E0B"/>
          <text x="60" y="49" text-anchor="middle" font-family="Arial" font-size="9" font-weight="700" fill="#111827">${code}</text>
        </svg>`;
      }
      // Handrail (16:8)
      const bar = `hsl(${hue}, 18%, 42%)`;
      return `<svg viewBox="0 0 160 80" xmlns="http://www.w3.org/2000/svg">
        <rect width="160" height="80" fill="#F9FAFB"/>
        <rect x="16" y="30" width="128" height="14" rx="7" fill="${bar}"/>
        <rect x="28" y="44" width="10" height="16" rx="2" fill="#9CA3AF"/>
        <rect x="122" y="44" width="10" height="16" rx="2" fill="#9CA3AF"/>
        <text x="80" y="72" text-anchor="middle" font-family="Arial" font-size="9" font-weight="700" fill="#111827">${code}</text>
      </svg>`;
    }

    function renderMotorThumb() {
      const box = document.getElementById("motorThumb");
      if (!box) return;
      const brand = state.motorBrand || "NIDEC";
      const isOther = brand === "Loại khác";
      const customName = String(state.motorBrandCustom || "").trim();
      const shortTag = isOther ? (customName.slice(0, 8).toUpperCase() || "KHÁC") :
                       brand.includes("NIDEC") ? "NIDEC" :
                       brand.includes("JAPAN") ? "FEGL" :
                       brand.includes("TOYAMA") ? "TOYAMA" :
                       brand.includes("THAILAN") ? "THAI" : "KOREA";
      const accent = isOther ? "#0284C7" : (brand.includes("NIDEC") ? "#15803D" : "#C8102E");
      const fallbackSvg = `<svg viewBox="0 0 60 46" xmlns="http://www.w3.org/2000/svg" width="60" height="46">
        <rect width="60" height="46" fill="#FFFFFF"/>
        <circle cx="22" cy="21" r="12" fill="#F3F4F6" stroke="${accent}" stroke-width="2.5"/>
        <circle cx="22" cy="21" r="4" fill="${accent}"/>
        <rect x="33" y="13" width="21" height="16" rx="2" fill="#374151"/>
        <text x="30" y="42" text-anchor="middle" font-family="Arial" font-size="7.2" font-weight="800" fill="${accent}">${escapeHtml(shortTag)}</text>
      </svg>`;

      if (typeof renderMotorAssetHtml === "function" && !isOther) {
        box.innerHTML = renderMotorAssetHtml(brand, state.motorModel, fallbackSvg);
      } else {
        box.innerHTML = fallbackSvg;
      }
    }

    function getCadPalette(theme) {
      if (theme === "light") {
        return {
          bg: "#FFFFFF",
          grid: "#E2E8F0",
          wallFill: "#E2E8F0",
          wallStroke: "#334155",
          innerStroke: "#0F172A",
          steelOuter: "#64748B",
          steelCol: "#475569",
          cabFill: "rgba(2, 132, 199, 0.10)",
          cabStroke: "#0284C7",
          cabText: "#0F172A",
          cabSub: "#0369A1",
          cwtStroke: "#B45309",
          cwtText: "#92400E",
          doorOk: "#0284C7",
          rail: "#15803D",
          dim: "#334155",
          dimText: "#0F172A",
          panelBg: "#F8FAFC",
          panelBorder: "#CBD5E1",
          panelTitle: "#0F172A",
          panelText: "#334155",
          panelMuted: "#64748B",
          ok: "#15803D",
          warn: "#C8102E",
          pitFill: "rgba(200, 16, 46, 0.06)",
          floorLine: "#94A3B8",
          beamFill: "#CBD5E1",
          beamStroke: "#334155",
          rcHatch: "#1F6FBF",
          brickLine: "#D9534F",
          brickFill: "#FFFFFF",
          plateFill: "#FFFFFF",
          steelAccent: "#E11D2E"
        };
      }
      return {
        bg: "#0F172A",
        grid: "#1E293B",
        wallFill: "#1E293B",
        wallStroke: "#94A3B8",
        innerStroke: "#E2E8F0",
        steelOuter: "#64748B",
        steelCol: "#94A3B8",
        cabFill: "rgba(56, 189, 248, 0.12)",
        cabStroke: "#38BDF8",
        cabText: "#FFFFFF",
        cabSub: "#7DD3FC",
        cwtStroke: "#F59E0B",
        cwtText: "#FDE68A",
        doorOk: "#38BDF8",
        rail: "#4ADE80",
        dim: "#94A3B8",
        dimText: "#E2E8F0",
        panelBg: "#1E293B",
        panelBorder: "#334155",
        panelTitle: "#F8FAFC",
        panelText: "#CBD5E1",
        panelMuted: "#94A3B8",
        ok: "#4ADE80",
        warn: "#FCA5A5",
        pitFill: "rgba(248, 113, 113, 0.08)",
        floorLine: "#475569",
        beamFill: "#334155",
        beamStroke: "#CBD5E1",
        rcHatch: "#4DA3FF",
        brickLine: "#F87171",
        brickFill: "#0F172A",
        plateFill: "#1E293B",
        steelAccent: "#F87171"
      };
    }

