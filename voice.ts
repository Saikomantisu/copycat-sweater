import { createHash } from 'node:crypto';
import { mkdir, readFile, rename, writeFile } from 'node:fs/promises';
import { join } from 'node:path';
import type { Patch } from './project.ts';

const VOICES = join(process.env.DATA_DIR ?? join(import.meta.dirname, 'data'), 'voices');
const VOICE = process.env.VOICE ?? 'flux-colin-en';
const STYLE = `model=${VOICE}&speed=0.85&expressivity=1`; // slow, because the page plays it fast to make him sound small

// Deepgram's pause marker, right before the punchline. Braces in a note could break the marker, so they go.
const script = (note: string) => note.replace(/[{}\\]/g, '').replace(/([.?!])\s+/, '$1 \\{pause:600\\} ');

async function record(text: string, file: string): Promise<Buffer> {
  if (!process.env.VOICE_API) throw new Error('No VOICE_API, so Gary cannot speak');
  const res = await fetch(`${process.env.VOICE_API}/v2/speak?${STYLE}`, {
    method: 'POST',
    headers: { 'content-type': 'application/json' },
    signal: AbortSignal.timeout(30_000),
    body: JSON.stringify({ text }),
  });
  if (!res.ok) throw new Error(`The voice answered ${res.status}: ${(await res.text()).slice(0, 200)}`);
  const audio = Buffer.from(await res.arrayBuffer());
  await mkdir(VOICES, { recursive: true });
  await writeFile(`${file}.tmp`, audio);
  await rename(`${file}.tmp`, file);
  return audio;
}

const recording = new Map<string, Promise<Buffer>>();

// Each note is recorded once and kept, so the number of listeners never changes the bill.
export async function voice(patch: Patch): Promise<Buffer> {
  const text = script(patch.note);
  const file = join(VOICES, `${patch.id}-${createHash('sha256').update(STYLE + text).digest('hex').slice(0, 12)}.mp3`);
  const saved = await readFile(file).catch(() => undefined);
  if (saved) return saved;
  const underway = recording.get(file) ?? record(text, file).finally(() => recording.delete(file));
  recording.set(file, underway);
  return underway;
}
