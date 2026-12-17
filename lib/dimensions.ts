import { MAX_PIXELS, SIZE_LONG_EDGE } from "./comfy-config";

export const ASPECT_RATIOS = ["1:1", "4:3", "3:2", "16:9", "3:4", "2:3", "9:16"] as const;
export type AspectRatio = typeof ASPECT_RATIOS[number];

export class PixelLimitError extends Error {
  constructor(public width: number, public height: number) {
    super(`Computed image has ${width * height} pixels; maximum is ${MAX_PIXELS}.`);
    this.name = "PixelLimitError";
  }
  get pixelCount() { return this.width * this.height; }
}

export function resolveDimensions(ratio: unknown = "1:1", longEdge: unknown = 512): {width: number; height: number} {
  if (!ASPECT_RATIOS.some(value => value === ratio)) throw new Error("Unknown aspect ratio.");
  const edge = Number(longEdge);
  if (!SIZE_LONG_EDGE.some(value => value === edge)) throw new Error("Unknown long-edge size.");
  const [w, h] = (ratio as string).split(":").map(Number);
  const snap = (value: number) => Math.round(value / 16) * 16;
  const width = snap(edge * w / Math.max(w, h));
  const height = snap(edge * h / Math.max(w, h));
  if (width * height > MAX_PIXELS) throw new PixelLimitError(width, height);
  return { width, height };
}
