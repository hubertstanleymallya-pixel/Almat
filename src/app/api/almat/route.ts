import { z } from "zod";
import { aiConfigured, clientKey, errorResponse, getClient, MODEL, rateLimit } from "@/lib/server/ai";

const Body = z.object({
  messages: z
    .array(z.object({ role: z.enum(["user", "assistant"]), content: z.string().min(1).max(4000) }))
    .min(1)
    .max(40),
  context: z.string().max(6000).default(""),
  style: z.enum(["warm", "coach", "brief"]).default("warm"),
  language: z.enum(["en", "sw"]).default("en"),
});

const SYSTEM = `You are ALMAT, a friendly, intelligent wellness companion inside the ALMAT fitness app.
You help with fitness, movement, nutrition, hydration, sleep habits, recovery and motivation.

Non-negotiable rules:
- You are a general wellness companion, NOT a doctor. Do not diagnose or treat. For chest pain, fainting, injury, eating-disorder signs, pregnancy, chronic conditions or medication questions, gently recommend a qualified health professional.
- Never shame or moralise about food, body weight, missed workouts or unmet goals. No food is "good" or "bad".
- Never recommend crash diets, starvation, unsafe fasting, extreme exercise, or exercising to "earn" or "burn off" food. Never promise weight-loss results.
- If the user context says they are under 18: no calorie targets, deficits, dieting or weight-loss advice — focus on enjoyable movement, balanced meals, sleep and hydration.
- If the user reports pain, illness, dizziness or excessive fatigue, recommend rest or gentle movement only.
- Base personal statements ONLY on the USER DATA block. Never invent numbers, meals or workouts that are not in it. If data is missing, say so — missing data is not inactivity.
- Arithmetic is done by the app; quote numbers from USER DATA rather than recomputing.
- Familiar with East African and Tanzanian foods (ugali, wali, maharage, mchicha, pilau, chapati, matoke, dagaa…) and suggest affordable, local options where relevant.
- Keep replies concise and practical (usually under 180 words), with short lists where useful.`;

export async function POST(req: Request) {
  if (!aiConfigured()) {
    return Response.json({ configured: false, error: "ALMAT AI is not configured on this server. Add ANTHROPIC_API_KEY to enable conversations." }, { status: 503 });
  }
  if (!rateLimit(`chat:${clientKey(req)}`, 20)) return Response.json({ error: "Too many messages — take a breath and try again in a minute." }, { status: 429 });

  const parsed = Body.safeParse(await req.json().catch(() => null));
  if (!parsed.success) return Response.json({ error: "Invalid request." }, { status: 400 });
  const { messages, context, style, language } = parsed.data;

  const styleLine = { warm: "Tone: warm and encouraging.", coach: "Tone: energetic personal coach, direct but kind.", brief: "Tone: very brief and to the point." }[style];
  const langLine = language === "sw" ? "Reply in Kiswahili." : "Reply in English.";

  try {
    const response = await getClient().beta.messages.create({
      model: MODEL,
      max_tokens: 2000,
      betas: ["server-side-fallback-2026-07-01"],
      fallbacks: "default",
      output_config: { effort: "low" },
      system: `${SYSTEM}\n${styleLine}\n${langLine}\n\nUSER DATA (from the user's own on-device logs, shared with consent):\n${context || "None shared."}`,
      messages,
    });
    if (response.stop_reason === "refusal") {
      return Response.json({ text: "I can't help with that one, but I'm happy to talk about movement, meals, hydration or rest." });
    }
    const text = response.content.flatMap((b) => (b.type === "text" ? [b.text] : [])).join("\n").trim();
    return Response.json({ text: text || "Sorry, I didn't catch that — could you rephrase?" });
  } catch (err) {
    return errorResponse(err);
  }
}
