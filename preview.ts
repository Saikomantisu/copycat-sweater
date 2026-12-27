import { join } from 'node:path';
import { Resvg } from '@resvg/resvg-js';
import { z } from 'zod';
import { isRepoName, type Kind, type Project, type Sweater } from './project.ts';
import { drawPatch, HEAD, DEFS } from './sweater.ts';

const SITE = 'The Copycat Sweater';
const BASE = new URL(z.url({ protocol: /^https?$/ }).parse(process.env.PUBLIC_URL ?? 'https://gary-calgt.sprites.app')).origin;
const repoName = z.string().refine(isRepoName);
type Preview = { repo: string; id: number; kind: Kind; note: string };

export function preview(query: string | null, state?: Sweater): Preview {
  const repo = repoName.safeParse(query).data?.toLowerCase();
  if (state && repo) {
    const matches = (p: Project) => p.repo.toLowerCase() === repo;
    const patch = state.patches.find(matches);
    if (patch) return patch;
    const waiting = state.waiting.find(matches);
    if (waiting) return { ...waiting, kind: 'mystery', note: "It's in my pile. I'm waiting for someone to tell me which end of the needle to hold." };
  }
  return { repo: '', id: 0, kind: 'sweater', note: 'I entered a contest for original ideas. I copied everyone.' };
}

const escape = (s: string) => s.replaceAll('&', '&amp;').replaceAll('<', '&lt;').replaceAll('>', '&gt;').replaceAll('"', '&quot;').replaceAll("'", '&#39;');

export function tags({ repo, note }: Preview) {
  const title = escape(repo ? `${repo} on ${SITE}` : SITE);
  const description = escape(note);
  const query = repo ? `?patch=${repo}` : '';
  const image = escape(`${BASE}/card.png${query}`);
  return `<title>${title}</title>
<meta name="description" content="${description}">
<meta property="og:type" content="website">
<meta property="og:title" content="${title}">
<meta property="og:description" content="${description}">
<meta property="og:url" content="${escape(BASE + '/' + query)}">
<meta property="og:image" content="${image}">
<meta property="og:image:type" content="image/png">
<meta property="og:image:width" content="1200">
<meta property="og:image:height" content="630">
<meta name="twitter:card" content="summary_large_image">
<meta name="twitter:title" content="${title}">
<meta name="twitter:description" content="${description}">
<meta name="twitter:image" content="${image}">`;
}

const options = { font: { loadSystemFonts: false, fontFiles: [join(import.meta.dirname, 'public/caprasimo.ttf')] } };
const svg = (body: string) => `<svg xmlns="http://www.w3.org/2000/svg" width="1200" height="630" font-family="Caprasimo" text-anchor="middle">${body}</svg>`;
const text = (words: string, size: number, y: number, fill: string) => `<text x="804" y="${y}" font-size="${size}" fill="${fill}">${escape(words)}</text>`;

function lettering({ note, repo }: Preview) {
  const widths = new Map<string, number>();
  function width(words: string) {
    const known = widths.get(words);
    if (known !== undefined) return known;
    const box = new Resvg(svg(text(words, 100, 100, 'black')), options).getBBox();
    const em = (box?.width ?? 0) / 100;
    widths.set(words, em);
    return em;
  }
  function wrap(words: string, limit: number) {
    const lines: string[] = [];
    let line = '';
    for (let word of words.split(/\s+/)) {
      if (line && width(line + ' ' + word) > limit) {
        lines.push(line);
        line = '';
      }
      while (width(word) > limit) {
        let cut = Math.max(1, Math.floor(word.length * limit / width(word)));
        while (cut > 1 && width(word.slice(0, cut)) > limit) cut--;
        lines.push(word.slice(0, cut));
        word = word.slice(cut);
      }
      line = line ? line + ' ' + word : word;
    }
    if (line) lines.push(line);
    return lines;
  }

  function balance(words: string, limit: number) {
    let lines = wrap(words, limit);
    for (let ratio = .92; lines.length > 1 && ratio > .5; ratio -= .08) {
      const tighter = wrap(words, limit * ratio);
      if (tighter.length !== lines.length) break;
      lines = tighter;
    }
    return lines;
  }

  const end = note.search(/[.?!]\s/) + 1;
  const setup = end ? note.slice(0, end) : note, punch = end ? note.slice(end).trim() : '';
  const height = repo ? 398 : 460;
  let joke = '';
  for (let size = 78; size >= 20; size -= 2) {
    const limit = 624 / size;
    const step = size * 1.06, total = (wrap(setup, limit).length + wrap(punch, limit).length) * step;
    if (total > height - 48) continue;
    const lines = balance(setup, limit), red = balance(punch, limit);
    const first = 120 + (height - total) / 2 + size * .84;
    joke = [...lines, ...red].map((line, i) => text(line, size, first + step * i, i < lines.length ? '#1b1036' : '#9c0f30')).join('');
    break;
  }
  if (!repo) return joke;
  const label = repo.length <= 40 ? repo : repo.split('/').map((part) => part.length > 20 ? part.slice(0, 12) + '…' + part.slice(-7) : part).join('/');
  const credit = text(label, Math.min(42, 640 / width(label)), 584, '#ffe14d');
  return joke + `<g stroke="#1b1036" stroke-width="9" stroke-linejoin="round">${credit}</g>${credit}`;
}

const cards = new Map<string, { key: string; png: Buffer }>();

export function card(patch: Preview) {
  const key = JSON.stringify([patch.id, patch.kind, patch.note]);
  const saved = cards.get(patch.repo);
  if (saved?.key === key) return saved.png;
  const { a, b, angle, square } = drawPatch(patch);
  // resvg doesn't inherit CSS variables on <use>.
  const defs = DEFS.replaceAll('var(--a)', a).replaceAll('var(--b)', b);
  const bubble = patch.repo ? 518 : 580;
  const drawing = svg(`${defs}
    <defs>
      <radialGradient id="night"><stop stop-color="#7a46d8"/><stop offset="1" stop-color="#2a1160"/></radialGradient>
      <pattern id="lasers" width="340" height="510" patternUnits="userSpaceOnUse">
        <path d="M0 0L340 510" stroke="#35f0e0" stroke-width="4"/>
        <path d="M0 510L340 0" stroke="#ff5fc4" stroke-width="4"/>
        <path d="M48 112h34m-17-17v34" stroke="white" stroke-width="7"/>
        <circle cx="282" cy="300" r="6" fill="white"/>
      </pattern>
    </defs>
    <rect width="1200" height="630" fill="url(#night)"/><rect width="1200" height="630" fill="url(#lasers)" opacity=".62"/>
    <g stroke="#1b1036" stroke-width="10">
      <path d="M-80 660L30 335Q42 280 100 280H340Q390 280 410 335L474 660Z" fill="url(#sleeve)"/>
      <rect x="30" y="269" width="380" height="425" rx="50" fill="url(#wool)"/>
      <rect x="30" y="269" width="380" height="425" rx="50" fill="url(#knit)"/>
    </g>
    <g transform="translate(33 7) scale(1.7)">${HEAD}</g>
    <path d="M113 251q107 44 214 0v38q-107 44-214 0z" fill="url(#rib)" stroke="#1b1036" stroke-width="9" stroke-linejoin="round"/>
    <g transform="translate(220 464) rotate(${angle}) scale(2.55)">
      <rect x="-57" y="-57" width="114" height="115" fill="#1b1036"/>${square}
    </g>
    ${text(SITE, 54, 89, '#1b1036')}${text(SITE, 54, 84, '#c2183f')}${text(SITE, 54, 79, '#fff6dc')}
    <path d="M444 206Q444 120 530 120H1078Q1164 120 1164 206V${bubble - 86}q0 86-86 86H530q-86 0-86-86V316Q400 247 304 237Q372 206 444 228Z" fill="#fff6dc" stroke="#1b1036" stroke-width="10" stroke-linejoin="round"/>
    ${lettering(patch)}`);
  const png = new Resvg(drawing, options).render().asPng();
  cards.set(patch.repo, { key, png });
  return png;
}
