// Simple Leitner-style spaced repetition.
export type CardProgress = { box: number; seen: number };

export const MASTERED_BOX = 2;
/** How many cards later a "Still learning" card comes back in the same session. */
export const RELEARN_GAP = 3;

export function applyAnswer(p: CardProgress, gotIt: boolean): CardProgress {
  return { box: gotIt ? Math.min(p.box + 1, 5) : 0, seen: p.seen + 1 };
}

export function isMastered(p: CardProgress): boolean {
  return p.box >= MASTERED_BOX;
}

/** Session order: lowest box (least known) first, so learning cards come up more often. */
export function sessionOrder<T extends { id: string; progress: CardProgress }>(cards: T[]): string[] {
  return [...cards].sort((a, b) => a.progress.box - b.progress.box || a.progress.seen - b.progress.seen).map((c) => c.id);
}

/** After answering the head of the queue, return the next queue. */
export function nextQueue(queue: string[], gotIt: boolean): string[] {
  const [head, ...rest] = queue;
  if (head === undefined) return [];
  if (gotIt) return rest;
  const pos = Math.min(RELEARN_GAP, rest.length);
  return [...rest.slice(0, pos), head, ...rest.slice(pos)];
}
