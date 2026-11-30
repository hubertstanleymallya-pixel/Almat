// ALMAT Vision — recognises foods in a photo, a nutrition label, or a text/voice
// description. The model only identifies items and estimates portions; it maps items to
// the ALMAT reference table where possible. Nutrient totals are computed on the client
// with deterministic functions. Where no reference match exists the model's per-100 g
// values are returned and labelled "AI estimate". Images are not stored.
import type Anthropic from "@anthropic-ai/sdk";
import { z } from "zod";
import { zodOutputFormat } from "@anthropic-ai/sdk/helpers/zod";
import { aiConfigured, clientKey, errorResponse, getClient, MODEL, rateLimit } from "@/lib/server/ai";
import { FOODS } from "@/lib/foods";

const Body = z.object({
  mode: z.enum(["photo", "label", "text"]),
  image: z.string().max(7_000_000).optional(), // base64, ~5 MB image
  mediaType: z.enum(["image/jpeg", "image/png", "image/webp", "image/gif"]).optional(),
  text: z.string().max(2000).optional(),
});

const Per100 = z.object({
  kcal: z.number(), protein: z.number(), carbs: z.number(), fat: z.number(),
  satFat: z.number(), fibre: z.number(), sugar: z.number(), sodium: z.number().describe("mg"),
});

const Result = z.object({
  isFood: z.boolean(),
  items: z.array(
    z.object({
      name: z.string(),
      referenceId: z.string().describe("id from the reference list, or empty string if no good match"),
      estimatedGrams: z.number(),
      confidence: z.number().describe("0 to 1"),
      cookingMethod: z.string(),
      per100: Per100.describe("Your best per-100 g estimate; used only when referenceId is empty"),
    }),
  ),
  questions: z.array(z.string()).describe("Questions to confirm hidden oils, sauces, cooking method or portion"),
  notes: z.string(),
});

export type VisionResult = z.infer<typeof Result>;

const REF = FOODS.map((f) => `${f.id}: ${f.name}${f.sw ? ` / ${f.sw}` : ""}`).join("\n");

export async function POST(req: Request) {
  if (!aiConfigured()) {
    return Response.json({ configured: false, error: "ALMAT Vision is not configured on this server. Add ANTHROPIC_API_KEY, or search foods manually." }, { status: 503 });
  }
  if (!rateLimit(`vision:${clientKey(req)}`, 10)) return Response.json({ error: "Too many scans — please wait a minute." }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  const { mode, image, mediaType, text } = parsed.data;
  if (mode !== "text" && (!image || !mediaType)) return Response.json({ error: "An image is required." }, { status: 400 });
  if (mode === "text" && !text?.trim()) return Response.json({ error: "Describe your meal first." }, { status: 400 });

  const task =
    mode === "label"
      ? "This is a packaged-food nutrition label. Read the per-100 g (or per-100 ml) values exactly as printed and return ONE item. If only per-serving values are printed, convert to per-100 g using the printed serving size and mention that in notes. Set estimatedGrams to one printed serving. Use confidence < 0.6 if any value is unreadable."
      : mode === "photo"
      ? "Identify each visible food on the plate. Estimate each portion in grams from visual cues (plate size, utensils). Do not guess hidden ingredients; instead ask about oil, sauces, sugar or cooking method in questions."
      : "The user described a meal in words. Split it into items and estimate grams for each from the quantities given (or typical portions if none). Ask about anything ambiguous.";

  const content: Anthropic.ContentBlockParam[] = [];
  if (mode !== "text") content.push({ type: "image", source: { type: "base64", media_type: mediaType!, data: image! } });
  content.push({
    type: "text",
    text: `${task}\n\nPrefer mapping items to this reference list (East African dishes are common for this user):\n${REF}\n\n${text ? `User note: ${text}` : ""}\nIf the image is not food, set isFood=false and return no items.`,
  });

  try {
    const response = await getClient().messages.parse({
      model: MODEL,
      max_tokens: 4000,
      output_config: { format: zodOutputFormat(Result), effort: "medium" },
      messages: [{ role: "user", content }],
    });
    if (response.stop_reason === "refusal" || !response.parsed_output) {
      return Response.json({ error: "I couldn't analyse that. Try another photo or search manually." }, { status: 422 });
    }
    const out = response.parsed_output;
    const validIds = new Set(FOODS.map((f) => f.id));
    out.items = out.items
      .filter((i) => i.estimatedGrams > 0 && i.estimatedGrams < 3000)
      .map((i) => ({ ...i, referenceId: validIds.has(i.referenceId) ? i.referenceId : "", confidence: Math.min(1, Math.max(0, i.confidence)) }));
    return Response.json(out);
  } catch (err) {
    return errorResponse(err);
  }
}
