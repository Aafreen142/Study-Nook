import type { Card } from "./decks";

export function playableCards(cards: Card[]): Card[] {
  return cards.filter(card => card.front.trim() && card.back.trim());
}

export function shuffle<T>(items: T[], random: () => number = Math.random): T[] {
  const result = [...items];
  for (let i = result.length - 1; i > 0; i--) {
    const j = Math.floor(random() * (i + 1));
    const a = result[i];
    const b = result[j];
    if (a !== undefined && b !== undefined) { result[i] = b; result[j] = a; }
  }
  return result;
}

export function answerTargets(question: Card, cards: Card[], random: () => number = Math.random): string[] {
  const distractors = [...new Set(cards.map(card => card.back.trim()))].filter(answer => answer !== question.back.trim());
  return shuffle([question.back.trim(), ...shuffle(distractors, random).slice(0, 2)], random);
}

export type ArcadeState = { score: number; lives: number; streak: number; cleared: number };
export const initialArcadeState: ArcadeState = { score: 0, lives: 3, streak: 0, cleared: 0 };

export function fireAnswer(state: ArcadeState, question: Card, answer: string): ArcadeState {
  if (state.lives <= 0) return state;
  if (answer.trim() !== question.back.trim()) return { ...state, lives: state.lives - 1, streak: 0 };
  const streak = state.streak + 1;
  return { ...state, score: state.score + 100 + Math.min(streak - 1, 4) * 25, streak, cleared: state.cleared + 1 };
}
