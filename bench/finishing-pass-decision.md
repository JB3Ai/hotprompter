# Crop finishing decision after H9

Tuning stops after H9. The 320 crop at denoise 0.38 still changes jaw/mouth and head orientation relative to H6. Per the user's precommitted branch, accept this as an optional finishing tradeoff: a more defined face with potentially different facial geometry and angle. Do not describe the pass as identity-preserving.

Accepted experimental graph: `graph-runH9.json`. Crop x128/y216, 320x320; Lanczos working image 512x512; crop sampler10 steps, CFG2.5, euler/simple, seed12345, denoise0.38; decode and resize back320; composite at128/216 onto node8. Node9 saves node22. All upstream H8 nodes and conditioning stay unchanged.

Canonical mask wiring is **SolidMask -> FeatherMask -> ImageCompositeMasked.mask**. H9 uses value1, width/height320, feather16 on all four edges. EmptyImage/ImageBlur is not the documented form: it produces IMAGE, and blurring constant white does not create a feathered boundary.

H9 completed768x768 without OOM, fallback or invalid-value cast warning. No obvious hard rectangular seam was visible at full-frame size. The larger crop also repaints clothing and background. All487424 pixels outside its320 square matched H6 exactly. Graph, executed history and PNG graph metadata matched.

Wall time75m17 includes a rerun of all three samplers. Whole-image refine was slow at229.28s/it, versus148.36 in H8; do not attribute the total-time difference to crop size. Crop sampling itself took12m25 at74.54s/it. Peak3879MiB, pre-submit2283MiB, delta1596MiB; whole-GPU readings.

Future app behavior: put this pass behind an explicit optional toggle intended for keeper images, and disclose possible changes to facial pose/features and other content inside the crop. This benchmark does not implement the toggle or change app defaults. No further denoise/crop experiments, package installs, commits or pushes were performed.

Evidence: `run-h9-20261216.json`, `run-h9-vs-h8-h6-face-crops.png`, `run-h9-vs-h8-h6-full-frames.png`, `run-h9-vs-h8-h6-seam-region.png`.
