import type { Kind, Patch } from './project.ts';

const MOTIFS: Record<Kind, string> = {
  sweater: '...a...a.../.aaaa.aaaa./aaaaaaaaaaa/aaabbbbbaaa/aa.aaaaa.aa/aa.bbbbb.aa/aa.aaaaa.aa/...bbbbb.../...aaaaa.../...bbbbb.../...........',
  grandma: '....www..../....www..../..wwwwwww../.wwaaaaaww./.waaaaaaaw./.wkkkakkkw./.wkbkkkbkw./.wkkkakkkw./..aaaaaaa../..aakkkaa../...aaaaa...',
  bounty: '.........../...aaaaa.../..aaabaaa../.aabbbbbaa./.aababaaaa./.aabbbbbaa./.aaaababaa./.aabbbbbaa./..aaabaaa../...aaaaa.../...........',
  guard: '.........../...aaaaa.../..aa...aa../..a.....a../..a.....a../.bbbbbbbbb./.bbbbkbbbb./.bbbkkkbbb./.bbbbkbbbb./.bbbbkbbbb./.bbbbbbbbb.',
  receipt: '..wwwwwww../..wkkkkkw../..wwwwwww../..wkkwkkw../..wwwwwww../..wkkwaaw../..wwwwwww../..wkkwaaw../..wwwwwww../..w.w.w.w../...........',
  clock: '.........../...aaaaa.../..awwwwwa../.awwwkwwwa./.awwwkwwwa./.awwwkkkwa./.awwwwwwwa./.awwwwwwwa./..awwwwwa../...aaaaa.../..bb...bb..',
  elf: '.........../........bb./.....aaabb./....aaaaa../...aaaaaa../...aaaaaaa./..aaaaaaaa./..aaaaaaaa./.wwwwwwwww./.wwwwwwwww./...........',
  voice: '.........../.........../...aa.aa.../..aaaaaaa../.aakkkkkaa./aakwwwwwkaa/.akkkkkkka./.aakkbkkaa./..aakbkaa../...aaaaa.../...........',
  branch: '.aaa...bbb./.aaa...bbb./.aaa...bbb./..w.....w../..w.....w../..w....ww../..wwwwww.../..w......../.aaa......./.aaa......./.aaa.......',
  box: '.........../.a.......a./..a.....a../.bbbbbbbbb./.bbbbbbbbb./.bbbwwwbbb./.bbbbbbbbb./.bbbbbbbbb./.bbbbbbbbb./.bbbbbbbbb./...........',
  butler: '.........../.........../aa.......aa/aaaa...aaaa/aaaaabaaaaa/aaaabbbaaaa/aaaaabaaaaa/aaaa...aaaa/aa.......aa/.........../...........',
  robot: '.....b...../.....a...../..aaaaaaa../..awwawwa../..awkakwa../..aaaaaaa../..akbkbka../..aaaaaaa../....aaa..../..aaaaaaa../.a.aaaaa.a.',
  mystery: '.........../...aaaaa.../..aa...aa../.......aa../......aa.../.....aa..../.....aa..../.........../.....aa..../.....aa..../...........',
};
const INK: Record<string, string> = { a: 'var(--a)', b: 'var(--b)', k: '#1b1036', w: '#fffdf2' };
const WOOL = [ // background, main, second: chosen to argue with each other
  ['#ff5fa2', '#0b7a3b', '#ffd21f'], ['#1f9e55', '#ffb3d1', '#d4002a'], ['#ffc400', '#6a1fb0', '#e0312d'], ['#21b6c7', '#d4002a', '#ffe14d'],
  ['#ff7a1a', '#123a9c', '#7df0c0'], ['#7b3fd1', '#ffd21f', '#ff7a1a'], ['#a8d61f', '#c2126b', '#123a9c'], ['#d4002a', '#8ff0d2', '#ffc400'],
  ['#2b55c9', '#ff9a3d', '#ff8fc4'], ['#8a5a2b', '#ffd9a0', '#21b6c7'],
];
const STITCH = ['#fffdf2', '#ffe14d', '#1b1036', '#ff8fc4'];
const PATCH = 110, GAP = 118;

const motif = (id: string, rows: string) => {
  const ink: Record<string, string[]> = {};
  rows.split('/').forEach((row, y) => {
    for (const { 0: run, index } of row.matchAll(/([abkw])\1*/g)) (ink[run[0]] ??= []).push(`M${index * 10} ${y * 10}h${run.length * 10}v10h-${run.length * 10}z`);
  });
  return `<g id="m-${id}">${Object.entries(ink).map(([c, d]) => `<path fill="${INK[c]}" d="${d.join('')}"/>`).join('')}</g>`;
};

export const DEFS = `<defs>${Object.entries(MOTIFS).map(([id, rows]) => motif(id, rows)).join('')}
<pattern id="knit" width="10" height="10" patternUnits="userSpaceOnUse"><path d="M0 1l5 6 5-6M0 11l5 6 5-6M0-9l5 6 5-6" fill="none" stroke="#1b1036" stroke-opacity=".3" stroke-width="1.6"/><path d="M0 4l5 6 5-6" fill="none" stroke="#fff" stroke-opacity=".2" stroke-width="1.4"/></pattern>
<pattern id="wool" width="60" height="60" patternUnits="userSpaceOnUse"><path fill="#c2183f" d="M0 0h60v60H0z"/><path fill="#f6d9a8" d="M20 10h20v10H20zM10 20h10v20H10zM40 20h10v20H40zM20 40h20v10H20z"/></pattern>
<pattern id="sleeve" width="60" height="160" patternUnits="userSpaceOnUse"><path fill="#0b7a3b" d="M0 0h60v40H0z"/><path fill="#ffd21f" d="M0 40h60v40H0z"/><path fill="#7b3fd1" d="M0 80h60v40H0z"/><path fill="#ff5fa2" d="M0 120h60v40H0z"/></pattern>
<pattern id="rib" width="20" height="20" patternUnits="userSpaceOnUse"><path fill="#0b7a3b" d="M0 0h20v20H0z"/><path fill="#075c2b" d="M13 0h7v20h-7z"/></pattern></defs>`;

export const HEAD = `<g stroke="#1b1036" stroke-width="5" stroke-linejoin="round" stroke-linecap="round"><path d="M58 92C34 66 14 66 4 74c8 26 28 42 58 40zM162 92c24-26 44-26 54-18-8 26-28 42-58 40z" fill="#ffb48a"/><path d="M110 48c36 0 56 22 54 54-2 34-26 56-54 56s-52-22-54-56c-2-32 18-54 54-54z" fill="#ffb48a"/><circle cx="86" cy="94" r="19" fill="#fff"/><circle cx="134" cy="90" r="13" fill="#fff"/><g class="pupils"><circle cx="91" cy="101" r="4" fill="#1b1036"/><circle cx="131" cy="94" r="3" fill="#1b1036"/></g><path d="M62 72l34 4 22 2 34-12" fill="none" stroke-width="9"/><path d="M108 94c-8 14-14 24 0 27 12 2 17-7 12-14" fill="#ff6d5a"/><g class="mouth"><path d="M76 126c20 10 48 10 70-4-4 24-20 32-36 31-18 0-30-9-34-27z" fill="#7d0022"/><path d="M88 131l3 10 11-1 1-7z" fill="#fff"/><path d="M116 133l1 9 11-2 1-9z" fill="#ffc400"/></g><path d="M52 66C60 24 96 8 128 6c30-2 56 14 66 40-18-10-34-8-42 0 8 6 12 14 14 24-38-16-76-16-114-4z" fill="#0b7a3b"/><path d="M46 70c40-16 86-16 126 2" fill="none" stroke-width="21"/><path d="M46 70c40-16 86-16 126 2" fill="none" stroke="#fff" stroke-width="12"/><circle cx="195" cy="52" r="11" fill="#ffc400"/></g>`;
const LEG = `<path d="M0-20v96" stroke="#1b1036" stroke-width="40"/><path d="M0-20v96" stroke="#fffdf2" stroke-width="30"/><path d="M0-16v90" stroke="#d4002a" stroke-width="30" stroke-dasharray="13 13"/><path d="M18 70c4 32-60 40-84 18-12-12 6-24 14-10 14 8 30 4 38-8z" fill="#7b3fd1" stroke="#1b1036" stroke-width="5" stroke-linejoin="round"/>`;

// Fixed places, middle first, so a patch never moves and the sweater only grows outwards.
const PLACES: { x: number; y: number; ring: number; turn: number }[] = [];
for (let y = -16; y <= 16; y++) for (let x = -22; x <= 22; x++) PLACES.push({ x, y, ring: Math.max(Math.abs(x) * 0.72, Math.abs(y)), turn: Math.atan2(y, x) });
PLACES.sort((a, b) => a.ring - b.ring || a.turn - b.turn);

const scramble = (id: number) => Math.imul(id ^ (id >>> 13), 0x5bd1e995) >>> 0;

export function drawPatch(p: Pick<Patch, 'id' | 'kind'>) {
  const mix = scramble(p.id), [bg, a, b] = WOOL[mix % WOOL.length];
  const square = `<g transform="translate(-55 -55)"><path fill="${bg}" d="M0 0h${PATCH}v${PATCH}H0z"/><use href="#m-${p.kind}"/><path fill="url(#knit)" d="M0 0h${PATCH}v${PATCH}H0z"/><rect class="seam" x="2" y="2" width="106" height="106" fill="none" stroke="${STITCH[(mix >>> 16) % STITCH.length]}" stroke-width="5" stroke-dasharray="11 7"/></g>`;
  return { a, b, angle: (mix >>> 8) % 9 - 4, square };
}

export function drawSweater(patches: Patch[]): string {
  const places = patches.map((p, i) => PLACES[i % PLACES.length]);
  const across = Math.max(2, ...places.map((p) => Math.abs(p.x))), down = Math.max(1, ...places.map((p) => Math.abs(p.y)));
  const w = (across * 2 + 1) * GAP + 44, yoke = 56, h = (down * 2 + 1) * GAP + 44 + yoke; // the yoke keeps his collar off the patches
  const left = -w / 2, top = -h / 2 - yoke / 2, size = Math.sqrt(w / 640); // Gary grows slower than his sweater
  const arm = h * 0.86 + 40, reach = Math.sin(0.42) * arm + 120;
  const box = [left - reach, top - 172 * size, w + reach * 2, h + 172 * size + 50 + 112 * size].map(Math.round);

  const sleeve = (side: 1 | -1) => `<g transform="translate(${side * (w / 2 - 62)} ${top + 16}) rotate(${side * -24})">
    <path d="M-28 ${arm + 20}c-26 60 6 84 34 80 30-2 48-34 26-84z" fill="#ffb48a" stroke="#1b1036" stroke-width="5"/>
    <rect x="-66" width="132" height="${arm}" rx="34" fill="url(#sleeve)" stroke="#1b1036" stroke-width="6"/><rect x="-66" width="132" height="${arm}" rx="34" fill="url(#knit)"/>
    <rect x="-58" y="${arm - 12}" width="116" height="44" rx="12" fill="url(#rib)" stroke="#1b1036" stroke-width="6"/></g>`;

  const squares = patches.map((p, i) => {
    const { x, y } = places[i], { a, b, angle, square } = drawPatch(p);
    return `<a class="patch" href="https://github.com/${p.repo}" data-id="${p.id}" aria-label="${p.repo}" style="--a:${a};--b:${b}"><g transform="translate(${x * GAP} ${y * GAP}) rotate(${angle})">${square}</g></a>`;
  }).join('\n');

  const body = `M${left + 60} ${top}H${-left - 60}q60 0 60 60V${top + h}H${left}V${top + 60}q0-60 60-60z`;
  return `<svg xmlns="http://www.w3.org/2000/svg" viewBox="${box.join(' ')}" data-wide="${Math.round(box[2] / GAP)}">${DEFS}
<g fill="none"><g transform="translate(${-52 * size} ${top + h + 40}) scale(${size})">${LEG}</g><g transform="translate(${52 * size} ${top + h + 40}) scale(${-size} ${size})">${LEG}</g></g>
${sleeve(-1)}${sleeve(1)}
<path class="body" d="${body}" fill="url(#wool)" stroke="#1b1036" stroke-width="6"/><path d="${body}" fill="url(#knit)"/>
<rect x="${left - 6}" y="${top + h - 6}" width="${w + 12}" height="50" rx="12" fill="url(#rib)" stroke="#1b1036" stroke-width="6"/>
${squares}
<g class="head" transform="translate(${-110 * size} ${top - 150 * size}) scale(${size})">${HEAD}</g>
<path d="M${-62 * size} ${top - 8}q${62 * size} ${36 * size} ${124 * size} 0v${26 * size}q${-62 * size} ${38 * size} ${-124 * size} 0z" fill="url(#rib)" stroke="#1b1036" stroke-width="6" stroke-linejoin="round"/></svg>`;
}
