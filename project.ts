import { z } from 'zod';

export type RepoName = string & { readonly __brand: 'RepoName' };
// Only GitHub's own name characters, so a RepoName is safe in a link or an SVG attribute.
export const isRepoName = (name: string): name is RepoName => /^[\w.-]+\/[\w.-]+$/.test(name);
const repoName = z.custom<RepoName>((value) => typeof value === 'string' && isRepoName(value));

export const KINDS = ['grandma', 'sweater', 'bounty', 'guard', 'receipt', 'clock', 'elf', 'voice', 'branch', 'box', 'butler', 'mystery', 'robot'] as const;
export type Kind = (typeof KINDS)[number];

const project = z.object({ id: z.number(), repo: repoName, about: z.string(), made: z.string() });
const patch = project.extend({ kind: z.enum(KINDS), note: z.string(), knitted: z.string(), stock: z.literal(true).optional() });
export const choice = z.object({
  ids: z.array(z.int().positive()).length(4).refine((ids) => new Set(ids).size === ids.length),
  line: z.string().trim().min(10).max(140)
    .regex(/^[\p{L}\p{M}\p{N} .,?'’"“”:;()]+$/u)
    .refine((line) => !/https?:|www\.|\w\.\w/i.test(line)),
});
const decision = choice.extend({ at: z.iso.datetime() });
export const sweaterFile = z.object({
  patches: z.array(patch), waiting: z.array(project), shift: z.string().optional(), decisions: z.array(decision).max(24).optional(),
});

export type Project = z.infer<typeof project>;
export type Patch = z.infer<typeof patch>;
export type Decision = z.infer<typeof decision>;
export type Sweater = z.infer<typeof sweaterFile>;
export type SweaterView = Pick<Sweater, 'patches' | 'waiting'> & { svg: string; fresh?: number; decision?: Pick<Decision, 'at' | 'line'> };
