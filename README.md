# HOTPROMPTER

A Next.js prompt builder and local AI dashboard with a Preset Library, generation queue and gallery. Image generation uses a Qwen Image 2.1 ComfyUI workflow; LM Studio provides local prompt services.

## Local server

Install dependencies with `npm ci`, copy `.env.example` to `.env` and set the local service addresses. Run `npm run build` before using the production launcher.

On the server PC, run `Start-HOTPROMPTER.cmd`. The launcher starts or reuses HOTPROMPTER, LM Studio and ComfyUI, verifies the output directory, and checks the existing Cloudflared Windows service. It does not install a tunnel, change DNS or Access policy, or stop active generation jobs.

- Dashboard: http://127.0.0.1:3002
- ComfyUI: http://127.0.0.1:8188
- Protected remote dashboard: https://xxx.jb3ai.com
- Canonical project: `D:\HOTPROMPTER`
- ComfyUI installation: `D:\ComfyUI-GGUF\ComfyUI`
- Python: `D:\ComfyUI-GGUF\runtime\venv\Scripts\python.exe`
- Image output: `C:\Users\OB1JB\Desktop\SERVER_DUMPBOX\COMFIUI OUTPUT`

Keep `COMFYUI_OUTPUT_DIR` in `.env` aligned with ComfyUI's `--output-directory`. Startup logs are in the ignored `.runtime` directory. The server PC must remain awake and online for remote generation.

## LM Studio prompt service

LM Studio is the only prompt provider, at `http://127.0.0.1:1234`. Enhancement requests use context length 4096, temperature 0.75 and a maximum of 120 output tokens. The native API parameter for the output cap is `max_output_tokens`.

GPU placement is a model-load setting. Load the selected local model on CPU before enhancement:

```powershell
& "$env:USERPROFILE\.lmstudio\bin\lms.exe" load "<model-key>" --gpu off --context-length 4096 --yes
```

Choose the matching model in the dashboard. The stack launcher starts/reuses the LM Studio server; it does not unload an existing model or change its placement. Image description also uses LM Studio and requires an already-loaded vision-capable model.

## GPU benchmark findings

The validated experimental GPU profile is `--lowvram --reserve-vram 0.2 --fp32-vae`. FP16 VAE produced invalid black output in the tested configuration; FP32 VAE produced coherent images. The supplied launcher still defaults to CPU; benchmark flags are not an installed startup configuration.

The app currently caps generation at 512 pixels per dimension. Direct ComfyUI tests at 768 bypassed that cap and do not establish app support for 768. Portrait framing resolved facial detail much better than a small face in a full-body 512 frame. A face detailer, upscale pass and combined 20-step/CFG-2.5 default have not been validated or installed.

## Cloudflare Workers

The repository includes `wrangler.jsonc` and `open-next.config.ts`. Build and deploy with:

```powershell
npm ci
npm run deploy
```

`npm run deploy` compiles OpenNext and deploys through Wrangler. For Workers Builds, use `npm run build` as the build command and `npm run deploy` as the deploy command. Local preview is `npm run preview`.

The Worker is a separate deployment from the PC tunnel. Cloudflare Workers cannot reach AI services on the PC's loopback address. Full local-model operation uses the tunnel to the PC dashboard; publishing the Worker does not publish model binaries or start the PC services.

## Presets and options

- [Image-generation options](docs/image-generation-options.md)
- [Preset Library import guide](docs/preset-library-import-guide.md)
- [Example preset upload](examples/presets/basic-scene.json)

The shared field catalogue is in `lib/options.ts`; `lib/fieldDefs.ts` re-exports it. Prompt generation and conflict rules are in `lib/prompt.ts` and `lib/prompt-rules.ts`. Negative generation presets and validation are in `lib/negative.ts`.

Keep credentials in local environment files or managed secrets. Local model files, runtime data and benchmark artifacts are not release assets.
