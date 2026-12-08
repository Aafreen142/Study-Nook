import { describe, expect, it } from "vitest";
import { groundedDiagrams } from "@/lib/diagrams";
import { saveDeck, getAllDecks } from "@/lib/decks";

const materials = "Governance sets policies. Stewardship follows these policies to maintain data quality.";
const diagram = {
  title: "Governance and stewardship",
  steps: [
    { label: "Governance", detail: "Sets policies", evidence: "Governance sets policies.", connection: "Policies guide" },
    { label: "Stewardship", detail: "Maintains data quality", evidence: "Stewardship follows these policies to maintain data quality.", connection: "" },
  ],
};

describe("material-based diagrams", () => {
  it("keeps diagrams with supporting quotations from the added materials", () => {
    expect(groundedDiagrams([diagram], materials)).toEqual([diagram]);
  });

  it("rejects a diagram that adds evidence not found in the student's materials", () => {
    const unsupported = { ...diagram, steps: diagram.steps.map((step) => ({ ...step, evidence: "AI automatically enforces governance." })) };
    expect(groundedDiagrams([unsupported], materials)).toEqual([]);
  });

  it("does not invent diagrams without readable materials", () => {
    expect(groundedDiagrams([diagram], " ")).toEqual([]);
  });

  it("accepts quotations despite PDF or OCR line breaks", () => {
    expect(groundedDiagrams([diagram], materials.replaceAll(" ", "\n"))).toEqual([diagram]);
  });

  it("rejects incomplete diagrams rather than rendering broken relationships", () => {
    expect(groundedDiagrams([{ ...diagram, steps: [{ label: "Governance" }] }], materials)).toEqual([]);
  });

  it("saves diagrams with the deck and its original source text", () => {
    saveDeck({ id: "diagram-deck", name: "Governance", course: "Lecture", sourceText: materials, diagrams: [diagram], cards: [], createdAt: 1, sessions: 0 });
    const saved = JSON.parse(localStorage.getItem("studynook.decks.v1") ?? "[]");
    expect(saved).toEqual(expect.arrayContaining([expect.objectContaining({ id: "diagram-deck", sourceText: materials, diagrams: [diagram] })]));
    expect(getAllDecks().find((deck) => deck.id === "diagram-deck")?.diagrams).toEqual([diagram]);
  });
});