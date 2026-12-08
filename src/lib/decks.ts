import { useSyncExternalStore } from "react";
import { isMastered, type CardProgress } from "./srs";
import type { MaterialDiagram } from "./diagrams";

export type Card = { id: string; front: string; back: string; topic: string; progress: CardProgress };
export type Deck = {
  id: string;
  name: string;
  course: string;
  sourceText: string;
  diagrams?: MaterialDiagram[];
  cards: Card[];
  createdAt: number;
  sessions: number;
  lastQuizScore?: number;
};

const KEY = "studynook.decks.v1";
let activeKey = KEY;
let ready = true;
let onChange: (() => void) | undefined;
const listeners = new Set<() => void>();
let cache: Deck[] | null = null;

function read(): Deck[] {
  if (cache) return cache;
  try {
    cache = JSON.parse(localStorage.getItem(activeKey) ?? "[]") as Deck[];
  } catch {
    cache = [];
  }
  return cache;
}

function write(decks: Deck[]) {
  cache = decks;
  try {
    localStorage.setItem(activeKey, JSON.stringify(decks));
  } catch {
    // Storage full: keep in memory only, drop the raw source text to save space
    try { localStorage.setItem(activeKey, JSON.stringify(decks.map((d) => ({ ...d, sourceText: d.sourceText.slice(0, 20000) })))); } catch { /* retain in memory */ }
  }
  listeners.forEach((l) => l());
  onChange?.();
}

function subscribe(l: () => void) {
  listeners.add(l);
  const onStorage = (e: StorageEvent) => {
    if (e.key === activeKey) {
      cache = null;
      l();
    }
  };
  window.addEventListener("storage", onStorage);
  return () => {
    listeners.delete(l);
    window.removeEventListener("storage", onStorage);
  };
}

/** null until the browser store is read (during server render). */
export function useDecks(): Deck[] | null {
  return useSyncExternalStore(subscribe, () => ready ? read() : null, () => null);
}

export function configureDeckStore(userId: string | null, loaded: boolean, change?: () => void) {
  activeKey = userId ? `${KEY}.account.${userId}` : KEY;
  ready = loaded;
  cache = null;
  onChange = change;
  listeners.forEach(l => l());
}

export function replaceDecks(decks: Deck[]) {
  const change = onChange;
  onChange = undefined;
  write(decks);
  onChange = change;
}

export function useDeck(id: string): Deck | null | undefined {
  const decks = useDecks();
  if (decks === null) return null;
  return decks.find((d) => d.id === id);
}

export const uid = () => crypto.randomUUID();
export const newProgress = (): CardProgress => ({ box: 0, seen: 0 });

export function saveDeck(deck: Deck) {
  const decks = read();
  const i = decks.findIndex((d) => d.id === deck.id);
  write(i === -1 ? [deck, ...decks] : decks.map((d) => (d.id === deck.id ? deck : d)));
}

export function updateDeck(id: string, fn: (d: Deck) => Deck) {
  write(read().map((d) => (d.id === id ? fn(d) : d)));
}

export function deleteDeck(id: string) {
  write(read().filter((d) => d.id !== id));
}

export function masteredPct(deck: Deck): number {
  if (deck.cards.length === 0) return 0;
  return Math.round((deck.cards.filter((c) => isMastered(c.progress)).length / deck.cards.length) * 100);
}

export function getAllDecks(): Deck[] {
  return read();
}
