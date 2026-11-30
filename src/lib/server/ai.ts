import "server-only";
import Anthropic from "@anthropic-ai/sdk";

export const MODEL = process.env.ALMAT_MODEL || "claude-opus-5-5";

export function aiConfigured(): boolean {
  return Boolean(process.env.ANTHROPIC_API_KEY || process.env.ANTHROPIC_AUTH_TOKEN);
}

let client: Anthropic | null = null;
export function getClient(): Anthropic {
  if (!client) client = new Anthropic();
  return client;
}

// Minimal in-memory sliding-window limiter. Per instance only — swap for a shared store
// (e.g. Redis/Upstash) in production deployments with many instances.
const hits = new Map<string, number[]>();
export function rateLimit(key: string, max = 20, windowMs = 60_000): boolean {
  const now = Date.now();
  const arr = (hits.get(key) ?? []).filter((t) => now - t < windowMs);
  if (arr.length >= max) { hits.set(key, arr); return false; }
  arr.push(now);
  hits.set(key, arr);
  return true;
}

export function clientKey(req: Request): string {
  return req.headers.get("x-forwarded-for")?.split(",")[0].trim() || "local";
}

export function errorResponse(err: unknown): Response {
  if (err instanceof Anthropic.RateLimitError) return Response.json({ error: "ALMAT is busy right now. Please try again in a minute." }, { status: 429 });
  if (err instanceof Anthropic.AuthenticationError) return Response.json({ error: "The AI service key is invalid. Check ANTHROPIC_API_KEY on the server." }, { status: 503 });
  if (err instanceof Anthropic.BadRequestError) return Response.json({ error: "The request couldn't be processed." }, { status: 400 });
  if (err instanceof Anthropic.APIError) return Response.json({ error: `AI service error (${err.status ?? "network"}).` }, { status: 502 });
  console.error(err);
  return Response.json({ error: "Unexpected server error." }, { status: 500 });
}
