import { describe, expect, it } from "vitest";
import { workspaceSchema } from "@/lib/workspace";
import type { Deck } from "@/lib/decks";

const original = { id: "course-1", name: "Governance", course: "Lecture", sourceText: "Course notes", cards: [], createdAt: 1, sessions: 0 };
describe("account deck parsing", () => {
  it("keeps older decks compatible without optional diagram or quiz fields", () => {
    const parsed = workspaceSchema.parse({ decks: [original], history: [] });
    const decks: Deck[] = parsed.decks;
    expect(decks).toEqual([original]);
    expect(Object.hasOwn(decks[0] ?? {}, "diagrams")).toBe(false);
    expect(Object.hasOwn(decks[0] ?? {}, "lastQuizScore")).toBe(false);
  });
  it("removes explicit undefined fields rather than returning invalid optional properties", () => {
    const parsed = workspaceSchema.parse({ decks: [{ ...original, diagrams: undefined, lastQuizScore: undefined }], history: [] });
    expect(Object.keys(parsed.decks[0] ?? {})).toEqual(Object.keys(original));
  });
  it("preserves saved diagrams and quiz scores", () => {
    const extras = { diagrams: [{ title: "Course process", steps: [{ label: "Plan", detail: "Make a plan", evidence: "Plan", connection: "Then" }] }], lastQuizScore: 80 };
    const parsed = workspaceSchema.parse({ decks: [{ ...original, ...extras }], history: [] });
    expect(parsed.decks[0]?.diagrams).toEqual(extras.diagrams);
    expect(parsed.decks[0]?.lastQuizScore).toBe(80);
  });
});