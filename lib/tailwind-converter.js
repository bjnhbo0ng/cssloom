/**
 * CSSLoom CSS -> Tailwind CSS & React JSX Converter
 * Maps 120+ CSS properties to clean idiomatic Tailwind utility classes
 * with toggleable Palette Match vs Exact Arbitrary values.
 */
(function (root) {
  const ColorLib = (root.CSSLoom && root.CSSLoom.Color) || (typeof require !== "undefined" ? require("./color") : null);
  const ExtractorLib = (root.CSSLoom && root.CSSLoom.Extractor) || (typeof require !== "undefined" ? require("./css-extractor") : null);

  // Tailwind default spacing scale (px -> token)
  const SPACING_SCALE = [
    [0, "0"], [1, "px"], [2, "0.5"], [4, "1"], [6, "1.5"], [8, "2"],
    [10, "2.5"], [12, "3"], [14, "3.5"], [16, "4"], [20, "5"], [24, "6"],
    [28, "7"], [32, "8"], [36, "9"], [40, "10"], [44, "11"], [48, "12"],
    [56, "14"], [64, "16"], [80, "20"], [96, "24"], [112, "28"], [128, "32"],
    [144, "36"], [160, "40"], [176, "44"], [192, "48"], [208, "52"], [224, "56"],
    [240, "60"], [256, "64"], [288, "72"], [320, "80"], [384, "96"]
  ];

  const FONT_SIZE_SCALE = [
    [12, "text-xs"], [14, "text-sm"], [16, "text-base"], [18, "text-lg"],
    [20, "text-xl"], [24, "text-2xl"], [30, "text-3xl"], [36, "text-4xl"],
    [48, "text-5xl"], [60, "text-6xl"], [72, "text-7xl"]
  ];

  const FONT_WEIGHT_MAP = {
    "100": "font-thin", "200": "font-extralight", "300": "font-light",
    "400": "font-normal", "500": "font-medium", "600": "font-semibold",
    "700": "font-bold", "800": "font-extrabold", "900": "font-black",
    "normal": "font-normal", "bold": "font-bold"
  };

  const RADIUS_SCALE = [
    [0, "rounded-none"], [2, "rounded-sm"], [4, "rounded"], [6, "rounded-md"],
    [8, "rounded-lg"], [12, "rounded-xl"], [16, "rounded-2xl"], [24, "rounded-3xl"]
  ];

  const MAX_WIDTH_SCALE = [
    [320, "max-w-xs"], [384, "max-w-sm"], [448, "max-w-md"], [512, "max-w-lg"],
    [576, "max-w-xl"], [672, "max-w-2xl"], [768, "max-w-3xl"], [896, "max-w-4xl"],
    [1024, "max-w-5xl"], [1152, "max-w-6xl"], [1280, "max-w-7xl"]
  ];

  function parsePx(value) {
    if (!value || typeof value !== "string") return null;
    const m = value.trim().match(/^(-?\d+(?:\.\d+)?)px$/);
    return m ? parseFloat(m[1]) : null;
  }

  function mapSpacing(prefix, rawVal, exactMode = false) {
    const val = (rawVal || "").trim();
    if (!val) return null;
    if (val === "auto") return `${prefix}-auto`;
    if (val === "100%") return `${prefix}-full`;
    if (val === "50%") return `${prefix}-1/2`;
    if (val === "fit-content") return `${prefix}-fit`;

    const px = parsePx(val);
    if (px === null) return `${prefix}-[${val.replace(/\s+/g, "_")}]`;

    const negative = px < 0;
    const absPx = Math.abs(px);
    const sign = negative ? "-" : "";

    if (absPx === 0) return `${prefix}-0`;
    if (!exactMode) {
      for (const [scalePx, token] of SPACING_SCALE) {
        if (Math.abs(absPx - scalePx) <= 0.6) {
          return `${sign}${prefix}-${token}`;
        }
      }
    }
    const rounded = Number(absPx.toFixed(1));
    return `${sign}${prefix}-[${rounded}px]`;
  }

  function mapBoxSpacing(basePrefix, shorthandVal, exactMode = false) {
    const parts = shorthandVal.trim().split(/\s+/);
    let t, r, b, l;
    if (parts.length === 1) [t, r, b, l] = [parts[0], parts[0], parts[0], parts[0]];
    else if (parts.length === 2) [t, r, b, l] = [parts[0], parts[1], parts[0], parts[1]];
    else if (parts.length === 3) [t, r, b, l] = [parts[0], parts[1], parts[2], parts[1]];
    else [t, r, b, l] = parts;

    const classes = [];
    if (t === r && r === b && b === l) {
      if (t !== "0px" && t !== "0") classes.push(mapSpacing(basePrefix, t, exactMode));
    } else if (t === b && r === l) {
      if (t !== "0px" && t !== "0") classes.push(mapSpacing(`${basePrefix}y`, t, exactMode));
      if (r !== "0px" && r !== "0") classes.push(mapSpacing(`${basePrefix}x`, r, exactMode));
    } else {
      if (t === b && t !== "0px" && t !== "0") {
        classes.push(mapSpacing(`${basePrefix}y`, t, exactMode));
      } else {
        if (t !== "0px" && t !== "0") classes.push(mapSpacing(`${basePrefix}t`, t, exactMode));
        if (b !== "0px" && b !== "0") classes.push(mapSpacing(`${basePrefix}b`, b, exactMode));
      }
      if (r === l && r !== "0px" && r !== "0") {
        classes.push(mapSpacing(`${basePrefix}x`, r, exactMode));
      } else {
        if (r !== "0px" && r !== "0") classes.push(mapSpacing(`${basePrefix}r`, r, exactMode));
        if (l !== "0px" && l !== "0") classes.push(mapSpacing(`${basePrefix}l`, l, exactMode));
      }
    }
    return classes.filter(Boolean);
  }

  function mapColor(prefix, rawColor, exactMode = false) {
    const parsed = ColorLib.parseColor(rawColor);
    if (!parsed) return null;
    if (parsed.a === 0) return `${prefix}-transparent`;
    if (exactMode) {
      const hex = ColorLib.toHex(parsed, false);
      const alphaPct = parsed.a < 0.99 ? Math.round((parsed.a * 100) / 5) * 5 : null;
      return alphaPct !== null ? `${prefix}-[${hex}]/${alphaPct}` : `${prefix}-[${hex}]`;
    }
    const match = ColorLib.nearestTailwindColor(parsed);
    return match ? `${prefix}-${match.token}` : null;
  }

  function mapBorderRadius(val, exactMode = false) {
    const parts = val.trim().split(/\s+/);
    if (parts.length === 1) {
      if (val.includes("%")) {
        const pct = parseFloat(val);
        if (pct >= 50) return "rounded-full";
        return `rounded-[${val}]`;
      }
      const px = parsePx(val);
      if (px === null) return `rounded-[${val}]`;
      if (px >= 999) return "rounded-full";
      if (!exactMode) {
        for (const [scalePx, token] of RADIUS_SCALE) {
          if (Math.abs(px - scalePx) <= 1) return token;
        }
      }
      return `rounded-[${Math.round(px)}px]`;
    }
    return `rounded-[${parts.join("_")}]`;
  }

  function mapShadow(val) {
    if (!val || val === "none") return null;
    if (val.includes("inset")) return "shadow-inner";
    // Strip color functions & hex colors before parsing shadow length tokens (including unitless 0)
    const stripped = val
      .replace(/(?:rgba?|hsla?|oklch|lab)\([^)]*\)/gi, "")
      .replace(/#[0-9a-f]{3,8}\b/gi, "");
    const layers = stripped.split(",");
    let maxBlur = 0;
    for (const layer of layers) {
      const tokens = layer.trim().match(/-?\d+(?:\.\d+)?px|\b0\b/g) || [];
      if (tokens.length >= 3) {
        const blur = parseFloat(tokens[2]);
        if (blur > maxBlur) maxBlur = blur;
      }
    }
    if (maxBlur <= 2) return "shadow-sm";
    if (maxBlur <= 6) return "shadow";
    if (maxBlur <= 12) return "shadow-md";
    if (maxBlur <= 20) return "shadow-lg";
    if (maxBlur <= 35) return "shadow-xl";
    return "shadow-2xl";
  }

  function mapBorder(sideSuffix, val, exactMode = false) {
    // Format: "1px solid #e2e8f0"
    const m = val.trim().match(/^([\d.]+px)\s+(\S+)\s+(.+)$/);
    if (!m) return [];
    const [, widthStr, style, colorStr] = m;
    const classes = [];
    const px = Math.round(parseFloat(widthStr));
    const base = sideSuffix ? `border-${sideSuffix}` : "border";
    if (px === 1) classes.push(base);
    else if ([0, 2, 4, 8].includes(px)) classes.push(`${base}-${px}`);
    else classes.push(`${base}-[${px}px]`);

    if (style === "dashed") classes.push("border-dashed");
    else if (style === "dotted") classes.push("border-dotted");
    else if (style === "double") classes.push("border-double");

    const colorClass = mapColor("border", colorStr, exactMode);
    if (colorClass) classes.push(colorClass);
    return classes;
  }

  function cssToTailwind(styles, options = {}) {
    const exactMode = Boolean(options.exactMode);
    const classes = [];
    const push = (cls) => {
      if (cls && !classes.includes(cls)) classes.push(cls);
    };

    const DISPLAY_MAP = {
      "block": "block", "inline-block": "inline-block", "inline": "inline",
      "flex": "flex", "inline-flex": "inline-flex", "grid": "grid",
      "inline-grid": "inline-grid", "hidden": "hidden", "none": "hidden",
      "table": "table", "contents": "contents"
    };
    const FLEX_DIR_MAP = {
      "row": "flex-row", "row-reverse": "flex-row-reverse",
      "column": "flex-col", "column-reverse": "flex-col-reverse"
    };
    const FLEX_WRAP_MAP = {
      "wrap": "flex-wrap", "wrap-reverse": "flex-wrap-reverse", "nowrap": "flex-nowrap"
    };
    const JUSTIFY_MAP = {
      "flex-start": "justify-start", "start": "justify-start",
      "flex-end": "justify-end", "end": "justify-end",
      "center": "justify-center", "space-between": "justify-between",
      "space-around": "justify-around", "space-evenly": "justify-evenly"
    };
    const ALIGN_MAP = {
      "flex-start": "items-start", "start": "items-start",
      "flex-end": "items-end", "end": "items-end",
      "center": "items-center", "baseline": "items-baseline", "stretch": "items-stretch"
    };
    const ALIGN_SELF_MAP = {
      "flex-start": "self-start", "flex-end": "self-end",
      "center": "self-center", "stretch": "self-stretch", "baseline": "self-baseline"
    };
    const TEXT_ALIGN_MAP = {
      "left": "text-left", "center": "text-center", "right": "text-right", "justify": "text-justify"
    };
    const TEXT_TRANSFORM_MAP = {
      "uppercase": "uppercase", "lowercase": "lowercase", "capitalize": "capitalize"
    };
    const TEXT_DECORATION_MAP = {
      "underline": "underline", "line-through": "line-through", "overline": "overline"
    };
    const OVERFLOW_MAP = {
      "hidden": "overflow-hidden", "auto": "overflow-auto",
      "scroll": "overflow-scroll", "clip": "overflow-clip"
    };
    const CURSOR_MAP = {
      "pointer": "cursor-pointer", "not-allowed": "cursor-not-allowed",
      "text": "cursor-text", "move": "cursor-move", "grab": "cursor-grab", "wait": "cursor-wait"
    };

    // Layout & Positioning
    if (styles["display"] && DISPLAY_MAP[styles["display"]]) push(DISPLAY_MAP[styles["display"]]);
    if (styles["position"] && ["relative", "absolute", "fixed", "sticky"].includes(styles["position"])) {
      push(styles["position"]);
    }
    for (const side of ["top", "right", "bottom", "left"]) {
      if (styles[side]) push(mapSpacing(side, styles[side], exactMode));
    }
    if (styles["z-index"]) {
      const z = styles["z-index"];
      if (["0", "10", "20", "30", "40", "50"].includes(z)) push(`z-${z}`);
      else push(`z-[${z}]`);
    }

    // Flex / Grid
    if (styles["flex-direction"] && FLEX_DIR_MAP[styles["flex-direction"]]) push(FLEX_DIR_MAP[styles["flex-direction"]]);
    if (styles["flex-wrap"] && FLEX_WRAP_MAP[styles["flex-wrap"]]) push(FLEX_WRAP_MAP[styles["flex-wrap"]]);
    if (styles["justify-content"] && JUSTIFY_MAP[styles["justify-content"]]) push(JUSTIFY_MAP[styles["justify-content"]]);
    if (styles["align-items"] && ALIGN_MAP[styles["align-items"]]) push(ALIGN_MAP[styles["align-items"]]);
    if (styles["align-self"] && ALIGN_SELF_MAP[styles["align-self"]]) push(ALIGN_SELF_MAP[styles["align-self"]]);
    if (styles["flex-grow"] === "1") push("grow");
    if (styles["flex-shrink"] === "0") push("shrink-0");

    if (styles["gap"]) {
      const gapParts = styles["gap"].split(/\s+/);
      if (gapParts.length === 1) push(mapSpacing("gap", gapParts[0], exactMode));
      else {
        push(mapSpacing("gap-y", gapParts[0], exactMode));
        push(mapSpacing("gap-x", gapParts[1], exactMode));
      }
    }
    if (styles["grid-template-columns"]) {
      const raw = styles["grid-template-columns"].trim();
      const repMatch = raw.match(/^repeat\(\s*(\d+)\s*,/i);
      if (repMatch) {
        const cols = parseInt(repMatch[1], 10);
        if (cols >= 1 && cols <= 12) push(`grid-cols-${cols}`);
      } else if (!/^repeat\(/i.test(raw) && !raw.includes("(")) {
        const cols = raw.split(/\s+/).length;
        if (cols >= 1 && cols <= 12) push(`grid-cols-${cols}`);
      }
    }

    // Sizing
    if (styles["width"]) push(mapSpacing("w", styles["width"], exactMode));
    if (styles["height"]) push(mapSpacing("h", styles["height"], exactMode));
    if (styles["max-width"]) {
      const mwPx = parsePx(styles["max-width"]);
      let mapped = null;
      if (mwPx !== null && !exactMode) {
        for (const [spx, tok] of MAX_WIDTH_SCALE) {
          if (Math.abs(mwPx - spx) <= 2) { mapped = tok; break; }
        }
      }
      push(mapped || `max-w-[${styles["max-width"]}]`);
    }
    if (styles["min-width"]) push(mapSpacing("min-w", styles["min-width"], exactMode));
    if (styles["min-height"]) push(mapSpacing("min-h", styles["min-height"], exactMode));
    if (styles["max-height"]) push(mapSpacing("max-h", styles["max-height"], exactMode));

    if (styles["overflow"] && OVERFLOW_MAP[styles["overflow"]]) push(OVERFLOW_MAP[styles["overflow"]]);
    if (styles["overflow-x"] && OVERFLOW_MAP[styles["overflow-x"]]) push(`overflow-x-${styles["overflow-x"]}`);
    if (styles["overflow-y"] && OVERFLOW_MAP[styles["overflow-y"]]) push(`overflow-y-${styles["overflow-y"]}`);

    // Spacing
    if (styles["padding"]) mapBoxSpacing("p", styles["padding"], exactMode).forEach(push);
    if (styles["margin"]) mapBoxSpacing("m", styles["margin"], exactMode).forEach(push);

    // Typography
    if (styles["font-size"]) {
      const px = parsePx(styles["font-size"]);
      let mapped = null;
      if (px !== null && !exactMode) {
        for (const [spx, tok] of FONT_SIZE_SCALE) {
          if (Math.abs(px - spx) <= 0.6) { mapped = tok; break; }
        }
      }
      push(mapped || `text-[${styles["font-size"]}]`);
    }
    if (styles["font-weight"] && FONT_WEIGHT_MAP[styles["font-weight"]]) {
      push(FONT_WEIGHT_MAP[styles["font-weight"]]);
    }
    if (styles["font-style"] === "italic") push("italic");
    if (styles["line-height"]) {
      const lhPx = parsePx(styles["line-height"]);
      const fsPx = parsePx(styles["font-size"]);
      if (lhPx !== null && fsPx) {
        const ratio = lhPx / fsPx;
        if (Math.abs(ratio - 1) <= 0.06) push("leading-none");
        else if (Math.abs(ratio - 1.25) <= 0.06) push("leading-tight");
        else if (Math.abs(ratio - 1.375) <= 0.06) push("leading-snug");
        else if (Math.abs(ratio - 1.5) <= 0.06) push("leading-normal");
        else if (Math.abs(ratio - 1.625) <= 0.06) push("leading-relaxed");
        else if (Math.abs(ratio - 2) <= 0.08) push("leading-loose");
        else push(`leading-[${Math.round(lhPx)}px]`);
      } else {
        push(`leading-[${styles["line-height"]}]`);
      }
    }
    if (styles["letter-spacing"]) {
      const lsPx = parsePx(styles["letter-spacing"]);
      if (lsPx !== null) {
        if (lsPx <= -0.5) push("tracking-tight");
        else if (lsPx >= 0.8) push("tracking-wider");
        else if (lsPx >= 0.3) push("tracking-wide");
        else push(`tracking-[${styles["letter-spacing"]}]`);
      }
    }
    if (styles["text-align"] && TEXT_ALIGN_MAP[styles["text-align"]]) push(TEXT_ALIGN_MAP[styles["text-align"]]);
    if (styles["text-transform"] && TEXT_TRANSFORM_MAP[styles["text-transform"]]) push(TEXT_TRANSFORM_MAP[styles["text-transform"]]);
    if (styles["text-decoration"] && TEXT_DECORATION_MAP[styles["text-decoration"]]) push(TEXT_DECORATION_MAP[styles["text-decoration"]]);
    if (styles["white-space"] === "nowrap") push("whitespace-nowrap");
    if (styles["white-space"] === "pre-wrap") push("whitespace-pre-wrap");
    if (styles["color"]) push(mapColor("text", styles["color"], exactMode));

    // Background
    if (styles["background-color"]) push(mapColor("bg", styles["background-color"], exactMode));
    if (styles["background-size"] === "cover") push("bg-cover");
    else if (styles["background-size"] === "contain") push("bg-contain");

    // Borders & Radius
    if (styles["border"]) mapBorder("", styles["border"], exactMode).forEach(push);
    if (styles["border-top"]) mapBorder("t", styles["border-top"], exactMode).forEach(push);
    if (styles["border-right"]) mapBorder("r", styles["border-right"], exactMode).forEach(push);
    if (styles["border-bottom"]) mapBorder("b", styles["border-bottom"], exactMode).forEach(push);
    if (styles["border-left"]) mapBorder("l", styles["border-left"], exactMode).forEach(push);
    if (styles["border-radius"]) push(mapBorderRadius(styles["border-radius"], exactMode));

    // Visual polish
    if (styles["box-shadow"]) push(mapShadow(styles["box-shadow"]));
    if (styles["opacity"]) {
      const op = Math.round(parseFloat(styles["opacity"]) * 100);
      if (op < 100) {
        const snap = Math.round(op / 5) * 5;
        push(`opacity-${snap}`);
      }
    }
    if (styles["backdrop-filter"] && styles["backdrop-filter"].includes("blur")) {
      push("backdrop-blur-md");
    }
    if (styles["cursor"] && CURSOR_MAP[styles["cursor"]]) push(CURSOR_MAP[styles["cursor"]]);
    if (styles["transition-duration"]) {
      const ms = styles["transition-duration"].endsWith("ms")
        ? parseFloat(styles["transition-duration"])
        : parseFloat(styles["transition-duration"]) * 1000;
      if (ms > 0) {
        push("transition");
        if ([75, 100, 150, 200, 300, 500, 700, 1000].includes(Math.round(ms))) {
          push(`duration-${Math.round(ms)}`);
        }
      }
    }

    return classes;
  }

  function escapeAttr(str) {
    return String(str).replace(/&/g, "&amp;").replace(/"/g, "&quot;");
  }

  function serializeElementWithTailwind(el, options = {}, depth = 0) {
    const jsx = Boolean(options.jsx);
    const maxDepth = options.maxDepth ?? 4;
    const indent = "  ".repeat(depth);

    if (!el || el.nodeType !== 1) return "";
    const tag = el.tagName.toLowerCase();
    if (tag === "script" || tag === "style" || tag === "noscript") return "";

    const extracted = ExtractorLib.extractFromElement(el, { includeDimensions: false });
    const twClasses = extracted ? cssToTailwind(extracted.styles, options) : [];
    const attrName = jsx ? "className" : "class";
    const attrs = [];
    if (twClasses.length) attrs.push(`${attrName}="${escapeAttr(twClasses.join(" "))}"`);

    // Preserve useful semantic attributes
    for (const a of ["href", "src", "alt", "type", "placeholder", "aria-label"]) {
      const val = el.getAttribute(a);
      if (val) attrs.push(`${a}="${escapeAttr(val)}"`);
    }

    const attrStr = attrs.length ? " " + attrs.join(" ") : "";
    const voidTags = new Set(["img", "input", "br", "hr", "meta", "link"]);
    if (voidTags.has(tag)) {
      return `${indent}<${tag}${attrStr}${jsx ? " /" : ""}>`;
    }

    if (tag === "svg") {
      return `${indent}<svg${attrStr}><!-- SVG icon --></svg>`;
    }

    const childNodes = Array.from(el.childNodes);
    const elementChildren = childNodes.filter((n) => n.nodeType === 1 && !["SCRIPT", "STYLE"].includes(n.tagName));
    const textContent = childNodes
      .filter((n) => n.nodeType === 3)
      .map((n) => n.textContent.trim())
      .filter(Boolean)
      .join(" ");

    if (elementChildren.length === 0 || depth >= maxDepth) {
      const inner = (el.textContent || "").trim().replace(/\s+/g, " ").slice(0, 120);
      return `${indent}<${tag}${attrStr}>${inner}</${tag}>`;
    }

    const renderedChildren = [];
    if (textContent) renderedChildren.push(`${indent}  ${textContent}`);
    for (const child of elementChildren.slice(0, 20)) {
      const serialized = serializeElementWithTailwind(child, options, depth + 1);
      if (serialized) renderedChildren.push(serialized);
    }

    return `${indent}<${tag}${attrStr}>\n${renderedChildren.join("\n")}\n${indent}</${tag}>`;
  }

  function convertHtmlStringToJsx(html) {
    return html
      .replace(/\bclass=/g, "className=")
      .replace(/\bfor=/g, "htmlFor=")
      .replace(/\btabindex=/gi, "tabIndex=")
      .replace(/\bviewbox=/gi, "viewBox=")
      .replace(/<(img|input|br|hr)([^>]*?)(?<!\/)>/gi, "<$1$2 />");
  }

  const TailwindLib = {
    cssToTailwind,
    serializeElementWithTailwind,
    convertHtmlStringToJsx,
    mapSpacing,
    mapColor
  };

  root.CSSLoom = root.CSSLoom || {};
  root.CSSLoom.Tailwind = TailwindLib;
  if (typeof module !== "undefined" && module.exports) {
    module.exports = TailwindLib;
  }
})(typeof globalThis !== "undefined" ? globalThis : self);
