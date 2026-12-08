// Shared look for every SVG in assets/. Change a colour here, then run
// `node scripts/build-art.mjs` and `node scripts/update-oss.mjs`.

export const C = {
  bg: '#0d0221',
  panel: '#150734',
  line: '#2a1250',
  magenta: '#ff2bd6',
  cyan: '#00f0ff',
  violet: '#7b2ff7',
  text: '#e6e6ff',
  muted: '#9a8fc7',
};

// Web fonts can't load inside an SVG shown through <img>, so every text uses
// the system monospace stack. Monospace advance is ~0.6em in all of these.
export const MONO = "ui-monospace,'SF Mono',SFMono-Regular,Menlo,Consolas,'Liberation Mono',monospace";
export const ADVANCE = 0.6;

export const esc = (s) =>
  String(s).replace(/&/g, '&amp;').replace(/</g, '&lt;').replace(/>/g, '&gt;').replace(/"/g, '&quot;');

// Rectangle with the top-left and bottom-right corners cut at 45°.
export const chamfer = (x, y, w, h, c) =>
  `M${x + c} ${y}H${x + w}V${y + h - c}L${x + w - c} ${y + h}H${x}V${y + c}Z`;

// Neon accents that run along the two cut corners of a chamfered frame.
export const cornerAccents = (x, y, w, h, c, a, b) =>
  `<path d="M${x} ${y + c + 18}V${y + c}L${x + c} ${y}H${x + c + 38}" stroke="${a}"/>` +
  `<path d="M${x + w} ${y + h - c - 18}V${y + h - c}L${x + w - c} ${y + h}H${x + w - c - 38}" stroke="${b}"/>`;

// Fixed-width text: textLength pins the width so layout never depends on
// which monospace font the viewer's system picks.
export const mono = (str, x, y, size, attrs = '') =>
  `<text x="${x}" y="${y}" font-size="${size}" textLength="${(str.length * ADVANCE * size).toFixed(1)}" ${attrs}>${esc(str)}</text>`;

export const monoWidth = (str, size) => str.length * ADVANCE * size;

export const glowFilter = (id, blur) =>
  `<filter id="${id}" x="-20%" y="-60%" width="140%" height="220%">` +
  `<feGaussianBlur in="SourceGraphic" stdDeviation="${blur}" result="b"/>` +
  `<feMerge><feMergeNode in="b"/><feMergeNode in="SourceGraphic"/></feMerge></filter>`;

export const scanlines = (id) =>
  `<pattern id="${id}" width="4" height="4" patternUnits="userSpaceOnUse">` +
  `<rect width="4" height="1" fill="#000" opacity=".32"/></pattern>`;

// Every animation is decoration on top of a complete static frame.
export const REDUCED_MOTION = '@media (prefers-reduced-motion:reduce){*{animation:none!important}}';

export const svgOpen = (w, h, label) =>
  `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" role="img" aria-label="${esc(label)}">` +
  `<title>${esc(label)}</title>`;
