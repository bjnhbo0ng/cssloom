/**
 * CSSLoom Clean Computed CSS Extractor
 * Strips noisy default styles, collapses shorthands (padding, margin, border-radius, border),
 * and computes effective background for accurate WCAG contrast checks.
 */
(function (root) {
  const ColorLib = (root.CSSLoom && root.CSSLoom.Color) || (typeof require !== "undefined" ? require("./color") : null);

  const CURATED_PROPERTIES = [
    // Layout & Display
    "display", "position", "top", "right", "bottom", "left", "z-index",
    "flex-direction", "flex-wrap", "justify-content", "align-items", "align-self",
    "flex-grow", "flex-shrink", "flex-basis", "gap", "row-gap", "column-gap",
    "grid-template-columns", "grid-template-rows", "place-items",
    // Sizing
    "width", "height", "min-width", "max-width", "min-height", "max-height",
    "box-sizing", "overflow", "overflow-x", "overflow-y", "aspect-ratio",
    // Spacing
    "padding-top", "padding-right", "padding-bottom", "padding-left",
    "margin-top", "margin-right", "margin-bottom", "margin-left",
    // Typography
    "font-family", "font-size", "font-weight", "font-style", "line-height",
    "letter-spacing", "text-align", "text-transform", "text-decoration-line",
    "white-space", "word-break", "color",
    // Visual & Surfaces
    "background-color", "background-image", "background-size", "background-position",
    "border-top-width", "border-right-width", "border-bottom-width", "border-left-width",
    "border-top-style", "border-right-style", "border-bottom-style", "border-left-style",
    "border-top-color", "border-right-color", "border-bottom-color", "border-left-color",
    "border-top-left-radius", "border-top-right-radius", "border-bottom-right-radius", "border-bottom-left-radius",
    "box-shadow", "opacity", "backdrop-filter", "filter", "cursor", "transform", "transition-duration"
  ];

  const IGNORED_DEFAULTS = {
    "position": ["static"],
    "top": ["auto"], "right": ["auto"], "bottom": ["auto"], "left": ["auto"],
    "z-index": ["auto"],
    "flex-direction": ["row"],
    "flex-wrap": ["nowrap"],
    "justify-content": ["normal"],
    "align-items": ["normal"],
    "align-self": ["auto"],
    "flex-grow": ["0"],
    "flex-shrink": ["1"],
    "flex-basis": ["auto"],
    "gap": ["normal", "0px"],
    "row-gap": ["normal", "0px"],
    "column-gap": ["normal", "0px"],
    "grid-template-columns": ["none"],
    "grid-template-rows": ["none"],
    "place-items": ["normal"],
    "min-width": ["0px", "auto"],
    "max-width": ["none"],
    "min-height": ["0px", "auto"],
    "max-height": ["none"],
    "box-sizing": ["content-box"],
    "overflow": ["visible"],
    "overflow-x": ["visible"],
    "overflow-y": ["visible"],
    "aspect-ratio": ["auto"],
    "font-style": ["normal"],
    "letter-spacing": ["normal", "0px"],
    "text-align": ["start"],
    "text-transform": ["none"],
    "text-decoration-line": ["none"],
    "white-space": ["normal"],
    "word-break": ["normal"],
    "background-image": ["none"],
    "background-size": ["auto"],
    "background-position": ["0% 0%"],
    "box-shadow": ["none"],
    "opacity": ["1"],
    "backdrop-filter": ["none"],
    "filter": ["none"],
    "cursor": ["auto"],
    "transform": ["none"],
    "transition-duration": ["0s"]
  };

  function collapseFourSides(t, r, b, l) {
    if (t === r && r === b && b === l) return t;
    if (t === b && r === l) return `${t} ${r}`;
    if (r === l) return `${t} ${r} ${b}`;
    return `${t} ${r} ${b} ${l}`;
  }

  function isZeroPx(v) {
    return !v || v === "0px" || v === "0" || v === "0% 0%";
  }

  function cleanPx(val) {
    if (!val || typeof val !== "string") return val;
    return val.replace(/(\d+)\.0+px/g, "$1px").replace(/(\d+\.\d{1,2})\d*px/g, "$1px");
  }

  function getEffectiveBackground(el) {
    if (!el || typeof window === "undefined") return "rgb(255, 255, 255)";
    let current = el;
    const layers = [];
    while (current && current.nodeType === 1) {
      const bg = window.getComputedStyle(current).backgroundColor;
      const parsed = ColorLib.parseColor(bg);
      if (parsed && parsed.a > 0) {
        layers.push(parsed);
        if (parsed.a >= 0.999) break;
      }
      current = current.parentElement;
    }
    let result = { r: 255, g: 255, b: 255, a: 1 };
    for (let i = layers.length - 1; i >= 0; i--) {
      result = ColorLib.compositeOver(layers[i], result);
    }
    return ColorLib.toHex(result);
  }

  function extractFromStyleMap(styleMap, options = {}) {
    const out = {};
    const get = (prop) => cleanPx((styleMap[prop] || "").trim());
    const display = get("display");
    const isFlex = display === "flex" || display === "inline-flex";
    const isGrid = display === "grid" || display === "inline-grid";

    // Display & positioning
    if (display && display !== "block" && display !== "inline") {
      out["display"] = display;
    } else if (options.includeDefaultDisplay && display) {
      out["display"] = display;
    }

    const pos = get("position");
    if (pos && pos !== "static") {
      out["position"] = pos;
      for (const side of ["top", "right", "bottom", "left", "z-index"]) {
        const v = get(side);
        if (v && !IGNORED_DEFAULTS[side].includes(v)) out[side] = v;
      }
    }

    if (isFlex) {
      for (const p of ["flex-direction", "flex-wrap", "justify-content", "align-items", "gap"]) {
        const v = get(p);
        if (v && !IGNORED_DEFAULTS[p].includes(v)) out[p] = v;
      }
    } else if (isGrid) {
      for (const p of ["grid-template-columns", "grid-template-rows", "justify-content", "align-items", "place-items", "gap"]) {
        const v = get(p);
        if (v && !IGNORED_DEFAULTS[p].includes(v)) out[p] = v;
      }
    }

    // Flex child props
    for (const p of ["align-self", "flex-grow", "flex-shrink"]) {
      const v = get(p);
      if (v && !IGNORED_DEFAULTS[p].includes(v)) out[p] = v;
    }

    // Sizing (optional explicit dims)
    if (options.includeDimensions) {
      const w = get("width");
      const h = get("height");
      if (w && w !== "auto") out["width"] = w;
      if (h && h !== "auto") out["height"] = h;
    }
    for (const p of ["min-width", "max-width", "min-height", "max-height", "aspect-ratio"]) {
      const v = get(p);
      if (v && !IGNORED_DEFAULTS[p].includes(v)) out[p] = v;
    }

    const ov = get("overflow");
    if (ov && ov !== "visible") {
      out["overflow"] = ov;
    } else {
      const ovx = get("overflow-x");
      const ovy = get("overflow-y");
      if (ovx && ovx !== "visible") out["overflow-x"] = ovx;
      if (ovy && ovy !== "visible") out["overflow-y"] = ovy;
    }

    // Spacing shorthands
    const pt = get("padding-top") || "0px";
    const pr = get("padding-right") || "0px";
    const pb = get("padding-bottom") || "0px";
    const pl = get("padding-left") || "0px";
    if (![pt, pr, pb, pl].every(isZeroPx)) {
      out["padding"] = collapseFourSides(pt, pr, pb, pl);
    }

    const mt = get("margin-top") || "0px";
    const mr = get("margin-right") || "0px";
    const mb = get("margin-bottom") || "0px";
    const ml = get("margin-left") || "0px";
    if (![mt, mr, mb, ml].every(isZeroPx)) {
      out["margin"] = collapseFourSides(mt, mr, mb, ml);
    }

    // Typography
    const fontFamily = get("font-family");
    if (fontFamily) {
      const primary = fontFamily.split(",")[0].trim().replace(/^["']|["']$/g, "");
      if (primary) out["font-family"] = fontFamily;
    }
    const fontSize = get("font-size");
    if (fontSize) out["font-size"] = fontSize;

    const fontWeight = get("font-weight");
    if (fontWeight && fontWeight !== "400" && fontWeight !== "normal") {
      out["font-weight"] = fontWeight;
    }

    const lineHeight = get("line-height");
    if (lineHeight && lineHeight !== "normal") {
      out["line-height"] = lineHeight;
    }

    for (const p of ["font-style", "letter-spacing", "text-align", "text-transform", "text-decoration-line", "white-space", "word-break"]) {
      const v = get(p);
      if (v && !IGNORED_DEFAULTS[p].includes(v)) {
        out[p === "text-decoration-line" ? "text-decoration" : p] = v;
      }
    }

    const color = get("color");
    if (color) {
      const parsed = ColorLib.parseColor(color);
      out["color"] = parsed ? ColorLib.toHex(parsed, true) : color;
    }

    // Background
    const bgColor = get("background-color");
    if (bgColor) {
      const parsedBg = ColorLib.parseColor(bgColor);
      if (parsedBg && parsedBg.a > 0) {
        out["background-color"] = ColorLib.toHex(parsedBg, true);
      }
    }
    const bgImg = get("background-image");
    if (bgImg && bgImg !== "none") {
      out["background-image"] = bgImg;
      const bgSize = get("background-size");
      if (bgSize && bgSize !== "auto") out["background-size"] = bgSize;
    }

    // Borders
    const sides = ["top", "right", "bottom", "left"];
    const borderParts = sides.map((s) => ({
      side: s,
      w: get(`border-${s}-width`),
      st: get(`border-${s}-style`),
      c: get(`border-${s}-color`)
    }));
    const activeBorders = borderParts.filter((b) => b.st && b.st !== "none" && !isZeroPx(b.w));
    if (activeBorders.length === 4 && activeBorders.every((b) => b.w === activeBorders[0].w && b.st === activeBorders[0].st && b.c === activeBorders[0].c)) {
      const bc = ColorLib.parseColor(activeBorders[0].c);
      out["border"] = `${activeBorders[0].w} ${activeBorders[0].st} ${bc ? ColorLib.toHex(bc, true) : activeBorders[0].c}`;
    } else {
      for (const b of activeBorders) {
        const bc = ColorLib.parseColor(b.c);
        out[`border-${b.side}`] = `${b.w} ${b.st} ${bc ? ColorLib.toHex(bc, true) : b.c}`;
      }
    }

    // Border radius
    const rtl = get("border-top-left-radius") || "0px";
    const rtr = get("border-top-right-radius") || "0px";
    const rbr = get("border-bottom-right-radius") || "0px";
    const rbl = get("border-bottom-left-radius") || "0px";
    if (![rtl, rtr, rbr, rbl].every(isZeroPx)) {
      out["border-radius"] = collapseFourSides(rtl, rtr, rbr, rbl);
    }

    // Shadows, opacity, filters, cursor, transform
    for (const p of ["box-shadow", "opacity", "backdrop-filter", "filter", "cursor", "transform"]) {
      const v = get(p);
      if (v && !IGNORED_DEFAULTS[p].includes(v)) out[p] = v;
    }

    const td = get("transition-duration");
    if (td && td !== "0s" && td !== "0ms") {
      out["transition-duration"] = td;
    }

    return out;
  }

  function extractFromElement(el, options = {}) {
    if (!el || typeof window === "undefined") return null;
    const cs = window.getComputedStyle(el);
    const styleMap = {};
    for (const prop of CURATED_PROPERTIES) {
      styleMap[prop] = cs.getPropertyValue(prop);
    }
    const styles = extractFromStyleMap(styleMap, options);
    const rect = el.getBoundingClientRect();
    const effectiveBg = getEffectiveBackground(el);
    const contrast = ColorLib.contrastRatio(styles.color || "#000000", effectiveBg);
    const primaryFont = (styleMap["font-family"] || "").split(",")[0].trim().replace(/^["']|["']$/g, "");

    return {
      tag: el.tagName.toLowerCase(),
      id: el.id || "",
      classes: typeof el.className === "string"
        ? el.className.trim().split(/\s+/).filter(Boolean)
        : [],
      rect: {
        width: Math.round(rect.width),
        height: Math.round(rect.height),
        top: Math.round(rect.top),
        left: Math.round(rect.left)
      },
      boxModel: {
        margin: {
          top: parseFloat(styleMap["margin-top"]) || 0,
          right: parseFloat(styleMap["margin-right"]) || 0,
          bottom: parseFloat(styleMap["margin-bottom"]) || 0,
          left: parseFloat(styleMap["margin-left"]) || 0
        },
        padding: {
          top: parseFloat(styleMap["padding-top"]) || 0,
          right: parseFloat(styleMap["padding-right"]) || 0,
          bottom: parseFloat(styleMap["padding-bottom"]) || 0,
          left: parseFloat(styleMap["padding-left"]) || 0
        },
        border: {
          top: parseFloat(styleMap["border-top-width"]) || 0,
          right: parseFloat(styleMap["border-right-width"]) || 0,
          bottom: parseFloat(styleMap["border-bottom-width"]) || 0,
          left: parseFloat(styleMap["border-left-width"]) || 0
        }
      },
      summary: {
        primaryFont: primaryFont || "system-ui",
        fontSize: cleanPx(styleMap["font-size"]),
        fontWeight: styleMap["font-weight"],
        color: styles.color || "#000000",
        backgroundColor: styles["background-color"] || "transparent",
        effectiveBg,
        contrast
      },
      styles
    };
  }

  function formatCssBlock(selector, styles) {
    const lines = Object.entries(styles).map(([k, v]) => `  ${k}: ${v};`);
    if (lines.length === 0) return `${selector} {}`;
    return `${selector} {\n${lines.join("\n")}\n}`;
  }

  function buildSelector(el) {
    if (!el) return ".element";
    const tag = el.tagName.toLowerCase();
    if (el.id) return `#${el.id}`;
    const cls = typeof el.className === "string"
      ? el.className.trim().split(/\s+/).filter(Boolean).slice(0, 2)
      : [];
    return cls.length ? `${tag}.${cls.join(".")}` : tag;
  }

  const ExtractorLib = {
    CURATED_PROPERTIES,
    extractFromStyleMap,
    extractFromElement,
    formatCssBlock,
    buildSelector,
    getEffectiveBackground
  };

  root.CSSLoom = root.CSSLoom || {};
  root.CSSLoom.Extractor = ExtractorLib;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = ExtractorLib;
  }
})(typeof globalThis !== "undefined" ? globalThis : self);
