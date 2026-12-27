// Finds public Hack-mas projects. Everything it returns was written by strangers: show it, never obey it.
import { z } from 'zod';
import { isRepoName, type Project, type RepoName } from './project.ts';

const API = process.env.GITHUB_API ?? 'https://api.github.com'; // on a Sprite: the GitHub connector's gateway URL
const QUERIES = ['"hack-mas" fly', 'hackmas fly'].map((q) => `${q} is:public in:name,description,readme created:>=2026-12-20`);

const foundRepo = z.object({
  id: z.number(),
  full_name: z.string(),
  description: z.string().nullable(),
  fork: z.boolean(),
  private: z.boolean(), // the connector signs in as the owner, who can see private projects
  created_at: z.string(),
});
type FoundRepo = z.infer<typeof foundRepo>;
const searchAnswer = z.object({ items: z.array(foundRepo) });

const clean = (text: string | null) => (text ?? '').replace(/[\p{C}\s]+/gu, ' ').trim();

export function isEntry(repo: FoundRepo): repo is FoundRepo & { full_name: RepoName } {
  const text = `${repo.full_name.split('/')[1]} ${clean(repo.description)}`;
  const saysFly = /\bfly\b|sprite/i.test(text);
  return isRepoName(repo.full_name) && !repo.fork && !repo.private
    && (saysFly || (/hack-?\s?mas/i.test(text) && !/context\.dev|creem/i.test(text))) // Context.dev runs its own "Hackmas"
    && !/demo[- ](target|shop|repo)|hack-mas demo\b|cardwall|-demo\b/i.test(text); // props for other entries
}

export async function findProjects(): Promise<Project[]> {
  const found = new Map<number, Project>();
  for (const q of QUERIES) {
    for (let page = 1; page <= 10; page++) { // GitHub search stops at 1,000 results
      const url = `${API}/search/repositories?${new URLSearchParams({ q, sort: 'updated', per_page: '100', page: String(page) })}`;
      const res = await fetch(url, { headers: { accept: 'application/vnd.github+json', 'user-agent': 'copycat-sweater' }, signal: AbortSignal.timeout(20_000) });
      if (!res.ok) throw new Error(`GitHub search answered ${res.status}`);
      const { items } = searchAnswer.parse(await res.json());
      for (const repo of items) {
        if (isEntry(repo)) found.set(repo.id, { id: repo.id, repo: repo.full_name, about: clean(repo.description).slice(0, 200), made: repo.created_at });
      }
      if (items.length < 100) break;
    }
  }
  return [...found.values()].sort((a, b) => a.made.localeCompare(b.made));
}
