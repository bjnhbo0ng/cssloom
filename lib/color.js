/**
 * CSSLoom Color Engine
 * - Parses rgb(), rgba(), hex, transparent
 * - Converts to HEX, RGB, HSL
 * - Computes WCAG 2.1 contrast ratios & AA/AAA grades
 * - Maps arbitrary RGB colors to nearest Tailwind CSS palette tokens
 */
(function (root) {
  const TAILWIND_COLORS = {
    "black": "#000000",
    "white": "#ffffff",
    "slate-50": "#f8fafc", "slate-100": "#f1f5f9", "slate-200": "#e2e8f0", "slate-300": "#cbd5e1",
    "slate-400": "#94a3b8", "slate-500": "#64748b", "slate-600": "#475569", "slate-700": "#334155",
    "slate-800": "#1e293b", "slate-900": "#0f172a", "slate-950": "#020617",
    "gray-50": "#f9fafb", "gray-100": "#f3f4f6", "gray-200": "#e5e7eb", "gray-300": "#d1d5db",
    "gray-400": "#9ca3af", "gray-500": "#6b7280", "gray-600": "#4b5563", "gray-700": "#374151",
    "gray-800": "#1f2937", "gray-900": "#111827", "gray-950": "#030712",
    "zinc-50": "#fafafa", "zinc-100": "#f4f4f5", "zinc-200": "#e4e4e7", "zinc-300": "#d4d4d8",
    "zinc-400": "#a1a1aa", "zinc-500": "#71717a", "zinc-600": "#52525b", "zinc-700": "#3f3f46",
    "zinc-800": "#27272a", "zinc-900": "#18181b", "zinc-950": "#09090b",
    "neutral-50": "#fafafa", "neutral-100": "#f5f5f5", "neutral-200": "#e5e5e5", "neutral-300": "#d4d4d4",
    "neutral-400": "#a3a3a3", "neutral-500": "#737373", "neutral-600": "#525252", "neutral-700": "#404040",
    "neutral-800": "#262626", "neutral-900": "#171717", "neutral-950": "#0a0a0a",
    "red-50": "#fef2f2", "red-100": "#fee2e2", "red-200": "#fecaca", "red-300": "#fca5a5",
    "red-400": "#f87171", "red-500": "#ef4444", "red-600": "#dc2626", "red-700": "#b91c1c",
    "red-800": "#991b1b", "red-900": "#7f1d1d", "red-950": "#450a0a",
    "orange-50": "#fff7ed", "orange-100": "#ffedd5", "orange-200": "#fed7aa", "orange-300": "#fdba74",
    "orange-400": "#fb923c", "orange-500": "#f97316", "orange-600": "#ea580c", "orange-700": "#c2410c",
    "orange-800": "#9a3412", "orange-900": "#7c2d12", "orange-950": "#431407",
    "amber-50": "#fffbeb", "amber-100": "#fef3c7", "amber-200": "#fde68a", "amber-300": "#fcd34d",
    "amber-400": "#fbbf24", "amber-500": "#f59e0b", "amber-600": "#d97706", "amber-700": "#b45309",
    "amber-800": "#92400e", "amber-900": "#78350f", "amber-950": "#451a03",
    "yellow-50": "#fefce8", "yellow-100": "#fef9c3", "yellow-200": "#fef08a", "yellow-300": "#fde047",
    "yellow-400": "#facc15", "yellow-500": "#eab308", "yellow-600": "#ca8a04", "yellow-700": "#a16207",
    "yellow-800": "#854d0e", "yellow-900": "#713f12", "yellow-950": "#422006",
    "lime-50": "#f7fee7", "lime-100": "#ecfccb", "lime-200": "#d9f99d", "lime-300": "#bef264",
    "lime-400": "#a3e635", "lime-500": "#84cc16", "lime-600": "#65a30d", "lime-700": "#4d7c0f",
    "lime-800": "#3f6212", "lime-900": "#365314", "lime-950": "#1a2e05",
    "green-50": "#f0fdf4", "green-100": "#dcfce7", "green-200": "#bbf7d0", "green-300": "#86efac",
    "green-400": "#4ade80", "green-500": "#22c55e", "green-600": "#16a34a", "green-700": "#15803d",
    "green-800": "#166534", "green-900": "#14532d", "green-950": "#052e16",
    "emerald-50": "#ecfdf5", "emerald-100": "#d1fae5", "emerald-200": "#a7f3d0", "emerald-300": "#6ee7b7",
    "emerald-400": "#34d399", "emerald-500": "#10b981", "emerald-600": "#059669", "emerald-700": "#047857",
    "emerald-800": "#065f46", "emerald-900": "#064e3b", "emerald-950": "#022c22",
    "teal-50": "#f0fdfa", "teal-100": "#ccfbf1", "teal-200": "#99f6e4", "teal-300": "#5eead4",
    "teal-400": "#2dd4bf", "teal-500": "#14b8a6", "teal-600": "#0d9488", "teal-700": "#0f766e",
    "teal-800": "#115e59", "teal-900": "#134e4a", "teal-950": "#042f2e",
    "cyan-50": "#ecfeff", "cyan-100": "#cffafe", "cyan-200": "#a5f3fc", "cyan-300": "#67e8f9",
    "cyan-400": "#22d3ee", "cyan-500": "#06b6d4", "cyan-600": "#0891b2", "cyan-700": "#0e7490",
    "cyan-800": "#155e75", "cyan-900": "#164e63", "cyan-950": "#083344",
    "sky-50": "#f0f9ff", "sky-100": "#e0f2fe", "sky-200": "#bae6fd", "sky-300": "#7dd3fc",
    "sky-400": "#38bdf8", "sky-500": "#0ea5e9", "sky-600": "#0284c7", "sky-700": "#0369a1",
    "sky-800": "#075985", "sky-900": "#0c4a6e", "sky-950": "#082f49",
    "blue-50": "#eff6ff", "blue-100": "#dbeafe", "blue-200": "#bfdbfe", "blue-300": "#93c5fd",
    "blue-400": "#60a5fa", "blue-500": "#3b82f6", "blue-600": "#2563eb", "blue-700": "#1d4ed8",
    "blue-800": "#1e40af", "blue-900": "#1e3a8a", "blue-950": "#172554",
    "indigo-50": "#eef2ff", "indigo-100": "#e0e7ff", "indigo-200": "#c7d2fe", "indigo-300": "#a5b4fc",
    "indigo-400": "#818cf8", "indigo-500": "#6366f1", "indigo-600": "#4f46e5", "indigo-700": "#4338ca",
    "indigo-800": "#3730a3", "indigo-900": "#312e81", "indigo-950": "#1e1b4b",
    "violet-50": "#f5f3ff", "violet-100": "#ede9fe", "violet-200": "#ddd6fe", "violet-300": "#c4b5fd",
    "violet-400": "#a78bfa", "violet-500": "#8b5cf6", "violet-600": "#7c3aed", "violet-700": "#6d28d9",
    "violet-800": "#5b21b6", "violet-900": "#4c1d95", "violet-950": "#2e1065",
    "purple-50": "#faf5ff", "purple-100": "#f3e8ff", "purple-200": "#e9d5ff", "purple-300": "#d8b4fe",
    "purple-400": "#c084fc", "purple-500": "#a855f7", "purple-600": "#9333ea", "purple-700": "#7e22ce",
    "purple-800": "#6b21a8", "purple-900": "#581c87", "purple-950": "#3b0764",
    "fuchsia-50": "#fdf4ff", "fuchsia-100": "#fae8ff", "fuchsia-200": "#f5d0fe", "fuchsia-300": "#f0abfc",
    "fuchsia-400": "#e879f9", "fuchsia-500": "#d946ef", "fuchsia-600": "#c026d3", "fuchsia-700": "#a21caf",
    "fuchsia-800": "#86198f", "fuchsia-900": "#701a75", "fuchsia-950": "#4a044e",
    "pink-50": "#fdf2f8", "pink-100": "#fce7f3", "pink-200": "#fbcfe8", "pink-300": "#f9a8d4",
    "pink-400": "#f472b6", "pink-500": "#ec4899", "pink-600": "#db2777", "pink-700": "#be185d",
    "pink-800": "#9d174d", "pink-900": "#831843", "pink-950": "#500724",
    "rose-50": "#fff1f2", "rose-100": "#ffe4e6", "rose-200": "#fecdd3", "rose-300": "#fda4af",
    "rose-400": "#fb7185", "rose-500": "#f43f5e", "rose-600": "#e11d48", "rose-700": "#be123c",
    "rose-800": "#9f1239", "rose-900": "#881337", "rose-950": "#4c0519"
  };

  const PALETTE_RGB = Object.entries(TAILWIND_COLORS).map(([name, hex]) => {
    const r = parseInt(hex.slice(1, 3), 16);
    const g = parseInt(hex.slice(3, 5), 16);
    const b = parseInt(hex.slice(5, 7), 16);
    return { name, hex, r, g, b };
  });

  function parseColor(str) {
    if (!str || typeof str !== "string") return null;
    const s = str.trim().toLowerCase();
    if (s === "transparent" || s === "none") {
      return { r: 0, g: 0, b: 0, a: 0 };
    }

    // Hex: #rgb, #rgba, #rrggbb, #rrggbbaa
    if (s.startsWith("#")) {
      const hex = s.slice(1);
      if (hex.length === 3 || hex.length === 4) {
        const r = parseInt(hex[0] + hex[0], 16);
        const g = parseInt(hex[1] + hex[1], 16);
        const b = parseInt(hex[2] + hex[2], 16);
        const a = hex.length === 4 ? parseInt(hex[3] + hex[3], 16) / 255 : 1;
        return Number.isNaN(r) ? null : { r, g, b, a };
      }
      if (hex.length === 6 || hex.length === 8) {
        const r = parseInt(hex.slice(0, 2), 16);
        const g = parseInt(hex.slice(2, 4), 16);
        const b = parseInt(hex.slice(4, 6), 16);
        const a = hex.length === 8 ? parseInt(hex.slice(6, 8), 16) / 255 : 1;
        return Number.isNaN(r) ? null : { r, g, b, a };
      }
      return null;
    }

    // rgb() / rgba() (comma or space/slash syntax)
    const rgbMatch = s.match(/^rgba?\(\s*([\d.]+)\s*[,\s]\s*([\d.]+)\s*[,\s]\s*([\d.]+)(?:\s*[,/]\s*([\d.]+%?))?\s*\)$/);
    if (rgbMatch) {
      const r = Math.round(Number(rgbMatch[1]));
      const g = Math.round(Number(rgbMatch[2]));
      const b = Math.round(Number(rgbMatch[3]));
      let a = 1;
      if (rgbMatch[4] !== undefined) {
        a = rgbMatch[4].endsWith("%") ? parseFloat(rgbMatch[4]) / 100 : parseFloat(rgbMatch[4]);
      }
      return { r, g, b, a: Math.max(0, Math.min(1, Number.isNaN(a) ? 1 : a)) };
    }

    return null;
  }

  function toHex(color, includeAlpha = false) {
    const c = typeof color === "string" ? parseColor(color) : color;
    if (!c) return null;
    const hexByte = (n) => Math.max(0, Math.min(255, Math.round(n))).toString(16).padStart(2, "0");
    const base = `#${hexByte(c.r)}${hexByte(c.g)}${hexByte(c.b)}`;
    if (includeAlpha && c.a < 0.999) {
      return `${base}${hexByte(c.a * 255)}`;
    }
    return base;
  }

  function toHsl(color) {
    const c = typeof color === "string" ? parseColor(color) : color;
    if (!c) return null;
    const r = c.r / 255;
    const g = c.g / 255;
    const b = c.b / 255;
    const max = Math.max(r, g, b);
    const min = Math.min(r, g, b);
    let h = 0;
    let s = 0;
    const l = (max + min) / 2;

    if (max !== min) {
      const d = max - min;
      s = l > 0.5 ? d / (2 - max - min) : d / (max + min);
      switch (max) {
        case r: h = (g - b) / d + (g < b ? 6 : 0); break;
        case g: h = (b - r) / d + 2; break;
        case b: h = (r - g) / d + 4; break;
      }
      h /= 6;
    }

    const hd = Math.round(h * 360);
    const sp = Math.round(s * 100);
    const lp = Math.round(l * 100);
    return c.a < 0.999
      ? `hsla(${hd}, ${sp}%, ${lp}%, ${Number(c.a.toFixed(2))})`
      : `hsl(${hd}, ${sp}%, ${lp}%)`;
  }

  function toRgbString(color) {
    const c = typeof color === "string" ? parseColor(color) : color;
    if (!c) return null;
    return c.a < 0.999
      ? `rgba(${c.r}, ${c.g}, ${c.b}, ${Number(c.a.toFixed(2))})`
      : `rgb(${c.r}, ${c.g}, ${c.b})`;
  }

  function relativeLuminance({ r, g, b }) {
    const channel = (v) => {
      const srgb = v / 255;
      return srgb <= 0.03928 ? srgb / 12.92 : Math.pow((srgb + 0.055) / 1.055, 2.4);
    };
    return 0.2126 * channel(r) + 0.7152 * channel(g) + 0.0722 * channel(b);
  }

  function compositeOver(fg, bg) {
    const a = fg.a;
    if (a >= 0.999) return fg;
    return {
      r: Math.round(fg.r * a + bg.r * (1 - a)),
      g: Math.round(fg.g * a + bg.g * (1 - a)),
      b: Math.round(fg.b * a + bg.b * (1 - a)),
      a: 1
    };
  }

  function contrastRatio(fgInput, bgInput) {
    const fgRaw = typeof fgInput === "string" ? parseColor(fgInput) : fgInput;
    const bgRaw = typeof bgInput === "string" ? parseColor(bgInput) : bgInput;
    if (!fgRaw || !bgRaw) return null;
    const opaqueBg = bgRaw.a < 0.999 ? compositeOver(bgRaw, { r: 255, g: 255, b: 255, a: 1 }) : bgRaw;
    const opaqueFg = fgRaw.a < 0.999 ? compositeOver(fgRaw, opaqueBg) : fgRaw;
    const l1 = relativeLuminance(opaqueFg);
    const l2 = relativeLuminance(opaqueBg);
    const lighter = Math.max(l1, l2);
    const darker = Math.min(l1, l2);
    const ratio = (lighter + 0.05) / (darker + 0.05);
    const rounded = Number(ratio.toFixed(2));
    let grade = "Fail";
    if (rounded >= 7) grade = "AAA";
    else if (rounded >= 4.5) grade = "AA";
    else if (rounded >= 3) grade = "AA Large";
    return { ratio: rounded, grade };
  }

  function nearestTailwindColor(colorInput, maxDistance = 26) {
    const c = typeof colorInput === "string" ? parseColor(colorInput) : colorInput;
    if (!c) return null;
    if (c.a === 0) return { token: "transparent", distance: 0, opacity: null };

    let best = null;
    let bestDist = Infinity;
    for (const entry of PALETTE_RGB) {
      // Weighted perceptual RGB distance (redmean approximation)
      const rMean = (c.r + entry.r) / 2;
      const dr = c.r - entry.r;
      const dg = c.g - entry.g;
      const db = c.b - entry.b;
      const dist = Math.sqrt(
        (2 + rMean / 256) * dr * dr +
        4 * dg * dg +
        (2 + (255 - rMean) / 256) * db * db
      );
      if (dist < bestDist) {
        bestDist = dist;
        best = entry;
      }
    }

    const alphaPct = c.a < 0.99 ? Math.round((c.a * 100) / 5) * 5 : null;
    if (best && bestDist <= maxDistance) {
      return {
        token: alphaPct !== null ? `${best.name}/${alphaPct}` : best.name,
        distance: Number(bestDist.toFixed(1)),
        exact: bestDist === 0,
        hex: best.hex
      };
    }

    const hex = toHex(c, false);
    return {
      token: alphaPct !== null ? `[${hex}]/${alphaPct}` : `[${hex}]`,
      distance: Number(bestDist.toFixed(1)),
      exact: false,
      hex
    };
  }

  const ColorLib = {
    TAILWIND_COLORS,
    parseColor,
    toHex,
    toHsl,
    toRgbString,
    contrastRatio,
    nearestTailwindColor,
    compositeOver
  };

  root.CSSLoom = root.CSSLoom || {};
  root.CSSLoom.Color = ColorLib;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = ColorLib;
  }
})(typeof globalThis !== "undefined" ? globalThis : self);
