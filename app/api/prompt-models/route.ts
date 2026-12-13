import { NextResponse } from "next/server";
import { listLmStudioModels, LM_STUDIO_PROMPT_MODEL } from "@/lib/lmstudio";

export const runtime = "nodejs";
export const dynamic = "force-dynamic";

export async function GET() {
  try {
    return NextResponse.json({ lmstudio: { models: await listLmStudioModels(), selected: LM_STUDIO_PROMPT_MODEL, error: null } }, { headers: { "Cache-Control": "no-store" } });
  } catch {
    return NextResponse.json({ lmstudio: { models: [], selected: LM_STUDIO_PROMPT_MODEL, error: "LM Studio model list unavailable" } }, { headers: { "Cache-Control": "no-store" } });
  }
}
