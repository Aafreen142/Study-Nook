import { useSyncExternalStore } from "react";

/** One row per calendar day: cards reviewed that day and mastery snapshot at the end of it. */
export type DayStat = { day: string; studied: number; mastered: number; total: number };

const KEY = "studynook.history.v1";
let activeKey = KEY;
let onChange: (() => void) | undefined;
const listeners = new Set<() => void>();
let cache: DayStat[] | null = null;

export function dayKey(d = new Date()): string {
  return `${d.getFullYear()}-${String(d.getMonth() + 1).padStart(2, "0")}-${String(d.getDate()).padStart(2, "0")}`;
}

/** Pure: add one review to the given day and update its mastery snapshot. */
export function addReview(history: DayStat[], day: string, mastered: number, total: number): DayStat[] {
  const last = history[history.length - 1];
  if (last && last.day === day) return [...history.slice(0, -1), { day, studied: last.studied + 1, mastered, total }];
  return [...history, { day, studied: 1, mastered, total }].slice(-365);
}

export function masteryPct(s: DayStat): number {
  return s.total === 0 ? 0 : Math.round((s.mastered / s.total) * 100);
}

function read(): DayStat[] {
  if (cache) return cache;
  try { cache = JSON.parse(localStorage.getItem(activeKey) ?? "[]") as DayStat[]; } catch { cache = []; }
  return cache;
}

export function recordReview(mastered: number, total: number) {
  cache = addReview(read(), dayKey(), mastered, total);
  try { localStorage.setItem(activeKey, JSON.stringify(cache)); } catch { /* keep in memory */ }
  listeners.forEach((l) => l());
  onChange?.();
}

export const getHistory = () => read();
export function configureHistoryStore(userId: string | null, change?: () => void) {
  activeKey = userId ? `${KEY}.account.${userId}` : KEY;
  cache = null;
  onChange = change;
  listeners.forEach(l => l());
}
export function replaceHistory(history: DayStat[]) {
  cache = history;
  try { localStorage.setItem(activeKey, JSON.stringify(history)); } catch { /* keep in memory */ }
  listeners.forEach(l => l());
}

function subscribe(l: () => void) {
  listeners.add(l);
  return () => { listeners.delete(l); };
}

export function useHistory(): DayStat[] | null {
  return useSyncExternalStore(subscribe, read, () => null);
}
