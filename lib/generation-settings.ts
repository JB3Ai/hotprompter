import { SIZE_LONG_EDGE } from "./comfy-config";
import { ASPECT_RATIOS, resolveDimensions, type AspectRatio } from "./dimensions";
import { IMAGE_SAMPLERS, IMAGE_SCHEDULERS, DEFAULT_IMAGE_STEPS } from "./image-settings";
import { comboValues, type ObjectInfo } from "./comfy-encoder";

export type GenerationSettings = {
  aspectRatio: AspectRatio;
  longEdge: typeof SIZE_LONG_EDGE[number];
  sampler: "euler" | "dpmpp_2m";
  scheduler: "simple" | "karras" | "beta";
  steps: number;
  cfg: number;
  seed: number | null;
  finishing: boolean;
  loras: string[];
  loraWeights: Record<string, number>;
};

export const DEFAULT_SETTINGS: GenerationSettings = {
  aspectRatio: "1:1", longEdge: 512, sampler: "euler", scheduler: "simple",
  steps: DEFAULT_IMAGE_STEPS, cfg: 1, seed: null, finishing: false, loras: [], loraWeights: {}
};

/** Generation controls are separate from string-only prompt fields and preset rotaries. */
export function generationSettingsSchema(info: ObjectInfo) {
  return { aspectRatios: ASPECT_RATIOS, longEdges: SIZE_LONG_EDGE,
    samplers: IMAGE_SAMPLERS, schedulers: IMAGE_SCHEDULERS,
    loras: { multiple: true, maxSelections: 3, options: comboValues(info, "LoraLoaderModelOnly", "lora_name") } };
}

export function validateSettings(raw: unknown, loraNames: string[]): GenerationSettings {
  if (!raw || typeof raw !== "object" || Array.isArray(raw)) throw new Error("Invalid generation settings.");
  const body = raw as Record<string, unknown>;
  const settings = { ...DEFAULT_SETTINGS, ...body, loras: body.loras ?? [] };
  if (!ASPECT_RATIOS.some(value => value === settings.aspectRatio)) throw new Error("Unknown aspect ratio.");
  if (!SIZE_LONG_EDGE.some(value => value === settings.longEdge)) throw new Error("Unknown long-edge size.");
  if (!IMAGE_SAMPLERS.some(value => value === settings.sampler)) throw new Error("Unknown sampler.");
  if (!IMAGE_SCHEDULERS.some(value => value === settings.scheduler)) throw new Error("Unknown scheduler.");
  if (typeof settings.steps !== "number" || !Number.isFinite(settings.steps)) throw new Error("Invalid steps.");
  if (typeof settings.cfg !== "number" || !Number.isFinite(settings.cfg) || settings.cfg < 1 || settings.cfg > 6) throw new Error("CFG must be between 1 and 6.");
  if (settings.seed !== null && (typeof settings.seed !== "number" || !Number.isInteger(settings.seed) || settings.seed < 0 || settings.seed > 0xffff_ffff)) throw new Error("Invalid seed.");
  if (typeof settings.finishing !== "boolean") throw new Error("Invalid finishing flag.");
  if (Array.isArray(settings.loras)) for (const name of settings.loras) {
    if (typeof name === "string" && !loraNames.includes(name)) throw new Error(`Unknown LoRA: ${name}`);
  }
  if (!Array.isArray(settings.loras) || settings.loras.length > 3 ||
      settings.loras.some(name => typeof name !== "string" || !loraNames.includes(name)) ||
      new Set(settings.loras).size !== settings.loras.length) throw new Error("Select up to three distinct installed LoRAs.");
  resolveDimensions(settings.aspectRatio, settings.longEdge);
  const weights = body.loraWeights ?? {};
  if (!weights || typeof weights !== "object" || Array.isArray(weights)) throw new Error("Invalid LoRA weights.");
  const loraWeights: Record<string, number> = {};
  for (const name of settings.loras) {
    const weight = (weights as Record<string, unknown>)[name] ?? 0.8;
    if (typeof weight !== "number" || !Number.isFinite(weight) || weight < 0 || weight > 1) throw new Error(`Invalid LoRA weight: ${name}`);
    loraWeights[name] = weight;
  }
  return { aspectRatio: settings.aspectRatio as AspectRatio, longEdge: settings.longEdge as GenerationSettings['longEdge'],
    sampler: settings.sampler as GenerationSettings['sampler'], scheduler: settings.scheduler as GenerationSettings['scheduler'],
    steps: Math.min(50, Math.max(8, Math.round(settings.steps))), cfg: settings.cfg, seed: settings.seed,
    finishing: settings.finishing, loras: [...settings.loras] as string[], loraWeights };
}
