// Builds the static art in assets/: header, stack panel, project cards, footer.
// Run: node scripts/build-art.mjs
import { writeFileSync, mkdirSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  C, MONO, ADVANCE, esc, chamfer, cornerAccents, mono, monoWidth,
  glowFilter, scanlines, REDUCED_MOTION, svgOpen,
} from './theme.mjs';

const out = (name, svg) => {
  const dir = fileURLToPath(new URL('../assets/', import.meta.url));
  mkdirSync(dir, { recursive: true });
  writeFileSync(dir + name, svg.replace(/\n\s*/g, '') + '\n');
  console.log(`assets/${name}  ${(Buffer.byteLength(svg) / 1024).toFixed(1)} KB`);
};
const r = (n) => Math.round(n * 100) / 100;

// ── Copy (edit these) ───────────────────────────────────────────────────────
const NAME = 'SURYAPRAKASH';
const TAGLINE = [
  '> mobile app developer. react native, expo, flutter.',
  '> writes the lint rules that keep apps accessible.',
];
const STACK = [
  ['mobile', ['React Native', 'Expo', 'Flutter', 'Dart']],
  ['language', ['TypeScript', 'JavaScript']],
  ['backend', ['Firebase', 'Supabase', 'Cloudflare Workers', 'Node.js']],
  ['tooling', ['ESLint', 'Oxlint', 'Jest']],
];
const PROJECTS = [
  {
    file: 'project-native-a11y.svg',
    title: 'eslint-plugin-native-a11y',
    lines: ['Accessibility lint rules for React', 'Native and Expo. Drop-in successor to', 'eslint-plugin-react-native-a11y.'],
    tags: ['TypeScript', 'ESLint 8–10', 'Oxlint', 'WCAG'],
    accent: C.magenta,
  },
  {
    file: 'project-aftercheck.svg',
    title: 'aftercheck',
    lines: ['Agent follow-ups for shipped changes,', 'kept in the repo and actually checked.', 'CLI, MCP server and a daily Action.'],
    tags: ['TypeScript', 'CLI', 'MCP', 'GitHub Actions'],
    accent: C.cyan,
  },
];
const FOOTER = 'Built from plain SVG files in this repo. No trackers, no third-party widgets.';

// ── Neon-tube letterforms ───────────────────────────────────────────────────
// Each glyph is drawn as strokes in a 40×56 box, with 45° cuts instead of curves.
const GLYPHS = {
  S: ['M40 0H8L0 8V22L6 28H34L40 34V48L32 56H0'],
  U: ['M0 0V48L8 56H32L40 48V0'],
  R: ['M0 56V0H32L40 8V20L32 28H0', 'M22 28L40 56'],
  Y: ['M0 0L20 26L40 0', 'M20 26V56'],
  A: ['M0 56V14L14 0H26L40 14V56', 'M0 34H40'],
  P: ['M0 56V0H32L40 8V20L32 28H0'],
  K: ['M0 0V56', 'M40 0L0 32', 'M14 21L40 56'],
  H: ['M0 0V56', 'M40 0V56', 'M0 28H40'],
};
const GW = 40, GH = 56, GAP = 16;

function word(x0, y0, pathAttrs = () => '') {
  return [...NAME].map((ch, i) => {
    const segs = GLYPHS[ch];
    if (!segs) throw new Error(`No glyph for "${ch}"`);
    const paths = segs.map((d) => `<path d="${d}" ${pathAttrs(i)}/>`).join('');
    return `<g transform="translate(${x0 + i * (GW + GAP)} ${y0})">${paths}</g>`;
  }).join('');
}

// Perspective floor: rays from a vanishing point and lines that bunch up toward the horizon.
function floor(w, horizon, bottom, { cls = '', rows = 7 } = {}) {
  const depth = bottom - horizon;
  const vx = w / 2;
  let s = '';
  for (let i = -12; i <= 12; i++) {
    const t0 = 0.04;
    s += `<line x1="${r(vx + i * 95 * t0)}" y1="${r(horizon + depth * t0)}" x2="${vx + i * 95}" y2="${bottom}"/>`;
  }
  for (let k = 1; k <= rows; k++) {
    const y = r(horizon + depth * (k / rows) ** 2);
    s += `<line${cls ? ` class="${cls}"` : ''} x1="0" y1="${y}" x2="${w}" y2="${y}"/>`;
  }
  return s;
}

function frame(w, h, c, a = C.magenta, b = C.cyan) {
  return `<path d="${chamfer(1, 1, w - 2, h - 2, c)}" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>` +
    `<g fill="none" stroke-width="2.5" stroke-linecap="square">${cornerAccents(1, 1, w - 2, h - 2, c, a, b)}</g>`;
}

// ── header.svg ──────────────────────────────────────────────────────────────
function header() {
  const W = 880, H = 300, CUT = 22;
  const nameW = NAME.length * GW + (NAME.length - 1) * GAP;
  const nx = (W - nameW) / 2, ny = 58;
  const horizon = 236;

  const size = 16, cell = size * ADVANCE, dt = 0.034;
  const t1 = 1.9;
  const d1 = TAGLINE[0].length * dt;
  const t2 = t1 + d1 + 0.35;
  const d2 = TAGLINE[1].length * dt;
  const lineY = [180, 208];

  const typed = (str, y, t0) => {
    const spans = [...str].map((ch, i) => {
      if (ch === ' ') return '';
      const fill = i === 0 ? ` fill="${C.magenta}"` : '';
      return `<tspan x="${r(nx + i * cell)}" class="ch" style="animation-delay:${r(t0 + (i + 1) * dt)}s"${fill}>${esc(ch)}</tspan>`;
    }).join('');
    return `<text y="${y}" font-size="${size}" fill="${C.text}">${spans}</text>`;
  };

  const css = `
    text{font-family:${MONO}}
    .seg{stroke-dasharray:1 2;stroke-dashoffset:0;animation:trace .55s cubic-bezier(.6,0,.3,1) backwards}
    @keyframes trace{from{stroke-dashoffset:1}}
    .ign{animation:ignite .75s steps(1,end) 1.3s backwards}
    @keyframes ignite{0%{opacity:0}12%{opacity:.9}20%{opacity:.1}34%{opacity:1}42%{opacity:.3}55%{opacity:1}}
    .gl{opacity:0;animation:glitch 6.5s steps(1,end) 2.9s infinite}
    .gl2{animation-name:glitch2}
    @keyframes glitch{0%{opacity:.95;transform:translate(-6px,1px)}1.4%{transform:translate(5px,-2px)}2.8%{transform:translate(-3px,0)}4%{opacity:0;transform:none}}
    @keyframes glitch2{0%{opacity:.9;transform:translate(6px,-1px)}1.4%{transform:translate(-4px,2px)}2.8%{transform:translate(2px,0)}4%{opacity:0;transform:none}}
    .core{transform-box:fill-box;transform-origin:50% 50%;animation:shake 6.5s steps(1,end) 2.9s infinite}
    @keyframes shake{0%{transform:translateX(3px) skewX(-7deg)}1.4%{transform:translateX(-2px) skewX(3deg)}2.8%{transform:none}}
    .ul{transform-box:fill-box;transform-origin:0 50%;animation:grow .8s cubic-bezier(.2,.7,.2,1) 1.45s backwards}
    @keyframes grow{from{transform:scaleX(0)}}
    .ch{animation:hide .01s backwards}
    @keyframes hide{from,to{fill-opacity:0}}
    .c1{opacity:0;animation:mv1 ${r(d1)}s steps(${TAGLINE[0].length}) ${t1}s,show ${r(d1 + 0.3)}s ${t1}s}
    @keyframes mv1{to{transform:translateX(${r(TAGLINE[0].length * cell)}px)}}
    @keyframes show{from,to{opacity:1}}
    .c2{animation:hide .01s ${r(t2)}s backwards}
    .c2r{animation:mv2 ${r(d2)}s steps(${TAGLINE[1].length}) ${r(t2)}s backwards,blink 1.1s steps(1,end) ${r(t2 + d2 + 0.25)}s infinite}
    @keyframes mv2{from{transform:translateX(-${r(TAGLINE[1].length * cell)}px)}}
    @keyframes blink{50%{opacity:0}}
    ${REDUCED_MOTION}`;

  const coreDelay = (i) => `pathLength="1" class="seg" style="animation-delay:${r(0.15 + i * 0.07)}s"`;
  const label = `Suryaprakash: mobile app developer working in React Native, Expo and Flutter, who writes the lint rules that keep apps accessible.`;

  return `${svgOpen(W, H, label)}
  <style>${css}</style>
  <defs>
    <clipPath id="fc"><path d="${chamfer(1, 1, W - 2, H - 2, CUT)}"/></clipPath>
    <clipPath id="bandA"><rect x="0" y="${ny - 4}" width="${W}" height="15"/><rect x="0" y="${ny + 33}" width="${W}" height="7"/></clipPath>
    <clipPath id="bandB"><rect x="0" y="${ny + 14}" width="${W}" height="11"/><rect x="0" y="${ny + 44}" width="${W}" height="16"/></clipPath>
    ${glowFilter('gWide', 9)}${glowFilter('gTight', 2.5)}
    ${scanlines('scan')}
    <linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="${horizon}" x2="0" y2="${H}">
      <stop offset="0" stop-color="${C.violet}" stop-opacity="0"/><stop offset="1" stop-color="${C.violet}" stop-opacity=".6"/>
    </linearGradient>
    <radialGradient id="sky" cx=".5" cy="1" r=".75">
      <stop offset="0" stop-color="${C.magenta}" stop-opacity=".22"/><stop offset="1" stop-color="${C.magenta}" stop-opacity="0"/>
    </radialGradient>
    <linearGradient id="ulg" x1="0" x2="1"><stop offset="0" stop-color="${C.magenta}"/><stop offset=".55" stop-color="${C.violet}"/><stop offset="1" stop-color="${C.cyan}"/></linearGradient>
    <linearGradient id="hz" x1="0" x2="1"><stop offset="0" stop-color="${C.magenta}" stop-opacity="0"/><stop offset=".5" stop-color="${C.magenta}" stop-opacity=".8"/><stop offset="1" stop-color="${C.magenta}" stop-opacity="0"/></linearGradient>
  </defs>
  ${frame(W, H, CUT)}
  <g clip-path="url(#fc)">
    <rect x="0" y="${horizon - 90}" width="${W}" height="90" fill="url(#sky)"/>
    <g stroke="url(#fade)" stroke-width="1">${floor(W, horizon, H)}</g>
    <rect x="40" y="${horizon - 0.75}" width="${W - 80}" height="1.5" fill="url(#hz)"/>
  </g>
  <g fill="none" stroke-linecap="square" stroke-linejoin="miter">
    <g class="ign" stroke="${C.magenta}" stroke-width="7" opacity=".55" filter="url(#gWide)">${word(nx, ny)}</g>
    <g class="ign" stroke="${C.magenta}" stroke-width="4.5" filter="url(#gTight)">${word(nx, ny)}</g>
    <g class="gl" clip-path="url(#bandA)" stroke="${C.cyan}" stroke-width="3">${word(nx, ny)}</g>
    <g class="gl gl2" clip-path="url(#bandB)" stroke="#b98cff" stroke-width="3">${word(nx, ny)}</g>
    <g class="core" stroke="#ffe8fb" stroke-width="2.4">${word(nx, ny, coreDelay)}</g>
  </g>
  <rect class="ul" x="${nx}" y="139" width="${nameW}" height="2" fill="url(#ulg)"/>
  <rect x="${nx - 8}" y="137" width="5" height="6" fill="${C.magenta}"/><rect x="${nx + nameW + 3}" y="137" width="5" height="6" fill="${C.cyan}"/>
  ${typed(TAGLINE[0], lineY[0], t1)}
  ${typed(TAGLINE[1], lineY[1], t2)}
  <rect class="c1" x="${nx}" y="${lineY[0] - 14}" width="${r(cell * 0.9)}" height="18" fill="${C.cyan}"/>
  <g class="c2"><rect class="c2r" x="${r(nx + TAGLINE[1].length * cell)}" y="${lineY[1] - 14}" width="${r(cell * 0.9)}" height="18" fill="${C.cyan}"/></g>
  <rect width="${W}" height="${H}" fill="url(#scan)" clip-path="url(#fc)" opacity=".55"/>
</svg>`;
}

// ── stack.svg ───────────────────────────────────────────────────────────────
function stack() {
  const W = 880, CUT = 18, rowH = 50, top = 48;
  const H = top + (STACK.length - 1) * rowH + 46;
  const labelX = 48, chipX = 184, chipH = 32, size = 15, gap = 12;
  const rowColor = [C.magenta, C.cyan, C.magenta, C.cyan];
  let n = 0;
  const rows = STACK.map(([label, items], ri) => {
    const cy = top + ri * rowH;
    let x = chipX;
    const chips = items.map((item) => {
      const w = r(monoWidth(item, size) + 30);
      const col = rowColor[ri % rowColor.length];
      const g = `<g class="chip" style="animation-delay:${r(0.25 + n++ * 0.06)}s">` +
        `<path d="${chamfer(x, cy - chipH / 2, w, chipH, 7)}" fill="${col}" fill-opacity=".07" stroke="${col}" stroke-opacity=".75" stroke-width="1.25"/>` +
        mono(item, r(x + 15), cy + 5, size, `fill="${C.text}"`) + `</g>`;
      x += w + gap;
      return g;
    }).join('');
    return mono(label, labelX, cy + 5, 14, `fill="${C.muted}"`) + chips;
  }).join('');
  const css = `text{font-family:${MONO}}
    .chip{animation:on .5s steps(1,end) backwards}
    @keyframes on{0%{opacity:0}30%{opacity:.85}45%{opacity:.15}60%{opacity:1}}
    ${REDUCED_MOTION}`;
  const label = `Stack. Mobile: ${STACK[0][1].join(', ')}. Language: ${STACK[1][1].join(', ')}. Backend: ${STACK[2][1].join(', ')}. Tooling: ${STACK[3][1].join(', ')}.`;
  return `${svgOpen(W, H, label)}<style>${css}</style><defs>${scanlines('scan')}<clipPath id="fc"><path d="${chamfer(1, 1, W - 2, H - 2, CUT)}"/></clipPath></defs>
  ${frame(W, H, CUT)}
  <line x1="158" y1="24" x2="158" y2="${H - 24}" stroke="${C.line}" stroke-width="1.5"/>
  ${rows}
  <rect width="${W}" height="${H}" fill="url(#scan)" clip-path="url(#fc)" opacity=".4"/>
</svg>`;
}

// ── project cards ───────────────────────────────────────────────────────────
function card({ title, lines, tags, accent }) {
  const W = 430, H = 214, CUT = 16, pad = 28;
  const other = accent === C.magenta ? C.cyan : C.magenta;
  let tx = pad;
  const tagY = H - 46, tagH = 26, tagSize = 12;
  const tagEls = tags.map((t) => {
    const w = r(monoWidth(t, tagSize) + 20);
    const el = `<path d="${chamfer(tx, tagY, w, tagH, 5)}" fill="none" stroke="${C.violet}" stroke-width="1.25"/>` +
      mono(t, r(tx + 10), tagY + 17, tagSize, `fill="${C.muted}"`);
    tx += w + 8;
    return el;
  }).join('');
  if (tx - 8 > W - pad) throw new Error(`Tags overflow the "${title}" card`);
  const titleSize = Math.min(20, (W - 2 * pad) / (title.length * ADVANCE));
  const label = `${title}: ${lines.join(' ')} Tags: ${tags.join(', ')}.`;
  return `${svgOpen(W, H, label)}<style>text{font-family:${MONO}}</style><defs>${glowFilter('g', 3)}${scanlines('scan')}<clipPath id="fc"><path d="${chamfer(1, 1, W - 2, H - 2, CUT)}"/></clipPath></defs>
  ${frame(W, H, CUT, accent, other)}
  ${mono(title, pad, 54, r(titleSize), `fill="${accent}" font-weight="700" filter="url(#g)"`)}
  <rect x="${pad}" y="68" width="36" height="2" fill="${accent}"/>
  ${lines.map((l, i) => mono(l, pad, 100 + i * 23, 15, `fill="${C.text}" fill-opacity=".9"`)).join('')}
  ${tagEls}
  <rect width="${W}" height="${H}" fill="url(#scan)" clip-path="url(#fc)" opacity=".4"/>
</svg>`;
}

// ── footer.svg ──────────────────────────────────────────────────────────────
function footer() {
  const W = 880, H = 132, CUT = 16, horizon = 64;
  const depth = H - horizon;
  const moving = Array.from({ length: 6 }, (_, k) =>
    `<line class="fl" x1="0" y1="${horizon}" x2="${W}" y2="${horizon}" style="animation-delay:-${r((k * 4) / 6)}s"/>`).join('');
  const css = `text{font-family:${MONO}}
    .fs{display:none}
    .fl{animation:run 4s cubic-bezier(.55,0,1,.6) infinite}
    @keyframes run{from{transform:translateY(0);opacity:0}20%{opacity:.6}to{transform:translateY(${depth}px);opacity:1}}
    @media (prefers-reduced-motion:reduce){.fs{display:inline}.fl{display:none}}
    ${REDUCED_MOTION}`;
  return `${svgOpen(W, H, FOOTER)}<style>${css}</style><defs>${scanlines('scan')}
    <clipPath id="fc"><path d="${chamfer(1, 1, W - 2, H - 2, CUT)}"/></clipPath>
    <linearGradient id="fade" gradientUnits="userSpaceOnUse" x1="0" y1="${horizon}" x2="0" y2="${H}">
      <stop offset="0" stop-color="${C.violet}" stop-opacity="0"/><stop offset="1" stop-color="${C.violet}" stop-opacity=".7"/>
    </linearGradient>
    <linearGradient id="hz" x1="0" x2="1"><stop offset="0" stop-color="${C.cyan}" stop-opacity="0"/><stop offset=".5" stop-color="${C.cyan}" stop-opacity=".7"/><stop offset="1" stop-color="${C.cyan}" stop-opacity="0"/></linearGradient>
  </defs>
  ${frame(W, H, CUT, C.cyan, C.magenta)}
  ${mono(FOOTER, r((W - monoWidth(FOOTER, 14)) / 2), 40, 14, `fill="${C.muted}"`)}
  <g clip-path="url(#fc)" stroke="url(#fade)" stroke-width="1">
    ${floor(W, horizon, H, { cls: 'fs', rows: 5 })}
    ${moving}
  </g>
  <rect x="40" y="${horizon - 0.75}" width="${W - 80}" height="1.5" fill="url(#hz)"/>
  <rect width="${W}" height="${H}" fill="url(#scan)" clip-path="url(#fc)" opacity=".4"/>
</svg>`;
}

out('header.svg', header());
out('stack.svg', stack());
for (const p of PROJECTS) out(p.file, card(p));
out('footer.svg', footer());
