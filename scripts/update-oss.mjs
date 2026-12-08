// Rebuilds the open-source block in README.md and assets/oss-stats.svg from
// pull requests merged into other people's public repositories.
//
//   GITHUB_TOKEN=… node scripts/update-oss.mjs
//
// PRs are read from the user's GraphQL record, not from search: GitHub search
// refuses author:imssurya for everyone but the account owner.
// Privacy: only repos GitHub reports as PUBLIC are kept, and repos owned by
// USER are dropped. In Actions the token (OSS_TOKEN) has public-repo read
// access only, so private work isn't even visible to it. The built-in
// GITHUB_TOKEN won't do: GraphQL shows it only PRs in this repo. To hide more,
// set OSS_EXCLUDE (a repository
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
  console.error('GITHUB_TOKEN is not set. The GraphQL API needs a token.');
  process.exit(1);
}
const exclude = new Set(
  (process.env.OSS_EXCLUDE || '').split(',').map((s) => s.trim().toLowerCase()).filter(Boolean),
);

async function graphql(query, variables) {
  const res = await fetch('https://api.github.com/graphql', {
    method: 'POST',
    headers: {
      authorization: `Bearer ${token}`,
      'content-type': 'application/json',
      'user-agent': 'profile-readme-oss-log',
    },
    body: JSON.stringify({ query, variables }),
  });
  const body = await res.json().catch(() => ({}));
  if (!res.ok || body.errors) {
    throw new Error(`GitHub GraphQL ${res.status}: ${JSON.stringify(body.errors ?? body.message ?? '')}`);
  }
  return body.data;
}

// ── Fetch ───────────────────────────────────────────────────────────────────
const PRS_QUERY = `query($login: String!, $after: String) {
  user(login: $login) {
    pullRequests(first: 100, after: $after, states: MERGED, orderBy: {field: CREATED_AT, direction: DESC}) {
      pageInfo { hasNextPage endCursor }
      nodes {
        number title url createdAt mergedAt additions deletions
        repository { nameWithOwner isPrivate visibility owner { login } }
      }
    }
  }
}`;

// Newest first by creation. Stop once PRs were opened well before SINCE: a PR
// opened more than 180 days earlier and merged after SINCE is not worth paging for.
const stopBefore = new Date(Date.parse(SINCE) - 180 * 864e5).toISOString();
const found = [];
let after = null;
for (let page = 0; page < 15; page++) {
  const { user } = await graphql(PRS_QUERY, { login: USER, after });
  if (!user) throw new Error(`No GitHub user called ${USER}`);
  const { nodes, pageInfo } = user.pullRequests;
  found.push(...nodes);
  if (!pageInfo.hasNextPage || nodes.at(-1).createdAt < stopBefore) break;
  after = pageInfo.endCursor;
}

let prs = found
  .filter((n) => n.mergedAt && n.mergedAt >= SINCE)
  .filter((n) => n.repository.isPrivate === false && n.repository.visibility === 'PUBLIC')
  .map((n) => ({
    repo: n.repository.nameWithOwner,
    owner: n.repository.owner.login,
    number: n.number,
    title: n.title,
    url: n.url,
    mergedAt: n.mergedAt,
    lines: (n.additions || 0) + (n.deletions || 0),
  }))
  .filter((p) => p.owner.toLowerCase() !== USER)
  .filter((p) => !exclude.has(p.owner.toLowerCase()) && !exclude.has(p.repo.toLowerCase()));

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
const newestFirst = [...prs].reverse();
const item = (p) => `- [${p.repo}#${p.number}](${p.url}) ${md(p.title)}`;
const alt = `${headline} since December 2026. One bar per pull request; bar height shows lines changed.`;
const rest = newestFirst.slice(LIST_LIMIT);
const block = [
  START,
  `<img src="assets/oss-stats.svg" width="100%" alt="${alt}">`,
  '',
  'Latest merged:',
  '',
  ...newestFirst.slice(0, LIST_LIMIT).map(item),
  ...(rest.length
    ? ['', `<details><summary>${plural(rest.length, 'earlier pull request', 'earlier pull requests')}</summary>`, '', ...rest.map(item), '', '</details>']
    : []),
  END,
].join('\n');

const root = fileURLToPath(new URL('../', import.meta.url));
const readmePath = root + 'README.md';
const svgPath = root + 'assets/oss-stats.svg';
const readme = readFileSync(readmePath, 'utf8');
const s = readme.indexOf(START), e = readme.indexOf(END);
if (s === -1 || e === -1) throw new Error(`README.md needs ${START} and ${END} markers`);
// Merged PRs don't un-merge, so a lower count almost always means the token
// can't see what it used to. Refuse to overwrite the page in that case.
const prevCount = Number(readme.slice(s, e).match(/alt="(\d+) pull request/)?.[1] ?? 0);
if (prs.length < prevCount && process.env.OSS_ALLOW_DECREASE !== '1') {
  console.error(`Found ${prs.length} merged PRs but the README lists ${prevCount}. Leaving it unchanged.`);
  console.error('If the drop is real (a repo went private or was deleted), rerun with OSS_ALLOW_DECREASE=1.');
  process.exit(1);
}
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
