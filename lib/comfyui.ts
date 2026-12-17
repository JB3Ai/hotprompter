import { resolveDimensions } from "./dimensions";
import { assertLocalAiUrl } from "./local-comfy-url";
import type { FrozenJob } from "./snapshot";
import { COMFY_MODELS, MAX_PIXELS } from "./comfy-config";
import { FRAMING_TIER } from "./prompt-rules";
export { COMFY_MODELS } from "./comfy-config";

export type ComfyWorkflow = Record<
  string,
  {
    class_type: string;
    inputs: Record<string, unknown>;
    _meta?: { title: string };
  }
>;

export type ComfyImage = {
  filename: string;
  subfolder: string;
  type: "input" | "output" | "temp";
};

export const COMFYUI_URL = (process.env.COMFYUI_URL ?? "http://127.0.0.1:8188")
  .replace(/\/$/, "");

export async function comfyFetch(
  path: string,
  init: RequestInit = {},
  timeoutMs = 10_000
): Promise<Response> {
  assertLocalAiUrl(COMFYUI_URL, "ComfyUI");
  return fetch(`${COMFYUI_URL}${path}`, {
    ...init,
    cache: "no-store",
    signal: AbortSignal.timeout(timeoutMs)
  });
}

export const MIN_CFG_WITH_NEGATIVE = 2.5;

export function resolveCfg(negativePrompt: string, requested: number): number {
  if (!negativePrompt.trim()) return 1;
  if (requested >= MIN_CFG_WITH_NEGATIVE) return requested;
  return 3;
}

/** Framing-based hint, not face detection. Keep the crop within the decoded canvas. */
export function resolveFinishingCrop(width: number, height: number, cameraAngle = "") {
  const tier = FRAMING_TIER[cameraAngle] ?? "medium";
  const [centerY, requestedCrop] = tier === "full" || tier === "wide" ? [0.58, 128]
    : tier === "cowboy" || tier === "medium" ? [0.50, 192] : [0.45, 320];
  const crop = Math.min(Math.round(requestedCrop / 16) * 16, Math.floor(Math.min(width, height) / 16) * 16);
  const x = Math.max(0, Math.min(width - crop, Math.round(0.5 * width) - crop / 2));
  const y = Math.max(0, Math.min(height - crop, Math.round(centerY * height) - crop / 2));
  return { crop, x, y };
}

export function buildQwenWorkflow(job: FrozenJob, loraNames: string[] = []): ComfyWorkflow {
  for(const name of job.generationSettings?.loras??[])if(!loraNames.includes(name))throw new Error(`Unknown LoRA: ${name}`);
  const workflow: ComfyWorkflow = {
    "1": {
      class_type: "UnetLoaderGGUF",
      inputs: { unet_name: job.models?.unet ?? COMFY_MODELS.unet },
      _meta: { title: "Load Qwen Image 2.1 GGUF" }
    },
    "2": {
      class_type: job.models?.clipLoader ?? "CLIPLoader",
      inputs: {
        clip_name: job.models?.clip ?? COMFY_MODELS.clip,
        type: "qwen_image",
        ...(job.models?.clipLoader === "CLIPLoaderGGUF" ? {} : { device: "cpu" })
      },
      _meta: { title: "Load Qwen 3 VL text encoder" }
    },
    "3": {
      class_type: "VAELoader",
      inputs: { vae_name: job.models?.vae ?? COMFY_MODELS.vae },
      _meta: { title: "Load Qwen Image 2.1 VAE" }
    },
    "4": {
      class_type: "TextEncodeQwenImage21",
      inputs: {
        clip: ["2", 0],
        prompt: job.prompt,
        negative_prompt: job.negativePrompt,
        resolution: Math.max(job.width, job.height)
      },
      _meta: { title: "HOTPROMPTER text" }
    },
    "5": {
      class_type: "EmptyLatentImage",
      inputs: {
        width: job.width,
        height: job.height,
        batch_size: 1
      },
      _meta: { title: "Empty latent" }
    },
    "6": {
      class_type: "QwenImage21Cache",
      inputs: {
        model: ["1", 0],
        device: "off",
        dtype: "int8"
      },
      _meta: { title: "Minimize Qwen cache RAM" }
    },
    "7": {
      class_type: "KSampler",
      inputs: {
        model: ["6", 0],
        positive: ["4", 0],
        negative: ["4", 1],
        latent_image: ["5", 0],
        seed: job.seed,
        steps: job.steps,
        cfg: job.cfg,
        sampler_name: job.sampler,
        scheduler: job.scheduler,
        denoise: job.denoise
      },
      _meta: { title: "Sample image" }
    },
    "8": {
      class_type: "VAEDecodeTiled",
      inputs: { samples: ["7", 0], vae: ["3", 0], tile_size: 512, overlap: 64, temporal_size: 64, temporal_overlap: 8 },
      _meta: { title: "Decode image" }
    },
    "9": {
      class_type: "SaveImage",
      inputs: {
        images: ["8", 0],
        filename_prefix: `HOTPROMPTER_${job.hash.slice(0, 8)}`
      },
      _meta: { title: "Return image to HOTPROMPTER" }
    }
  };
  const settings = job.generationSettings;
  let model: [string,number] = ["1",0];
  for (const [index, name] of (settings?.loras ?? []).entries()) {
    if (index >= 3) throw new Error("At most three LoRAs.");
    const id = String(30+index);
    workflow[id] = {class_type:"LoraLoaderModelOnly",inputs:{model,lora_name:name,strength_model:settings?.loraWeights[name] ?? 0.8}};
    model = [id,0];
  }
  workflow["7"].inputs.model = model;
  if (settings?.finishing) {
    const { crop, x, y } = resolveFinishingCrop(job.width, job.height, job.draft?.cameraAngle);
    workflow["40"]={class_type:"ImageCrop",inputs:{image:["8",0],width:crop,height:crop,x,y}};
    workflow["41"]={class_type:"ImageScale",inputs:{image:["40",0],upscale_method:"lanczos",width:crop*2,height:crop*2,crop:"disabled"}};
    workflow["42"]={class_type:"VAEEncode",inputs:{pixels:["41",0],vae:["3",0]}};
    workflow["43"]={class_type:"KSampler",inputs:{...workflow["7"].inputs,latent_image:["42",0],steps:10,denoise:0.38}};
    workflow["44"]={class_type:"VAEDecodeTiled",inputs:{samples:["43",0],vae:["3",0],tile_size:512,overlap:64,temporal_size:64,temporal_overlap:8}};
    workflow["45"]={class_type:"ImageScale",inputs:{image:["44",0],upscale_method:"lanczos",width:crop,height:crop,crop:"disabled"}};
    workflow["46"]={class_type:"SolidMask",inputs:{value:1,width:crop,height:crop}};
    workflow["47"]={class_type:"FeatherMask",inputs:{mask:["46",0],left:16,top:16,right:16,bottom:16}};
    workflow["48"]={class_type:"ImageCompositeMasked",inputs:{destination:["8",0],source:["45",0],x,y,resize_source:false,mask:["47",0]}};
    workflow["9"].inputs.images=["48",0];
  }
  return workflow;
}

export function assertWorkflowSettings(workflow: ComfyWorkflow, job: FrozenJob, loraNames: string[] = []): void {
  if (job.width%16 || job.height%16 || job.width*job.height>MAX_PIXELS) throw new Error("Invalid workflow dimensions.");
  const settings=job.generationSettings;
  if(settings){
    const dims=resolveDimensions(settings.aspectRatio,settings.longEdge);
    if(dims.width!==job.width||dims.height!==job.height)throw new Error("Workflow dimensions mismatch.");
    for(const [index,name] of settings.loras.entries()){
      if(!loraNames.includes(name))throw new Error(`Unknown LoRA: ${name}`);
      const emitted=workflow[String(30+index)];
      if(emitted?.class_type!=="LoraLoaderModelOnly"||emitted.inputs.lora_name!==name||
        emitted.inputs.strength_model!==(settings.loraWeights[name]??0.8)||
        JSON.stringify(emitted.inputs.model)!==JSON.stringify([index?String(29+index):"1",0]))throw new Error("LoRA chain mismatch.");
    }
    if(JSON.stringify(workflow['7'].inputs.model)!==JSON.stringify([settings.loras.length?String(29+settings.loras.length):"1",0]))throw new Error("Sampler model mismatch.");
    if(workflow['8'].inputs.tile_size!==512)throw new Error("Tiled decode mismatch.");
    const expected=settings.finishing?'48':'8';
    if(JSON.stringify(workflow['9'].inputs.images)!==JSON.stringify([expected,0]))throw new Error("SaveImage mismatch.");
    if(settings.finishing){
      const c=workflow['40'].inputs;
      const expectedCrop=resolveFinishingCrop(job.width,job.height,job.draft?.cameraAngle);
      if(c.width!==expectedCrop.crop||c.height!==expectedCrop.crop||c.x!==expectedCrop.x||c.y!==expectedCrop.y||
        Number(c.width)%16||Number(c.x)<0||Number(c.y)<0||Number(c.x)+Number(c.width)>job.width||Number(c.y)+Number(c.height)>job.height)
        throw new Error("Invalid crop bounds.");
    }
  }
  const latent = workflow["5"]?.inputs;
  const sampler = workflow["7"]?.inputs;
  if (latent?.width !== job.width || latent?.height !== job.height ||
      sampler?.steps !== job.steps || sampler?.sampler_name !== job.sampler ||
      sampler?.scheduler !== job.scheduler || sampler?.seed !== job.seed ||
      sampler?.cfg !== job.cfg || sampler?.denoise !== 1 ||
      workflow["8"]?.class_type !== "VAEDecodeTiled" ||
      JSON.stringify(workflow["8"]?.inputs.samples) !== '["7",0]') {
    throw new Error("Single-pass workflow does not match the requested image settings.");
  }
}

export function firstHistoryImage(historyEntry: unknown): ComfyImage | null {
  const outputs = (historyEntry as { outputs?: Record<string, unknown> } | null)?.outputs;
  if (!outputs) return null;

  for (const output of Object.values(outputs)) {
    const images = (output as { images?: unknown[] } | null)?.images;
    if (!Array.isArray(images)) continue;

    for (const image of images) {
      const candidate = image as Partial<ComfyImage>;
      if (
        typeof candidate.filename === "string" &&
        typeof candidate.subfolder === "string" &&
        (candidate.type === "input" || candidate.type === "output" || candidate.type === "temp")
      ) {
        return candidate as ComfyImage;
      }
    }
  }

  return null;
}

export function imageViewerUrl(image: ComfyImage): string {
  const params = new URLSearchParams({
    filename: image.filename,
    subfolder: image.subfolder,
    type: image.type
  });
  return `/api/comfyui-image?${params.toString()}`;
}
