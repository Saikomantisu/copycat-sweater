import { createServer } from 'node:http';
import { readFile } from 'node:fs/promises';
import { join } from 'node:path';
import { stripTypeScriptTypes } from 'node:module';
import { hourly, knit, remember } from './gary.ts';
import { card, preview, tags } from './preview.ts';
import type { Sweater, SweaterView } from './project.ts';
import { drawSweater } from './sweater.ts';
import { voice } from './voice.ts';

const REST_MS = Number(process.env.REST_MS ?? 5000); // shared by all visitors, so nobody can empty the pile with a script
const PUBLIC = join(import.meta.dirname, 'public');
const page = await readFile(join(PUBLIC, 'index.html'), 'utf8');
const FILES = new Map<string, { type: string; body: string | Buffer }>([
  ['/page.js', { type: 'text/javascript; charset=utf-8', body: stripTypeScriptTypes(await readFile(join(PUBLIC, 'page.ts'), 'utf8')) }],
  ['/caprasimo.woff2', { type: 'font/woff2', body: await readFile(join(PUBLIC, 'caprasimo.woff2')) }],
]);
let restingUntil = 0;

const work = () => hourly().catch((error) => console.error(error));
type Answer = [status: number, body: SweaterView | { worked: boolean } | { error: string }];

const view = ({ patches, waiting, decisions }: Sweater): SweaterView => {
  const last = decisions?.at(-1);
  return { svg: drawSweater(patches), patches, waiting, decision: last && { at: last.at, line: last.line } };
};

async function knitOne(id: number): Promise<Answer> {
  if (Date.now() < restingUntil) return [429, { error: 'Gary is still threading the needle. Try again in a few seconds.' }];
  restingUntil = Date.now() + REST_MS;
  const { state, fresh } = await knit(1, id);
  if (fresh.length && process.env.VOICE_API) voice(fresh[0]).catch((error) => console.error(error)); // a head start, for whoever is listening
  if (fresh.length) return [200, { ...view(state), fresh: fresh[0].id }];
  restingUntil = 0;
  return [409, { error: id ? 'That one is already on the sweater, or Gary lost it. Reload the page to check.' : 'Gary has copied everyone he knows about. He looks for new projects every hour.' }];
}

export const server = createServer(async (req, res) => {
  const { pathname, searchParams } = new URL(req.url ?? '/', 'http://localhost');
  const send = (status: number, type: string, body: string | Buffer) => res.writeHead(status, { 'content-type': type, 'x-content-type-options': 'nosniff' }).end(body);
  try {
    const file = req.method === 'GET' && FILES.get(pathname);
    if (file) return send(200, file.type, file.body);
    if (req.method === 'GET' && (pathname === '/' || pathname === '/card.png')) {
      const repo = searchParams.get('patch');
      const patch = preview(repo, repo ? await remember() : undefined);
      if (pathname === '/card.png') return send(200, 'image/png', card(patch));
      return send(200, 'text/html; charset=utf-8', page.replace('<!-- preview -->', () => tags(patch)));
    }
    if (req.method === 'GET' && pathname === '/voice') {
      const patch = (await remember()).patches.find((p) => p.id === Number(searchParams.get('id')));
      if (patch) return send(200, 'audio/mpeg', await voice(patch));
    }
    const [status, body]: Answer =
      req.method === 'GET' && pathname === '/sweater' ? [200, view(await remember())]
      : req.method === 'POST' && pathname === '/knit' ? await knitOne(Number(searchParams.get('id')))
      : req.method === 'POST' && pathname === '/hourly' ? [200, { worked: await hourly() }]
      : [404, { error: 'Nothing here.' }];
    send(status, 'application/json', JSON.stringify(body));
  } catch (error) {
    console.error(error);
    send(500, 'application/json', JSON.stringify({ error: 'Gary dropped a stitch. Reload the page.' }));
  }
});

if (import.meta.main) {
  const port = Number(process.env.PORT ?? 3000);
  server.listen(port, process.env.HOST ?? '127.0.0.1', () => console.log(`The Copycat Sweater: http://localhost:${port}`));
  work();
  setInterval(work, 60_000); // checks every minute, so an hour missed while asleep is caught on waking
}
