# Follow-up to a909c34: crop targeting and populated controls

This is a new local commit; a909c34 remains unchanged. No push is authorized.

## Functional changes
- Finishing uses the frozen draft cameraAngle through FRAMING_TIER. Full/wide: cy 0.58, crop128; medium/cowboy: cy0.50, crop192; closeup/macro: cy0.45, crop320; cx0.5 for every tier. Crop dimensions snap to16 and clamp to the frame. Unrecognised or missing framing uses medium.
- Known 480x640 full-body crop changes from [106,160,298,352] to [176,307,304,435]. The selected framing is not inferred from free-text prompts; this remains a positional heuristic, not face detection.
- The fresh empty UI draft runs randomizeDraft once after hydration, preserving defaultDraft.attire. Existing populated drafts are not overwritten. Browser validation confirms a two-digit age, persona, retained attire and an enabled Generate button without dice.

## Layout changes
- Subject/Scene and Explicit/Look use two balanced vertical stacks, one column on mobile, with DOM focus order matching each stack. Body Detail and Expression move only in the displayed groups, preserving existing preset ownership and schema.
- Pin controls are28px icon buttons in each label row with aria-pressed and Pin labels. All22 align with their labels within0.01px in the browser check; pin toggles and other-group randomisation preserve Subject.
- Root overflow-x is clip rather than hidden. All rail ancestors have visible vertical overflow; only the rail itself scrolls internally. On desktop its top remains140px before/after a200px page scroll.
- Engine state is next to Refresh engine. The explicit bar contains the toggle and short Explicit(18+) label; the explanatory hint appears only in the column.
- New screenshot: bench/p3-followup-controls.png. Previous footer and1024 screenshots were not reused as evidence for these changes.
- Grep output: bench/p3-followup-grep.txt. Browser record: bench/p3-followup-ui.json.

## Validation
- tsc --noEmit, verify-dimensions, verify-cpu-hardening, verify-prompt-wiring, verify-presets-provenance, and npm run build pass.
- The same five pre-existing ESLint warnings remain; no introduced warnings. Comparison in bench/p3-followup-lint-comparison.json.
- Graph regression covers all seven framing values, bounded macro crops on short canvases, crop upscaling/compositing, known head position and rejection of tampered coordinates.
- LoRA execution remains UNVERIFIED. No LoRA render was performed or installation attempted.

## Corrected finishing render
See bench/p3-crop-corrected.json for the final result and cached-node record. The real render uses the same gardener prompt, seed217773220,480x640,20steps,CFG1,euler/simple,finishing on, and explicitly selected full body framing. The base is expected to cache; this test is for the changed head-crop branch, not an uncached performance comparison.


Final render: promptId2fce41c1-aef6-4519-a44e-23b34f878ce3, complete in122.831s end-to-end wall time, peak3813MiB. Base sampler7 cached; finishing43 executed. Output HOTPROMPTER_c778252b_00001_.png is480x640. Executed crop [176,307,304,435] contains the complete head and upper torso on visual inspection. Pixels outside that crop are unchanged. No OOM, fallback or invalid-value warning. Face remains soft and head angle changed; this establishes targeting, not improved face quality. Off-centre subjects can still be missed by a positional heuristic. No additional tuning runs were performed.

The raw corrected-run console bytes remain in ignored bench/p3-crop-corrected-console.raw.txt; committed console text normalizes line endings and trailing whitespace.
