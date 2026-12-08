// Rebuilds the open-source block in README.md and assets/oss-stats.svg from
// pull requests merged into other people's public repositories.
//
//   GITHUB_TOKEN=… node scripts/update-oss.mjs
//
// GitHub refuses user-qualified searches without a token, so one is required.
// Privacy: only public repos are listed. The search asks for is:public, every
// repo is then looked up and kept only if GitHub reports it as public, and
// repos owned by USER are dropped. To hide more, set OSS_EXCLUDE (a repository
// variable, not a file in this repo) to a comma-separated list of owners or
// owner/repo names.
import { readFileSync, writeFileSync } from 'node:fs';
import { fileURLToPath } from 'node:url';
import {
  C, MONO, ADVANCE, chamfer, cornerAccents, mono, glowFilter, scanlines, REDUCED_MOTION, svgOpen,
} from './theme.mjs';

const USER = 'imssurya';
const SINCE = '2026-12-01';
const LIST_LIMIT = 8;
const START = '<!-- OSS-PRS:START -->';
const END = '<!-- OSS-PRS:END -->';

const token = process.env.GITHUB_TOKEN;
if (!token) {
  console.error('GITHUB_TOKEN is not set. GitHub only allows author: searches with a token.');
  process.exit(1);
}
const exclude = new Set(
  (process.env.OSS_EXCLUDE || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
);

async function gh(path) {
  const res = await fetch(`https://api.github.com${path}`, {
    headers: {
      authorization: `Bearer ${token}`,
      accept: 'application/vnd.github+json',
      'x-github-api-version': '2022-11-28',
      'user-agent': 'profile-readme-oss-log',
    },
  });
  if (!res.ok) {
    const err = new Error(`GitHub API ${res.status} for ${path}`);
    err.status = res.status;
    throw err;
  }
  return res.json();
}

async function pool(items, size, fn) {
  const results = new Array(items.length);
  let next = 0;
  const worker = async () => {
    while (next < items.length) {
      const i = next++;
      results[i] = await fn(items[i], i);
    }
  };
  await Promise.all(Array.from({ length: Math.min(size, items.length) }, worker));
  return results;
}

// ── Fetch ───────────────────────────────────────────────────────────────────
const query = `author:${USER} type:pr is:merged is:public -user:${USER} merged:>=${SINCE}`;
const found = [];
for (let page = 1; page <= 10; page++) {
  const res = await gh(`/search/issues?q=${encodeURIComponent(query)}&per_page=100&page=${page}`);
  found.push(...res.items);
  if (res.items.length < 100) break;
}

let prs = found
  .filter((it) => it.pull_request?.merged_at)
  .map((it) => {
    const repo = it.repository_url.split('/repos/')[1];
    return { repo, owner: repo.split('/')[0], number: it.number, title: it.title, url: it.html_url, mergedAt: it.pull_request.merged_at };
  })
  .filter((p) => p.owner.toLowerCase() !== USER)
  .filter((p) => !exclude.has(p.owner.toLowerCase()) && !exclude.has(p.repo.toLowerCase()));

// Second check: keep only repos GitHub itself reports as public.
const repos = [...new Set(prs.map((p) => p.repo))];
const isPublic = new Map(await pool(repos, 6, async (repo) => {
  try {
    const r = await gh(`/repos/${repo}`);
    return [repo, r.private === false && r.visibility === 'public'];
  } catch {
    return [repo, false];
  }
}));
prs = prs.filter((p) => isPublic.get(p.repo));

await pool(prs, 6, async (p) => {
  try {
    const d = await gh(`/repos/${p.repo}/pulls/${p.number}`);
    p.lines = (d.additions || 0) + (d.deletions || 0);
  } catch {
    p.lines = 0;
  }
});

prs.sort((a, b) => a.mergedAt.localeCompare(b.mergedAt) || a.url.localeCompare(b.url));
const projectCount = new Set(prs.map((p) => p.repo)).size;
const plural = (n, one, many) => `${n} ${n === 1 ? one : many}`;
const headline = `${plural(prs.length, 'pull request', 'pull requests')} merged into ${plural(projectCount, 'open-source project', 'open-source projects')}`;

// ── oss-stats.svg: one bar per merged PR, height = lines changed (log) ─────
function statsSvg() {
  const W = 880, H = 196, CUT = 18;
  const left = 48, right = W - 48, base = 146, maxH = 56;
  const n = Math.max(prs.length, 1);
  const step = (right - left) / n;
  const bw = Math.max(2, Math.min(16, step * 0.6));
  const stagger = Math.min(0.04, 1.2 / n);
  const bars = prs.map((p, i) => {
    const h = 6 + maxH * Math.min(1, Math.log10(p.lines + 1) / 4);
    const x = left + step * (i + 0.5) - bw / 2;
    const f = (v) => Math.round(v * 100) / 100;
    return `<rect class="bar" style="animation-delay:${f(0.2 + i * stagger)}s" x="${f(x)}" y="${f(base - h)}" width="${f(bw)}" height="${f(h)}" fill="url(#bg)"/>` +
      `<rect x="${f(x)}" y="${base + 2}" width="${f(bw)}" height="${f(h * 0.32)}" fill="url(#rg)"/>`;
  }).join('');

  // Headline with the two numbers lit up.
  const size = 19;
  const [a, rest] = [String(prs.length), headline.slice(String(prs.length).length)];
  const mid = rest.indexOf(String(projectCount), rest.indexOf('into'));
  const tl = (headline.length * ADVANCE * size).toFixed(1);
  const head = `<text x="${left}" y="56" font-size="${size}" fill="${C.text}" textLength="${tl}">` +
    `<tspan fill="${C.cyan}" font-weight="700">${a}</tspan>${rest.slice(0, mid)}` +
    `<tspan fill="${C.cyan}" font-weight="700">${projectCount}</tspan>${rest.slice(mid + String(projectCount).length)}</text>`;

  const caption = 'One bar per merged pull request, oldest on the left. Height shows lines changed (log scale).';
  const css = `text{font-family:${MONO}}
    .bar{transform-box:fill-box;transform-origin:50% 100%;animation:rise .6s cubic-bezier(.2,.8,.2,1) backwards}
    @keyframes rise{from{transform:scaleY(0)}}
    ${REDUCED_MOTION}`;
  return `${svgOpen(W, H, `${headline} since December 2026. ${caption}`)}<style>${css}</style><defs>
    ${glowFilter('g', 3)}${scanlines('scan')}
    <clipPath id="fc"><path d="${chamfer(1, 1, W - 2, H - 2, CUT)}"/></clipPath>
    <linearGradient id="bg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.cyan}"/><stop offset="1" stop-color="${C.magenta}"/></linearGradient>
    <linearGradient id="rg" x1="0" y1="0" x2="0" y2="1"><stop offset="0" stop-color="${C.magenta}" stop-opacity=".35"/><stop offset="1" stop-color="${C.magenta}" stop-opacity="0"/></linearGradient>
  </defs>
  <path d="${chamfer(1, 1, W - 2, H - 2, CUT)}" fill="${C.bg}" stroke="${C.line}" stroke-width="1.5"/>
  <g fill="none" stroke-width="2.5" stroke-linecap="square">${cornerAccents(1, 1, W - 2, H - 2, CUT, C.cyan, C.magenta)}</g>
  ${head}
  <g filter="url(#g)">${bars}</g>
  <rect x="${left}" y="${base}" width="${right - left}" height="1.5" fill="${C.violet}" opacity=".7"/>
  ${mono(caption, left, H - 18, 12, `fill="${C.muted}"`)}
  <rect width="${W}" height="${H}" fill="url(#scan)" clip-path="url(#fc)" opacity=".4"/>
</svg>
`.replace(/\n\s*/g, '') + '\n';
}

// ── README block ────────────────────────────────────────────────────────────
const md = (s) => s.replace(/[\\`*_[\]<>|~]/g, '\\$&');
const latest = [...prs].reverse().slice(0, LIST_LIMIT);
const alt = `${headline} since December 2026. One bar per pull request; bar height shows lines changed.`;
const block = [
  START,
  `<img src="assets/oss-stats.svg" width="100%" alt="${alt}">`,
  '',
  'Latest merged:',
  '',
  ...latest.map((p) => `- [${p.repo}#${p.number}](${p.url}) ${md(p.title)}`),
  '',
  `[All of them on GitHub](https://github.com/search?q=${encodeURIComponent(query)}&type=pullrequests)`,
  END,
].join('\n');

const root = fileURLToPath(new URL('../', import.meta.url));
const readmePath = root + 'README.md';
const svgPath = root + 'assets/oss-stats.svg';
const readme = readFileSync(readmePath, 'utf8');
const s = readme.indexOf(START), e = readme.indexOf(END);
if (s === -1 || e === -1) throw new Error(`README.md needs ${START} and ${END} markers`);
const nextReadme = readme.slice(0, s) + block + readme.slice(e + END.length);
const nextSvg = statsSvg();
let prevSvg = '';
try { prevSvg = readFileSync(svgPath, 'utf8'); } catch {}

if (nextReadme === readme && nextSvg === prevSvg) {
  console.log(`No change: ${headline}.`);
} else {
  writeFileSync(readmePath, nextReadme);
  writeFileSync(svgPath, nextSvg);
  console.log(`Updated: ${headline}.`);
}
