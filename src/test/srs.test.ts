import { describe, it, expect } from "vitest";
import { applyAnswer, nextQueue, sessionOrder, isMastered } from "../lib/srs";

describe("spaced repetition", () => {
  it("Still learning brings the card back sooner, within the session", () => {
    expect(nextQueue(["a", "b", "c", "d", "e"], false)).toEqual(["b", "c", "d", "a", "e"]);
  });
  it("Got it removes the card from the session", () => {
    expect(nextQueue(["a", "b"], true)).toEqual(["b"]);
  });
  it("Still learning resets the box so the card comes first next session", () => {
    const p = applyAnswer({ box: 3, seen: 4 }, false);
    expect(p.box).toBe(0);
    const order = sessionOrder([
      { id: "x", progress: { box: 2, seen: 1 } },
      { id: "y", progress: p },
    ]);
    expect(order[0]).toBe("y");
  });
  it("two Got its in a row master a card", () => {
    const p = applyAnswer(applyAnswer({ box: 0, seen: 0 }, true), true);
    expect(isMastered(p)).toBe(true);
    expect(isMastered(applyAnswer({ box: 0, seen: 0 }, true))).toBe(false);
  });
});
