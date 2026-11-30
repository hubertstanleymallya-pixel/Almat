import { connection } from "next/server";
import { aiConfigured } from "@/lib/server/ai";

export async function GET() {
  await connection(); // evaluate per request, never at build time
  return Response.json({ ai: aiConfigured() }, { headers: { "cache-control": "no-store" } });
}
