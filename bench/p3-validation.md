# P1-P3 validation before local commit

## Scope
Prompt Draft remains string-only. GenerationSettings owns long-edge canvas sizing, sampling, seed, LoRAs and optional finishing. Generation settings are not captured by presets.

## Layout evidence
- `bench/p3-review-footer-clearance.png`: Body Detail and Expression are above the fixed footer at the bottom of the page. Expression bottom 978.09px; footer top 1023px (44.91px clearance), viewport 1500x1100.
- `bench/p3-review-ratios-1024.png`: complete ratio rail visible at longEdge 1024; 16:9 and 9:16 enabled, other five disabled.
- `bench/p3-review-screenshots.json`: browser errors empty; exact bounds, disabled states and computed pixel tooltips.
- Screenshot review by the user remains required before any push. No push is authorized in this task.

## Real finishing render
- Prompt ID: b5473191-d128-48c8-9fd9-203144b928dd.
- Submitted through the app UI using keyboard interaction: 3:4, longEdge 640, 480x640, steps 20, CFG 1, euler/simple, seed 217773220, finishing enabled, no LoRA.
- Terminal state complete; end-to-end wall time 214.438s; absolute peak VRAM 3883 MiB, idle 3118 MiB, delta 765 MiB.
- Base sampler node 7 cached. Finishing sampler node 43 executed, 10 steps at approximately 19.17 s/it. This is a warm-cache finishing-branch measurement, not uncached whole-pipeline time.
- PNG: C:\Users\OB1JB\Desktop\SERVER_DUMPBOX\COMFIUI OUTPUT\HOTPROMPTER_cc2ec7e4_00001_.png. Actual dimensions 480x640; embedded graph matches executed graph.
- No OOM, CPU fallback, invalid-value cast warning or browser error detected.
- RGB ranges: 0-219 / 0-234 / 0-251; means 68.45 / 72.04 / 78.21; nonzero pixels 307151.
- Changed pixels confined to composite bounds [106,160,298,352]; pixels outside that crop are unchanged. Visual output coherent, no obvious rectangular seam. Fixed crop heuristic is not face detection and face improvement is not established by this run.
- Console text in the commit has normalized line endings and trailing whitespace; original bytes remain in ignored bench/p3-finishing-console.raw.txt.
- Evidence: p3-finishing-render.json, p3-finishing-history.json, p3-finishing-console.txt, p3-finishing-vram.txt, p3-finishing-output.png.

## Lint comparison against HEAD 544a886
ESLint ran on the committed file contents and current app/lib contents with the same installed rules. All five warnings predate this change; introduced warnings: zero.

| File | Current line | Existing warning |
| --- | --- | --- |
| app/components/gallery.tsx | 113 | @next/next/no-img-element |
| app/components/gallery.tsx | 138 | @next/next/no-img-element |
| app/components/image-job.tsx | 39 | @next/next/no-img-element |
| app/components/hotprompter.tsx | 121 | react-hooks/exhaustive-deps: generateImage, onClearStack, onRestoreStack |
| app/components/job-detail.tsx | 14 | react-hooks/exhaustive-deps: onClose, update |

The optional stricter TypeScript unused-symbol check found two new leftovers, now removed: route resolveCfg import and component queueHasJobs variable. Three existing findings remain in unchanged files: LibraryPreset in app/api/preset-library/route.ts:4, req in app/api/presets/[id]/route.ts:5, GROUPS in lib/options.ts:12. Normal tsc is clean. The Next 15 lint CLI also emits its existing deprecation notice; no lint migration was added to this task.

## Final gates
- npx tsc --noEmit: pass.
- verify-dimensions.cjs: pass.
- verify-cpu-hardening.cjs: pass.
- verify-prompt-wiring.cjs: pass.
- verify-presets-provenance.cjs: pass.
- npm run build: exit 0, five pre-existing warnings listed above.
- git diff --check: pass.
- Real finishing-on render: complete and valid pixels.
- LoRA execution remains unverified by a real render.
