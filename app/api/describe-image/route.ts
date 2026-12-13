import { NextResponse } from "next/server";
import { describeLocalImage } from "@/lib/lmstudio";

export async function POST(req: Request) {
  const formData = await req.formData();
  const file = formData.get("image");
  if (!(file instanceof File)) return NextResponse.json({ error: "No image provided" }, { status: 400 });
  if (!file.type.startsWith("image/")) return NextResponse.json({ error: "Please upload an image file" }, { status: 400 });
  if (file.size > 10 * 1024 * 1024) return NextResponse.json({ error: "Image too large (max 10MB)" }, { status: 413 });
  try {
    const base64 = Buffer.from(await file.arrayBuffer()).toString("base64");
    return NextResponse.json(await describeLocalImage(`data:${file.type};base64,${base64}`));
  } catch (error) {
    return NextResponse.json({ error: error instanceof Error ? error.message : "LM Studio could not describe the image." }, { status: 503 });
  }
}
