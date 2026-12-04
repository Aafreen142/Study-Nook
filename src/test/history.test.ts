import { describe, expect, it } from "vitest";
import { addReview, masteryPct } from "@/lib/history";

describe("study history", () => {
  it("counts each review on the same day and keeps the latest mastery", () => {
    let h = addReview([], "2026-12-01", 1, 10);
    h = addReview(h, "2026-12-01", 3, 10);
    expect(h).toEqual([{ day: "2026-12-01", studied: 2, mastered: 3, total: 10 }]);
  });
  it("starts a new row on a new day", () => {
    const h = addReview(addReview([], "2026-12-01", 1, 10), "2026-12-02", 5, 10);
    expect(h.map((d) => d.studied)).toEqual([1, 1]);
    expect(masteryPct(h[1]!)).toBe(50);
  });
});
