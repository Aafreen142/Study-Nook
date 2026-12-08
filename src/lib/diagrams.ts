import { z } from "zod";

const stepSchema = z.object({
  label: z.string().trim().min(1).max(100),
  detail: z.string().trim().min(1).max(300),
  evidence: z.string().trim().min(1).max(1000),
  connection: z.string().trim().max(100),
});

const diagramSchema = z.object({
  title: z.string().trim().min(1).max(120),
  steps: z.array(stepSchema).min(2).max(6),
});

export type MaterialDiagram = z.infer<typeof diagramSchema>;

export const diagramsJSONSchema = {
  type: "array",
  items: {
    type: "object",
    additionalProperties: false,
    required: ["title", "steps"],
    properties: {
      title: { type: "string" },
      steps: {
        type: "array",
        items: {
          type: "object",
          additionalProperties: false,
          required: ["label", "detail", "evidence", "connection"],
          properties: {
            label: { type: "string" },
            detail: { type: "string" },
            evidence: { type: "string" },
            connection: { type: "string" },
          },
        },
      },
    },
  },
};

const normalize = (text: string) => text.replace(/\s+/g, " ").trim();

/** Reject malformed diagrams and quotations absent from the actual materials. */
export function groundedDiagrams(value: unknown, sourceText: string): MaterialDiagram[] {
  if (!Array.isArray(value) || !sourceText.trim()) return [];
  const source = normalize(sourceText);
  return value.flatMap((item) => {
    const parsed = diagramSchema.safeParse(item);
    if (!parsed.success) return [];
    const diagram = parsed.data;
    if (!diagram.steps.every((step, index) =>
      source.includes(normalize(step.evidence)) &&
      (index === diagram.steps.length - 1 || step.connection.length > 0)
    )) return [];
    return [diagram];
  }).slice(0, 3);
}