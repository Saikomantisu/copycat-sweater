import type { Project, SweaterView } from '../project.ts';

function $<T extends Element>(selector: string, type: new () => T, within: ParentNode = document): T {
  const found = within.querySelector(selector);
  if (!(found instanceof type)) throw new Error(`The page has no ${selector}`);
  return found;
}
const studio = $('.studio', HTMLElement), note = $('.note', HTMLElement), go = $('.go', HTMLButtonElement), find = $('#find', HTMLInputElement);
const results = $('.find ul', HTMLElement), look = $('.look', HTMLButtonElement), problem = $('.problem', HTMLElement), count = $('.count', HTMLElement);
const quote = $('blockquote', HTMLElement, note), link = $('a', HTMLAnchorElement, note);
const details = $('.details', HTMLElement), about = $('.about', HTMLElement), when = $('.when', HTMLElement);
const diary = $('.diary', HTMLElement);
const square = (id: number) => $(`[data-id="${id}"]`, SVGElement, studio);
const tail = $('.tail path', SVGPathElement), stacked = matchMedia('(max-width: 980px)');
let sweater: SweaterView | undefined;

const portrait = $('.portrait', HTMLElement), snow = $('.snow', HTMLElement), hint = $('.hint', HTMLElement);
const template = $('#flake', HTMLTemplateElement).content;
let visible = false;
function motion() {
  portrait.classList.toggle('running', visible && !document.hidden);
}
new IntersectionObserver(([entry]) => {
  visible = entry.isIntersecting;
  motion();
}).observe(portrait);
document.addEventListener('visibilitychange', motion);

const flakes = new Map<HTMLButtonElement, Project>();
let queue: Project[] = [];

function fill(button: HTMLButtonElement) {
  const project = queue.shift();
  if (!project) return;
  const old = flakes.get(button);
  if (old) queue.push(old);
  flakes.set(button, project);
  button.setAttribute('aria-label', `Knit ${project.repo}`);
  const label = $('span', HTMLElement, button);
  label.textContent = project.repo;
  delete label.dataset.problem;
}

function snowfall(waiting: Project[]) {
  hint.hidden = snow.hidden = !waiting.length;
  // Keep the other catches in place across a redraw, including refused ones.
  const ids = new Set(waiting.map((p) => p.id));
  for (const [button, project] of flakes) {
    if (ids.delete(project.id)) continue;
    flakes.delete(button);
    button.classList.remove('held');
    if (waiting.length < snow.childElementCount) button.remove();
  }
  queue = waiting.filter((p) => ids.has(p.id));
  const total = Math.min(8, waiting.length);
  while (snow.childElementCount < total) snow.append(template.cloneNode(true));
  const buttons = [...snow.querySelectorAll('button')];
  const current = buttons.find((button) => button === document.activeElement) ?? buttons[0];
  buttons.forEach((button, i) => {
    if (!flakes.has(button)) fill(button);
    button.style.setProperty('--start', String((i + .5) / total));
    button.style.setProperty('--still', i % 3 ? 'var(--wind)' : '0px');
    button.tabIndex = button === current ? 0 : -1;
    button.onanimationiteration = () => fill(button);
    const label = $('span', HTMLElement, button);
    function position() {
      const frame = snow.getBoundingClientRect(), flake = button.getBoundingClientRect();
      const middle = flake.top + flake.height / 2, half = label.offsetHeight / 2;
      label.style.top = `${Math.max(frame.top + half, Math.min(middle, frame.bottom - half)) - flake.top}px`;
    }
    button.onmouseenter = position;
    button.onfocus = () => {
      for (const other of buttons) other.tabIndex = other === button ? 0 : -1;
      position();
    };
    button.onkeydown = (event) => {
      if (event.key === 'ArrowRight') buttons[(i + 1) % total].focus();
      if (event.key === 'ArrowLeft') buttons[(i + total - 1) % total].focus();
    };
    button.onclick = async () => {
      const project = flakes.get(button);
      if (!project) return;
      button.focus({ preventScroll: true });
      button.classList.add('held');
      await knit(project.id);
      if (button.classList.contains('held')) {
        label.dataset.problem = problem.textContent;
        position();
      } else if (!button.matches(':focus-visible')) button.blur();
    };
  });
}

function settle(depth: number) {
  const svg = $('svg', SVGSVGElement, studio), head = $('.head', SVGGElement, svg);
  const { x, y } = $('.body', SVGPathElement, svg).getBBox();
  function drift(parent: SVGElement, d: string) {
    const group = document.createElementNS('http://www.w3.org/2000/svg', 'g');
    const cap = document.createElementNS('http://www.w3.org/2000/svg', 'path');
    cap.classList.add('drift');
    cap.setAttribute('d', d);
    group.append(cap);
    parent.append(group);
    if (depth) {
      const loose = document.createElementNS('http://www.w3.org/2000/svg', 'path');
      loose.setAttribute('d', d);
      loose.classList.add('drift', 'loose');
      loose.style.setProperty('--depth', String(depth));
      loose.onanimationend = () => loose.remove();
      group.append(loose);
    }
    return group;
  }
  drift(head, 'M72 29Q80 8 99 7Q105 -6 128 -6Q153 -10 159 5Q174 4 180 22Q167 20 156 15Q139 20 130 12Q109 11 97 21Q87 21 72 29Z');
  const bank = `M${x + 6} ${y + 23}q12 -49 54 -46q27 -25 57 -7q47 -9 74 30q-12 12 -38 4q-15 22 -41 2q-20 5 -41 0q-35 -4 -65 17Z`;
  drift(svg, bank);
  drift(svg, bank).setAttribute('transform', 'scale(-1 1)');
}

function pointAtGary() {
  const head = studio.querySelector('.head > g'); // his face, without the snow on his hat
  if (!head || studio.classList.contains('close')) return;
  const face = head.getBoundingClientRect(), bubble = note.getBoundingClientRect();
  const x = face.x + face.width * .84 + 5 - bubble.x - note.clientLeft;
  const y = face.y + face.height * .83 - 2 - bubble.y - note.clientTop;
  const right = note.clientWidth * .77, bottom = note.clientHeight;
  tail.setAttribute('d', stacked.matches
    ? `M${right} ${bottom} Q${right} ${y} ${x} ${y} Q${right - 54} ${y - 12} ${right - 44} ${bottom}`
    : `M0 54 C${x / 3} 20 ${x * .6} ${y - 62} ${x} ${y} C${x * .6} ${y - 16} ${x / 3} 70 0 102`);
}
const resize = new ResizeObserver(pointAtGary);
resize.observe(studio);
resize.observe(note);

function say(words: string) {
  if (quote.textContent === words) return;
  const end = words.search(/[.?!]\s/);
  if (end < 0) quote.textContent = words;
  else {
    const setup = document.createElement('span'), punchline = document.createElement('strong');
    setup.textContent = words.slice(0, end + 2);
    punchline.textContent = words.slice(end + 2);
    quote.replaceChildren(setup, punchline);
  }
  if (!matchMedia('(prefers-reduced-motion: reduce)').matches) {
    quote.animate([{ transform: 'scale(.96)', opacity: .5 }, { transform: 'scale(1)', opacity: 1 }], { duration: 180, easing: 'ease-out' });
  }
}

const hear = $('.hear', HTMLButtonElement), share = $('.share', HTMLButtonElement), now = $('.now', HTMLButtonElement);
const missing = $('.missing', HTMLElement);
let sound: AudioContext | undefined, talking: AudioBufferSourceNode | undefined, chosen = 0;

function hush() {
  talking?.stop();
  talking = undefined;
}

async function speak(id: number) {
  hush();
  if (!sound) return;
  const room = sound, stale = () => sound !== room || chosen !== id;
  hear.textContent = 'Clearing his throat…';
  try {
    const res = await fetch(`/voice?id=${id}`);
    if (!res.ok) throw new Error(`No voice: ${res.status}`);
    const audio = await room.decodeAudioData(await res.arrayBuffer());
    if (stale()) return;
    hush();
    const source = room.createBufferSource(), ear = room.createAnalyser();
    source.buffer = audio;
    source.playbackRate.value = 1.28; // faster and higher, like a small elf
    source.connect(ear).connect(room.destination);
    source.onended = () => { if (talking === source) talking = undefined; };
    talking = source;
    source.start();
    hear.textContent = 'Shush, Gary';
    if (!matchMedia('(prefers-reduced-motion: reduce)').matches) mouth(source, ear);
  } catch (error) {
    if (stale()) return;
    console.error(error);
    sound = undefined;
    room.close();
    hear.textContent = 'He lost his voice. Try again';
  }
}

// Opens his mouth as wide as he is loud, and shakes him with it. Every patch makes the shaking worse.
function mouth(source: AudioBufferSourceNode, ear: AnalyserNode) {
  const lips = studio.querySelector<SVGGElement>('.mouth'), wave = new Float32Array(ear.fftSize);
  const gary = lips?.ownerSVGElement;
  if (!lips || !gary) return;
  if (talking !== source) {
    lips.style.transform = gary.style.transform = '';
    return;
  }
  ear.getFloatTimeDomainData(wave);
  const loud = Math.min(1, Math.sqrt(wave.reduce((sum, v) => sum + v * v, 0) / wave.length) * 6);
  lips.style.transform = `scaleY(${.35 + loud})`;
  const shake = loud * Math.min(7, 2 + (sweater?.patches.length ?? 0) / 35), t = performance.now();
  gary.style.transform = `translate(${shake * Math.sin(t / 11)}px, ${shake * .6 * Math.sin(t / 8)}px) rotate(${shake * .12 * Math.sin(t / 17)}deg)`;
  if (loud > .4) navigator.vibrate?.(40); // Android only, iPhones have no vibration for web pages
  requestAnimationFrame(() => mouth(source, ear));
}

hear.addEventListener('click', () => {
  if (sound) {
    hush();
    sound.close();
    sound = undefined;
    hear.textContent = 'Hear him say it';
    return;
  }
  sound = new AudioContext(); // browsers only allow sound after a click
  speak(chosen);
});

async function sharePatch(repo: string) {
  const url = new URL('/?patch=' + repo, location.origin).href;
  try {
    if (navigator.share) return await navigator.share({ url });
    await navigator.clipboard.writeText(url);
    if (link.textContent === repo) share.textContent = 'Link copied';
  } catch (error) {
    if (error instanceof DOMException && error.name === 'AbortError') return;
    if (link.textContent === repo) share.textContent = url;
  }
}

function choose(id: number, source: 'load' | 'patch' | 'search' | 'knit') {
  const patch = sweater?.patches.find((p) => p.id === id);
  if (!patch) return;
  studio.querySelector('.on')?.classList.remove('on');
  square(id).classList.add('on');
  if (source !== 'patch' && studio.classList.contains('close')) centre(square(id));
  const first = note.hidden;
  note.hidden = details.hidden = hear.hidden = share.hidden = false;
  now.hidden = missing.hidden = true;
  if (source !== 'load') history.replaceState(history.state, '', '/?patch=' + patch.repo);
  share.textContent = 'Share patch';
  share.onclick = () => sharePatch(patch.repo);
  say(patch.note);
  chosen = id;
  speak(id);
  link.href = `https://github.com/${patch.repo}`;
  link.textContent = patch.repo;
  about.textContent = patch.about || 'No description yet.';
  when.textContent = `Copied ${new Date(patch.knitted).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' })}`;
  if (!first) note.scrollIntoView({ block: 'nearest' });
}

function centre(patch: Element) {
  const a = patch.getBoundingClientRect(), b = studio.getBoundingClientRect();
  studio.scrollBy(a.x + a.width / 2 - b.x - b.width / 2, a.y + a.height / 2 - b.y - b.height / 2);
}

function openLink({ patches, waiting }: SweaterView) {
  const name = new URLSearchParams(location.search).get('patch')?.toLowerCase();
  const matches = (p: Project) => p.repo.toLowerCase() === name;
  const patch = patches.find(matches), pending = waiting.find(matches);
  if (pending) {
    note.hidden = now.hidden = false;
    hear.hidden = share.hidden = true;
    say('Your project is in my pile. Shall I knit it now?');
    link.href = `https://github.com/${pending.repo}`;
    link.textContent = pending.repo;
    now.onclick = async () => {
      now.disabled = true;
      now.textContent = 'Gary is knitting…';
      await knit(pending.id);
      now.disabled = false;
      now.textContent = 'Knit it now';
      if (!now.hidden && problem.textContent) say(problem.textContent);
    };
  } else {
    const shown = patch ?? patches.at(-1);
    if (shown) choose(shown.id, 'load');
    missing.hidden = name === undefined || !!patch;
  }
}

function show(next: SweaterView) {
  const cap = studio.querySelector('.drift');
  const depth = cap && next.fresh ? new DOMMatrix(getComputedStyle(cap).transform).d : 0;
  sweater = next;
  studio.innerHTML = next.svg; // drawn by our server from checked names only, never from project text
  studio.style.setProperty('--wide', $('svg', SVGElement, studio).dataset.wide ?? '');
  const { patches, waiting, decision } = next;
  snowfall(waiting);
  settle(depth);
  count.textContent = `${patches.length} ${patches.length === 1 ? 'project' : 'projects'} copied. ${waiting.length} in the pile. Gary looks for new ones every hour.`;
  diary.hidden = !decision;
  if (decision) {
    const time = $('time', HTMLTimeElement, diary);
    time.dateTime = decision.at;
    time.textContent = new Date(decision.at).toLocaleString('en', { month: 'short', day: 'numeric', hour: 'numeric', minute: '2-digit' });
    $('span', HTMLElement, diary).textContent = decision.line;
  }
  go.disabled = !waiting.length;
  go.textContent = waiting.length ? 'Knit the next one' : 'Nobody left to copy';
  if (next.fresh) {
    square(next.fresh).classList.add('fresh');
    choose(next.fresh, 'knit');
  } else openLink(next);
  if (find.value) search();
  pointAtGary();
}

async function ask(url: string, options?: RequestInit) {
  problem.textContent = '';
  try {
    const res = await fetch(url, options);
    const body: SweaterView | { error: string } = await res.json();
    if ('error' in body) problem.textContent = body.error;
    else show(body);
  } catch (error) {
    console.error(error);
    problem.textContent = "Gary can't be reached. Check your connection and try again.";
  }
}

async function knit(id?: number) {
  if (go.disabled) {
    problem.textContent = 'Gary is knitting. Try again in a few seconds.';
    return;
  }
  const label = go.textContent;
  go.disabled = true;
  go.textContent = 'Gary is knitting…';
  await ask(id ? `/knit?id=${id}` : '/knit', { method: 'POST' });
  if (problem.textContent) go.textContent = label;
  go.disabled = !sweater?.waiting.length;
}

function search() {
  const words = find.value.trim().toLowerCase();
  results.replaceChildren();
  if (words.length < 2 || !sweater) return;
  const matches = (p: Project) => `${p.repo} ${p.about}`.toLowerCase().includes(words);
  const row = (p: Project, says: string, act: () => void) => {
    const li = document.createElement('li'), button = document.createElement('button'), small = document.createElement('small');
    button.type = 'button';
    small.textContent = says;
    button.append(p.repo, small);
    button.onclick = () => { find.value = ''; results.replaceChildren(); act(); };
    li.append(button);
    return li;
  };
  const rows = [
    ...sweater.patches.filter(matches).map((p) => row(p, "On the sweater. Show me.", () => choose(p.id, 'search'))),
    ...sweater.waiting.filter(matches).map((p) => row(p, 'In the pile. Knit it now.', () => knit(p.id))),
  ];
  // shortcut: shows five matches, a longer name narrows it down
  results.append(...rows.slice(0, 5));
  if (!rows.length) {
    const li = document.createElement('li');
    li.className = 'none';
    li.textContent = "Gary hasn't found it. He looks for public GitHub projects that mention Hack-mas and Fly.";
    results.append(li);
  }
}

studio.addEventListener('click', (event) => {
  const patch = event.target instanceof Element && event.target.closest('a.patch');
  if (!(patch instanceof SVGElement) || event.metaKey || event.ctrlKey || event.shiftKey) return;
  event.preventDefault();
  choose(Number(patch.dataset.id), 'patch');
});
look.addEventListener('click', () => {
  const close = studio.classList.toggle('close');
  look.setAttribute('aria-pressed', String(close));
  look.textContent = close ? 'Step back' : 'Look closer';
  const chosen = studio.querySelector('.on');
  if (close && chosen) {
    centre(chosen);
    note.scrollIntoView({ block: 'nearest' });
  } else pointAtGary();
});
go.addEventListener('click', () => knit());
find.addEventListener('input', search);
ask('/sweater');
