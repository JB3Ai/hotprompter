# Generation controls release - 17 December 2026

Prompt drafts remain string-only. Canvas dimensions, sampling, seeds, LoRA selections and optional finishing use separate generation settings; presets do not capture these settings yet.

- Long-edge sizes 512/640/768/1024 snap to 16 with a 600,000-pixel cap shared by UI and server. At 1024, 16:9 and 9:16 are enabled; the other five ratios are disabled.
- Empty drafts populate once after hydration and retain default attire. Randomization omits heritage for non-human species. Group dice fill every eligible field, including optional fields; normal prompt-rule suppressions and pins still apply.
- Browser checks verified Subject 0/9 to 9/9 with human/compatible hair, Explicit 0/6 to 6/6 with compatible selections, and non-human Subject 8/9 with heritage intentionally empty.
- The field label is verified as `Fluids / Mess`. Unset pins have opacity 0.45 and a 1px border; set pins have opacity 1 and an accent background.
- Compact Subject spacing reduces the measured stack-bottom difference to 46px. The existing group pairing is retained because swapping Look and Scene would increase the difference. Pin icons stay on label rows; the desktop rail remains sticky.
- Finishing uses framing-dependent crops. A real full-body test at 480x640 placed the 128px crop at [176,307,304,435], covering the complete head. The cached-base run completed in 122.831s at 3813 MiB peak. Face softness and angle drift remain; this is not face detection or a claim of improved detail.

## Validation

TypeScript, dimension checks, the three regression scripts, the production build and the OpenNext adapter build pass. The five pre-existing ESLint warnings remain. Wrangler also emitted a direct-eval warning from the generated Prisma bundle; deployment succeeded. Browser evidence is in `bench/release-ui.json` and `bench/release-controls.png`; prior finishing evidence is in `bench/p3-crop-corrected.json`.

## LoRA status

**Runtime exercised; full adapter compatibility remains UNVERIFIED.** After deployment, one real UI render used the [153MB Qwen-Image 2.1 Turbo adapter](https://huggingface.co/nynxz/Qwen-Image-2.1) at strength 0.8: 512x512, 8 steps, CFG 1, euler/simple, finishing off. It completed in 423.585s with peak VRAM 3873 MiB and saved a coherent PNG, with no OOM, fallback or invalid-value warning.

This is **not a clean LoRA pass**: ComfyUI reported 96 unmatched `img_mlp.gate_up` entries across all 32 transformer blocks. The adapter has 596 header entries; the ignored entries are 32 alpha/down/up triples. Active low-VRAM patches confirm it was not wholly ignored. The installed loader maps fused `gate_up` weights through split `gate_layer`/`proj` names, but this adapter addresses the fused name. A compatible export or a separately validated loader-mapping change is required before claiming full compatibility. No engine/dependency changes or second render were performed.

- ComfyUI commit: `a592c0a65`.
- Adapter revision: `011b97bb8f69f5e1a1651239977dcdf33b371abf`.
- Adapter SHA-256: `fd1506a90d98078d031a2afb079648ec8f74b4fa86ddaa41077f9c2f7392af0b`.
- Prompt ID: `7a9b3aed-4e40-4c91-8c6b-300648cee539`.
- Output: `HOTPROMPTER_6f4b30ff_00001_.png` in the configured output folder.
- Evidence: [run record](../../bench/lora-08.json), [console](../../bench/lora-08-console.txt), [PNG](../../bench/lora-08-output.png).

The model binary is installed locally and is not included in this repository. SDXL and older Qwen adapters do not establish compatibility with this graph. The UI release was pushed as `b6b3f24` and deployed as Worker version `e828a4a2-ee0b-432a-8eda-f746e5e27b70`.
