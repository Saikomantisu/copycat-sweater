import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import timers from 'node:timers/promises';
import { choose } from './chooser.ts';
import { findProjects } from './finder.ts';
import { kindOf, noteFor } from './opinions.ts';
import { type Decision, type Patch, type Project, type Sweater, sweaterFile } from './project.ts';
import { drawSweater } from './sweater.ts';
import { voice } from './voice.ts';
import { askGary, write } from './writer.ts';

const DATA = process.env.DATA_DIR ?? join(import.meta.dirname, 'data');
const PICTURES = join(DATA, 'pictures');
const STATE = join(DATA, 'sweater.json');

let turn: Promise<unknown> = Promise.resolve();
// One pair of hands: changes to the sweater happen one at a time.
function inTurn<T>(job: () => Promise<T>): Promise<T> {
  const result = turn.catch(() => {}).then(job);
  turn = result;
  return result;
}

export async function remember(): Promise<Sweater> {
  try {
    return sweaterFile.parse(JSON.parse(await readFile(STATE, 'utf8')));
  } catch (error) {
    if (!(error instanceof Error && 'code' in error && error.code === 'ENOENT')) throw error; // never replace a damaged sweater with an empty one
    return { patches: [], waiting: [] };
  }
}

async function save(state: Sweater) {
  await mkdir(PICTURES, { recursive: true });
  await writeFile(`${STATE}.tmp`, JSON.stringify(state, null, 1));
  await rename(`${STATE}.tmp`, STATE);
}

// removed.txt: one owner/repo per line for anyone who wants off the sweater
async function removed() {
  const text = await readFile(join(DATA, 'removed.txt'), 'utf8').catch(() => '');
  return new Set(text.toLowerCase().split('\n').map((line) => line.trim()).filter(Boolean));
}

const look = (found: Project[]) => inTurn(async () => {
  const state = await remember(), off = await removed();
  const allowed = (p: Project) => !off.has(p.repo.toLowerCase());
  state.patches = state.patches.filter(allowed);
  const worn = new Set(state.patches.map((p) => p.id));
  state.waiting = found.filter((p) => allowed(p) && !worn.has(p.id));
  await save(state);
});

function batch(waiting: Project[], count: number, id?: number, decision?: Decision) {
  if (id) return waiting.filter((p) => p.id === id);
  if (!decision) return waiting.slice(0, count);
  const picked = decision.ids.flatMap((id) => waiting.filter((p) => p.id === id));
  return [...picked, ...waiting.filter((p) => !picked.includes(p))].slice(0, count);
}

function stock(project: Project, worn: Patch[]): Pick<Patch, 'kind' | 'note' | 'stock'> {
  const kind = kindOf(project);
  const note = noteFor(kind, worn.filter((p) => p.kind === kind).length + 1);
  return { kind, note, stock: true };
}

export async function knit(count: number, id?: number, decision?: Decision) {
  // Visitors can take a project while Gary writes, so check the pile again before saving.
  const ready = new Map<number, Pick<Patch, 'kind' | 'note'>>();
  if (process.env.MODEL_API) {
    const { waiting, patches } = await remember();
    for (const project of batch(waiting, count, id, decision)) {
      const writing = write(project, patches);
      const words = count === 1 ? await Promise.race([writing, timers.setTimeout(8000, undefined, { ref: false })]) : await writing;
      if (!words) break;
      patches.push({ ...project, ...words, knitted: new Date().toISOString() });
      if (!words.stock) ready.set(project.id, words);
    }
  }
  return inTurn(async () => {
    const state = await remember();
    const fresh: Patch[] = [];
    for (const project of batch(state.waiting, count, id, decision)) {
      const words = ready.get(project.id) ?? stock(project, state.patches);
      const patch = { ...project, ...words, knitted: new Date().toISOString() };
      state.waiting.splice(state.waiting.indexOf(project), 1);
      state.patches.push(patch);
      fresh.push(patch);
    }
    if (decision && fresh.some((p) => decision.ids.includes(p.id))) {
      state.decisions = [...(state.decisions ?? []).slice(-23), decision];
    }
    if (fresh.length) await save(state);
    return { state, fresh };
  });
}

// Swaps stock notes for Gary's own. The picture on the patch stays as it was knitted.
export async function rewrite(count: number) {
  if (!process.env.MODEL_API) return;
  const { patches } = await remember();
  for (const patch of patches.filter((p) => p.stock).slice(0, count)) {
    patch.note = (await askGary(patch, patches.slice(0, patches.indexOf(patch)))).note;
    await inTurn(async () => {
      const state = await remember();
      const worn = state.patches.find((p) => p.id === patch.id);
      if (!worn?.stock) return;
      worn.note = patch.note;
      delete worn.stock;
      await save(state);
    });
  }
}

// Records every note that has no voice yet. A recording takes seconds, and nobody should have to wait for it.
async function rehearse() {
  for (const patch of (await remember()).patches) await voice(patch);
}

// Once in each clock hour: look for new projects, knit a few, take a picture. Safe to call as often as you like.
export async function hourly(now = Date.now()) {
  const shift = new Date(now).toISOString();
  const due = await inTurn(async () => {
    const state = await remember();
    if (state.shift?.slice(0, 13) === shift.slice(0, 13)) return false;
    state.shift = shift;
    await save(state);
    return true;
  });
  if (!due) return false;
  await findProjects().then(look).catch((error) => console.error('Could not look for new projects, knitting from the pile:', error));
  const decision = await choose(await remember(), shift);
  const { state } = await knit(5, undefined, decision);
  await rewrite(10).catch((error) => console.error('Stock notes stay for now:', error.message));
  const name = `${new Date(now).toISOString().slice(0, 19).replaceAll(':', '-')}_${String(state.patches.length).padStart(4, '0')}.svg`;
  await writeFile(join(PICTURES, name), drawSweater(state.patches)); // one real frame an hour for the time-lapse
  if (process.env.VOICE_API) await rehearse().catch((error) => console.error('Some notes have no voice yet:', error.message));
  return true;
}
