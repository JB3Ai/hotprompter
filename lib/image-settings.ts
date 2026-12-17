import { SIZE_LONG_EDGE } from "./comfy-config";
import { resolveDimensions } from "./dimensions";

export const IMAGE_SIZES = SIZE_LONG_EDGE;
export const IMAGE_SAMPLERS = ["euler", "dpmpp_2m"] as const;
export const IMAGE_SCHEDULERS = ["simple", "karras", "beta"] as const;
export const DEFAULT_IMAGE_STEPS = 20;

export function resolveImageSettings(body: Record<string, unknown>) {
  const dimensions = resolveDimensions(body.aspectRatio ?? "1:1", body.longEdge ?? 512);
  const sampler = body.sampler === undefined ? "euler" : body.sampler;
  const scheduler = body.scheduler === undefined ? "simple" : body.scheduler;
  if (!IMAGE_SAMPLERS.some(value => value === sampler)) throw new Error("Unknown sampler.");
  if (!IMAGE_SCHEDULERS.some(value => value === scheduler)) throw new Error("Unknown scheduler.");
  const requestedSteps = body.steps === undefined ? DEFAULT_IMAGE_STEPS : Number(body.steps);
  if (!Number.isFinite(requestedSteps)) throw new Error("Steps must be a finite number.");
  return { ...dimensions,
    sampler: sampler as typeof IMAGE_SAMPLERS[number], scheduler: scheduler as typeof IMAGE_SCHEDULERS[number],
    steps: Math.min(50, Math.max(8, Math.round(requestedSteps))) };
}
