import { NextResponse } from "next/server";
import { prisma } from "@/lib/db";
import { migrateDraft, sanitizeDraft } from "@/lib/options";
import { buildPrompt, validatePrompt } from "@/lib/prompt";

export async function GET() {
  const presets = await prisma.preset.findMany({ orderBy: { createdAt: "desc" } });
  try {
    const migrated = presets.map(preset => {
      const stored: unknown = JSON.parse(preset.draft);
      if (!stored || typeof stored !== "object" || Array.isArray(stored)
        || Object.values(stored).some(value => typeof value !== "string")) {
        throw new Error("Stored preset draft is invalid.");
      }
      const draft = migrateDraft(stored as Record<string, string>);
      const prompt = buildPrompt(draft, { allowExplicit: true });
      const validation = validatePrompt(prompt);
      if (!validation.allowed) throw new Error(validation.reason ?? "Stored preset failed validation.");
      return { ...preset, draft: JSON.stringify(draft), prompt };
    });
    return NextResponse.json({ presets: migrated });
  } catch {
    return NextResponse.json({ error: "A stored preset could not be migrated or validated." }, { status: 500 });
  }
}

export async function POST(req: Request) {
  const body = await req.json();
  const name = String(body?.name ?? "").trim().slice(0, 80);
  
  if (!name) return NextResponse.json({ error: "Name required" }, { status: 400 });

  const allowExplicit = process.env.ALLOW_EXPLICIT === "true";
  const draft = sanitizeDraft(body?.draft, allowExplicit);
  const prompt = buildPrompt(draft, { allowExplicit });
  const validation = validatePrompt(prompt);

  if (!validation.allowed) {
    return NextResponse.json({ error: validation.reason }, { status: 422 });
  }

  const preset = await prisma.preset.create({
    data: { name, draft: JSON.stringify(draft), prompt }
  });

  return NextResponse.json({ preset }, { status: 201 });
}
