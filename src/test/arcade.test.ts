import { describe, expect, it } from "vitest";
import { playableCards, shuffle, answerTargets, fireAnswer, initialArcadeState } from "../lib/arcade";
import type { Card } from "../lib/decks";

const first: Card = { id: "a", front: "First", back: "One", topic: "Notes", progress: { box: 0, seen: 0 } };
const second: Card = { ...first, id: "b", front: "Second", back: "Two" };
const cards = [first, second];
describe("flashcard arcade", () => {
  it("a correct target earns 100 points and clears a wave without changing mastery", () => {
    expect(fireAnswer(initialArcadeState, first, "One")).toEqual({ score: 100, lives: 3, streak: 1, cleared: 1 });
    expect(first.progress).toEqual({ box: 0, seen: 0 });
  });
  it("consecutive hits earn a capped streak bonus", () => {
    const once = fireAnswer(initialArcadeState, first, "One");
    expect(fireAnswer(once, second, "Two").score).toBe(225);
    expect(fireAnswer({ ...once, streak: 8 }, second, "Two").score).toBe(300);
  });
  it("a miss loses one life, resets the streak, and keeps the current wave", () => {
    expect(fireAnswer({ score: 100, lives: 2, streak: 1, cleared: 1 }, second, "One")).toEqual({ score: 100, lives: 1, streak: 0, cleared: 1 });
  });
  it("three misses end the game and no more shots can score", () => {
    let state = initialArcadeState;
    for (let i = 0; i < 3; i++) state = fireAnswer(state, first, "Two");
    expect(state.lives).toBe(0);
    expect(fireAnswer(state, first, "One")).toBe(state);
  });
  it("targets use distinct answers from the deck and include the correct answer", () => {
    const targets = answerTargets(first, [...cards, { ...second, id: "c" }], () => 0);
    expect(targets.sort()).toEqual(["One", "Two"]);
  });
  it("leaves incomplete cards out of the game", () => {
    expect(playableCards([...cards, { ...first, id: "empty", back: " " }])).toEqual(cards);
  });
  it("shuffles without changing or dropping source cards", () => {
    expect(shuffle(cards, () => 0)).toEqual([second, first]);
    expect(cards.map(card => card.id)).toEqual(["a", "b"]);
  });
});
