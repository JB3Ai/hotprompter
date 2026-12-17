# Generation controls release - 17 December 2026

Prompt drafts remain string-only. Canvas dimensions, sampling, seeds, LoRA selections and optional finishing use separate generation settings; presets do not capture these settings yet.

- Long-edge sizes 512/640/768/1024 snap to 16 with a 600,000-pixel cap shared by UI and server. At 1024, 16:9 and 9:16 are enabled; the other five ratios are disabled.
- Empty drafts populate once after hydration and retain default attire. Randomization omits heritage for non-human species. Group dice fill every eligible field, including optional fields; normal prompt-rule suppressions and pins still apply.
- Browser checks verified Subject 0/9 to 9/9 with human/compatible hair, Explicit 0/6 to 6/6 with compatible selections, and non-human Subject 8/9 with heritage intentionally empty.
- The field label is verified as `Fluids / Mess`. Unset pins have opacity 0.45 and a 1px border; set pins have opacity 1 and an accent background.
- Compact Subject spacing reduces the measured stack-bottom difference to 46px. The existing group pairing is retained because swapping Look and Scene would increase the difference. Pin icons stay on label rows; the desktop rail remains sticky.
- Finishing uses framing-dependent crops. A real full-body test at 480x640 placed the 128px crop at [176,307,304,435], covering the complete head. The cached-base run completed in 122.831s at 3813 MiB peak. Face softness and angle drift remain; this is not face detection or a claim of improved detail.

## Validation

TypeScript, dimension checks, the three regression scripts and the production build pass. The five pre-existing ESLint warnings remain. Browser evidence is in `bench/release-ui.json` and `bench/release-controls.png`; prior finishing evidence is in `bench/p3-crop-corrected.json`.

## LoRA status

**Runtime execution UNVERIFIED at release.** The chain, inventory validation and weights are graph-tested only. No model binary is included in this repository. A single real render at weight 0.8 is required before changing this status; it must show that the compatible Qwen-Image 2.1 adapter actually applies rather than being silently ignored. SDXL and older Qwen adapters do not establish compatibility with this graph.
