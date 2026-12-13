# Deferred prompt taxonomy work

These items are recorded for later design and implementation; they are not part of the current consolidation.

- **Priority 1 — randomized control conflicts. Trigger: the mismatch is already visible; address it before the next randomizer behavior change or user-facing randomizer release.** `resolveDraft()` resolves conflicts during prompt building, while randomized controls can still display conflicting values. Reconcile the displayed draft with the resolved prompt without introducing a circular dependency between the options and prompt modules. A dependency-injected resolver that accepts field definitions is a design option to evaluate; verify the complete import graph before wiring it into randomization. No runtime change is included here.
- **Anatomical detail selection. Trigger: before the first trans or futa preset ships.** `genitalDetail` mixes different anatomical descriptors in one single-select field. Saved presets would encode single-anatomy assumptions, increasing migration cost as the library grows. Review separate fields versus multi-select, including preset ownership, option IDs and migration before changing the schema.
- **Composition fallback. Trigger: before the resolution selector lands, as part of the same code-path review and re-baseline.** Tier selection currently reads `cameraAngle`. Consider a fallback from composition values such as `full-body composition` when no recognized camera-angle framing is selected. Define precedence and preserve existing presets.

## Preset decisions and remaining limits

- Complete library presets own all current fields, including explicit selections. Scene, subject and camera presets retain their non-explicit ownership zones. Storing a selection does not enable explicit mode: prompt building and server sanitization still apply their existing explicit-content gates.
- Prisma Saved Prompts remain a live store. Reads migrate the serialized draft, rebuild and validate its prompt, and return the result without writing it back. A malformed or invalid stored draft produces an error rather than returning an unvalidated row.
- Browser notepad slots may contain legacy draft JSON. Prompt building migrates it, but controls can display empty values for retired keys until reselected. This display-versus-prompt limitation is deferred with the randomizer mismatch above.
- Quarantined library presets do not retain their original rotaries/chips. A later mutation persists the migrated representation, including dropped selections. Original-data preservation remains deferred; revisit before migrating a populated library.

## Qwen Image 2.1 resolution constraint

Qwen Image 2.1 uses 16x spatial latent compression. The installed generic `LatentUpscale` divides requested pixel dimensions by 8, so requesting 768 creates a 96x96 latent that this VAE decodes to 1536x1536. For sampled Qwen latents, use relative `LatentUpscaleBy` with the installed `scale_by` input: a 32x32 base latent multiplied by 1.5 becomes 48x48, corresponding to 768x768 pixels. A 1.25 multiplier corresponds to 640x640. Verify the decoded PNG dimensions before judging denoise or changing the app resolution selector. The first H2 attempt was cancelled before decode. The subsequent H2 run on 13 December 2026 (prompt ID `54f54627-04a7-463b-b321-1155230a61dd`) produced a verified 768x768 PNG at scale 1.5 and denoise 0.4, confirming the scaling correction. This resolves the dimension mismatch; it does not establish an artifact-free refinement pipeline.
