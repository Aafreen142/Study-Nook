import { z } from "zod";
import type { Deck } from "./decks";
import type { DayStat } from "./history";

const progress = z.object({ box: z.number().int().min(0).max(5), seen: z.number().int().nonnegative() });
const diagram = z.object({ title: z.string(), steps: z.array(z.object({ label: z.string(), detail: z.string(), evidence: z.string(), connection: z.string() })) });
const deck = z.object({
  id: z.string().min(1), name: z.string(), course: z.string(), sourceText: z.string(),
  diagrams: z.array(diagram).optional(),
  cards: z.array(z.object({ id: z.string(), front: z.string(), back: z.string(), topic: z.string(), progress })),
  createdAt: z.number(), sessions: z.number().int().nonnegative(), lastQuizScore: z.number().optional(),
}).transform(({ diagrams, lastQuizScore, ...required }): Deck => ({
  ...required,
  ...(diagrams === undefined ? {} : { diagrams }),
  ...(lastQuizScore === undefined ? {} : { lastQuizScore }),
}));
export const workspaceSchema = z.object({
  decks: z.array(deck),
  history: z.array(z.object({ day: z.string().regex(/^\d{4}-\d{2}-\d{2}$/), studied: z.number().int().nonnegative(), mastered: z.number().int().nonnegative(), total: z.number().int().nonnegative() })),
  browserImports: z.array(z.string()).default([]),
});
export type Workspace = { decks: Deck[]; history: DayStat[]; browserImports: string[] };
export const emptyWorkspace = (): Workspace => ({ decks: [], history: [], browserImports: [] });
export const same = (a: unknown, b: unknown) => JSON.stringify(a) === JSON.stringify(b);

/** Rebase independent device changes; never silently replace a concurrently edited deck. */
export function reconcile(base: Workspace, local: Workspace, remote: Workspace): { workspace: Workspace; conflicts: string[] } {
  const ids = new Set([...base.decks, ...local.decks, ...remote.decks].map(d => d.id));
  const conflicts: string[] = [];
  const decks: Deck[] = [];
  for (const id of ids) {
    const b = base.decks.find(d => d.id === id);
    const l = local.decks.find(d => d.id === id);
    const r = remote.decks.find(d => d.id === id);
    const changed = !same(b, l);
    if (changed && !same(b, r) && !same(l, r)) conflicts.push(id);
    const chosen = changed ? l : r;
    if (chosen) decks.push(chosen);
  }
  const days = new Set([...local.history, ...remote.history].map(h => h.day));
  const history = [...days].sort().map(day => {
    const b = base.history.find(h => h.day === day);
    const l = local.history.find(h => h.day === day);
    const r = remote.history.find(h => h.day === day);
    const delta = Math.max(0, (l?.studied ?? 0) - (b?.studied ?? 0));
    const snapshot = delta > 0 ? l : r;
    return { day, studied: (r?.studied ?? 0) + delta, mastered: snapshot?.mastered ?? 0, total: snapshot?.total ?? 0 };
  }).slice(-365);
  return { workspace: { decks: decks.sort((a, b) => b.createdAt - a.createdAt), history, browserImports: [...new Set([...remote.browserImports, ...local.browserImports])] }, conflicts };
}

export function importBrowser(workspace: Workspace, guest: Workspace, browserId: string): Workspace {
  if (workspace.browserImports.includes(browserId)) return workspace;
  const existing = new Set(workspace.decks.map(d => d.id));
  const incoming = guest.decks.filter(d => !existing.has(d.id));
  // Import only once per browser/account. Account cards win when a deck already exists.
  const merged = reconcile(emptyWorkspace(), { ...guest, decks: incoming }, workspace).workspace;
  return { ...merged, browserImports: [...new Set([...workspace.browserImports, browserId])] };
}