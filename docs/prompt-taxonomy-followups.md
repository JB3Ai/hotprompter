# Deferred prompt taxonomy work

These items are recorded for later design and implementation; they are not part of the current consolidation.

- **Anatomical detail selection:** `genitalDetail` mixes different anatomical descriptors in one single-select field. Review separate fields versus multi-select, including preset ownership, option IDs and migration before changing the schema.
- **Composition fallback:** tier selection currently reads `cameraAngle`. Consider a fallback from composition values such as `full-body composition` when no recognized camera-angle framing is selected. Define precedence and preserve existing presets.
- **Randomized control conflicts:** `resolveDraft()` resolves conflicts during prompt building, while randomized controls can still display conflicting values. Reconcile the displayed draft with the resolved prompt without introducing a circular dependency between the options and prompt modules.
