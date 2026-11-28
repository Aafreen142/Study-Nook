import { generateResponse, GatewayError, PaymentRequiredError, RateLimitError } from "@lovable.dev/ai-gateway";

export type ContentPart =
  | { type: "input_text"; text: string }
  | { type: "input_image"; image_url: string; detail: "auto" };

export async function generateJSON<T>(
  instructions: string,
  content: ContentPart[],
  name: string,
  schema: Record<string, unknown>,
): Promise<{ data: T } | { error: string }> {
  try {
    const res = await generateResponse({
      model: "openai/gpt-6-astra",
      instructions,
      input: [{ role: "user", content }],
      text: { format: { type: "json_schema", name, schema, strict: true } },
    });
    let text = "";
    for (const item of res.output ?? []) {
      if (item.type === "message") {
        for (const c of item.content) if (c.type === "output_text") text += c.text;
      }
    }
    if (!text) return { error: "The AI didn't return anything. Please try again." };
    return { data: JSON.parse(text) as T };
  } catch (e) {
    console.error("AI generation failed", e);
    if (e instanceof PaymentRequiredError) return { error: "AI credits have run out. Add credits to keep generating." };
    if (e instanceof RateLimitError) return { error: "Lots of requests right now. Please wait a moment and try again." };
    if (e instanceof GatewayError) return { error: "The AI couldn't finish this request. Please try again." };
    return { error: "Something went wrong while generating. Please try again." };
  }
}
