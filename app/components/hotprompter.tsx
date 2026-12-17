"use client";

import { createPortal } from "react-dom";
import { useEffect, useRef, useState } from "react";
import type { DashboardStatusResponse } from "@/lib/dashboard-contract";
import { EXPLICIT_KEYS, FIELD_DEFS, emptyDraft, defaultDraft, randomizeDraft, hasExplicitSelections, type Draft } from "@/lib/options";
import { GROUPS, SUBJECT_GROUP, EXPLICIT_GROUP, LOOK_GROUP, SCENE_GROUP } from "@/lib/constants";
import { buildPrompt, resolveDraft, validatePrompt, type ValidationResult } from "@/lib/prompt";
import { buildNegativePrompt, GENERATION_PRESETS, validateNegativePrompt, type NegativeGroups } from "@/lib/negative";
import PresetsPanel from "../presets-panel";
import { ImageJobDrawer, type ImageJob } from "./image-job";
import { Notepad } from "./notepad";
import { RotaryField } from "./rotary-field";
import { mergePresetStack, type LibraryPreset } from "@/lib/preset-library";
import type { PanelRequest } from "./job-detail";
import { IMAGE_SIZES, IMAGE_SAMPLERS, IMAGE_SCHEDULERS } from "@/lib/image-settings";
import { DEFAULT_SETTINGS, type GenerationSettings } from "@/lib/generation-settings";
import { ASPECT_RATIOS, resolveDimensions, PixelLimitError } from "@/lib/dimensions";
import { NULL_VALUES } from "@/lib/constants";

type ComfyStatus = { connected: boolean; ready: boolean; missing: string[]; workflow: string; encoder?: { filename: string; loader: string; warning: string | null } };
type PromptSource = "controls" | "manual" | "lmstudio" | "notepad";

function waitForPoll(delayMs: number, signal: AbortSignal) {
  return new Promise<void>((resolve, reject) => {
    const abort = () => { window.clearTimeout(timer); reject(new DOMException("Generation polling stopped", "AbortError")); };
    const timer = window.setTimeout(() => { signal.removeEventListener("abort", abort); resolve(); }, delayMs);
    if (signal.aborted) abort(); else signal.addEventListener("abort", abort, { once: true });
  });
}

export function HotprompterPanel({ dashboardStatus, onQueueRefresh, onShowPrompt, seedRequest, onDraftChange, onPromptChange, composition, lockedKeys, onToggleKey, presetStack, panelRequest, onClearStack, onRestoreStack }: { dashboardStatus: DashboardStatusResponse | null; onQueueRefresh: () => void; onShowPrompt: () => void; seedRequest?: { value: number; nonce: number } | null; onDraftChange:(draft:Draft)=>void;onPromptChange:(prompt:string)=>void;composition:{stack:LibraryPreset[];resetManual:boolean;nonce:number}|null;lockedKeys:string[];onToggleKey:(key:string)=>void;presetStack:LibraryPreset[];panelRequest:PanelRequest|null;onClearStack:()=>void;onRestoreStack:(stack:LibraryPreset[])=>void }) {
  const [explicitMode, setExplicitMode] = useState(false);
  const [draft, setDraft] = useState<Draft>(emptyDraft);
  const initializedDraft = useRef(false);
  const basePrompt = buildPrompt(draft, { allowExplicit: explicitMode });
  const [activePrompt, setActivePrompt] = useState(basePrompt);
  const [promptSource, setPromptSource] = useState<PromptSource>("controls");
  const [validation, setValidation] = useState<ValidationResult>(() => validatePrompt(basePrompt));
  const [serverChecked, setServerChecked] = useState(false);
  const [copied, setCopied] = useState<string | null>(null);
  const [submitting, setSubmitting] = useState(false);
  const [job, setJob] = useState<ImageJob | null>(null);
  const [jobOpen, setJobOpen] = useState(false);
  const [comfyStatus, setComfyStatus] = useState<ComfyStatus | null>(null);
  const [checkingComfy, setCheckingComfy] = useState(true);
  const [settings,setSettings] = useState<GenerationSettings>(()=>({...DEFAULT_SETTINGS,loras:[],loraWeights:{}}));
  const [seedLocked,setSeedLocked]=useState(false);
  const seedEdited=useRef(false);
  const [collapsed,setCollapsed]=useState<string[]>([]);
  const [engineError,setEngineError]=useState("");
  const [loraNames,setLoraNames]=useState<string[]>([]);
  const steps=settings.steps, requestedCfg=settings.cfg;
  const seed=settings.seed===null?"":String(settings.seed);
  const setSteps=(steps:number)=>setSettings(current=>({...current,steps}));
  const setRequestedCfg=(cfg:number)=>setSettings(current=>({...current,cfg}));
  const setSeed=(value:string)=>setSettings(current=>({...current,seed:value===""?null:Number(value)}));
  let dimensions: {width:number;height:number}|null=null;
  try{dimensions=resolveDimensions(settings.aspectRatio,settings.longEdge)}catch{}
  const [negativeGroups, setNegativeGroups] = useState<NegativeGroups>({ ...GENERATION_PRESETS.draft.groups });
  const [negativePrompt, setNegativePrompt] = useState("");
  const [negativeLocked, setNegativeLocked] = useState(false);
  const [negativeCustomized, setNegativeCustomized] = useState(false);
  const [enhancing, setEnhancing] = useState(false);
  const [enhanceError, setEnhanceError] = useState("");
  const [enhanceModel, setEnhanceModel] = useState("");
  const [lmStudioModels, setLmStudioModels] = useState<string[]>([]);
  const [lmStudioModel, setLmStudioModel] = useState("");
  const [providerModelsError, setProviderModelsError] = useState("");
  const [uploadingImage, setUploadingImage] = useState(false);
  const [describeError, setDescribeError] = useState("");
  const [notepadText, setNotepadText] = useState("");
  const [notepadOpen, setNotepadOpen] = useState(false);
  const [mounted, setMounted] = useState(false);
  const fileInputRef = useRef<HTMLInputElement>(null);
  const generationAbortRef = useRef<AbortController | null>(null);
  const submissionSequenceRef = useRef(0);
  const manualDraftRef=useRef<Draft>({});
  const manualPromptRef=useRef<string|null>(null);
  const appliedRequest=useRef<number|null>(null);
  const negativeValidation = validateNegativePrompt(negativePrompt);
  const resolvedCfgPreview = requestedCfg;
  const serviceStateMap = Object.fromEntries((dashboardStatus?.services ?? []).map((service) => [service.id, service]));
  const lmStudioService = serviceStateMap.lmstudio;
  const lmStudioReady = lmStudioService?.state === "online" && Boolean(lmStudioModel);
  const providerReady = lmStudioReady;
  const providerLabel = "LM Studio";
  const latestJobActive = Boolean(job && !job.image && !job.error);

  useEffect(() => { setMounted(true); }, []);
  useEffect(() => {
    if (initializedDraft.current) return;
    initializedDraft.current = true;
    const initial = { ...emptyDraft, ...resolveDraft(randomizeDraft()), attire: defaultDraft.attire };
    setDraft(current => Object.values(current).some(value => value.trim()) ? current : initial);
  }, []);
  useEffect(()=>{onDraftChange(draft)},[draft,onDraftChange]);
  useEffect(()=>{onPromptChange(activePrompt)},[activePrompt,onPromptChange]);
  useEffect(()=>{
    if(!composition)return;
    if(composition.resetManual){manualDraftRef.current={};manualPromptRef.current=null;}
    setDraft(current=>({...emptyDraft,...mergePresetStack(composition.stack,manualDraftRef.current,lockedKeys,current).draft}));
    if(manualPromptRef.current!==null){setActivePrompt(manualPromptRef.current);setPromptSource('manual');}else setPromptSource('controls');
    // Lock changes affect subsequent merges; they must not reapply an old merge.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  },[composition]);
  useEffect(()=>{
    if(!panelRequest||appliedRequest.current===panelRequest.nonce)return;
    appliedRequest.current=panelRequest.nonce;
    setSeed(String(panelRequest.snapshot.seed));
    if(panelRequest.mode==='diff'){void generateImage(panelRequest.snapshot.seed);return;}
    if(panelRequest.mode==='prompt'){
      editActivePrompt(panelRequest.snapshot.prompt,'manual');
      setNegativePrompt(panelRequest.snapshot.negativePrompt);setNegativeCustomized(true);onClearStack();
      manualDraftRef.current={};
    }
    if(panelRequest.mode==='attributed'){
      const saved=panelRequest.snapshot;
      setDraft({...emptyDraft,...saved.draft});setActivePrompt(saved.prompt);setPromptSource('manual');manualPromptRef.current=null;manualDraftRef.current={};
      setNegativePrompt(saved.negativePrompt);setNegativeCustomized(true);setSteps(saved.steps);setRequestedCfg(saved.cfg);
      void fetch('/api/preset-library',{cache:'no-store'}).then(r=>r.json()).then(data=>{
        const wanted=saved.provenance?.presetStack??[];
        const restored=wanted.map(p=>(data.presets as LibraryPreset[]).find(candidate=>candidate.id===p.id&&candidate.version===p.version&&!candidate.trashedAt&&!candidate.quarantined)).filter((p):p is LibraryPreset=>Boolean(p));
        onRestoreStack(restored);
        if(restored.length!==wanted.length)setEnhanceError('Some recorded presets are archived or unavailable. The recorded prompt is loaded; its original provenance remains in Gallery.');
      }).catch(()=>setEnhanceError('Could not restore the preset stack. The recorded prompt is loaded.'));
    }
  },[panelRequest]);
  useEffect(() => { if (promptSource === "controls") { setActivePrompt(basePrompt); setServerChecked(false); } }, [basePrompt, promptSource]);
  useEffect(() => { setValidation(validatePrompt(activePrompt)); }, [activePrompt]);
  useEffect(() => {
    if (!negativeLocked && !negativeCustomized) {
      setNegativePrompt(buildNegativePrompt(negativeGroups, activePrompt));
    }
  }, [activePrompt, negativeGroups, negativeLocked, negativeCustomized]);
  useEffect(() => {
    if (seedRequest) setSeed(String(seedRequest.value));
  }, [seedRequest]);
  useEffect(() => { void checkComfyUI(); }, []);
  useEffect(() => {
    let live = true;
    fetch("/api/prompt-models", { cache: "no-store" })
      .then(async (response) => {
        const data = await response.json() as {
          lmstudio?: { models?: string[]; selected?: string; error?: string | null };
        };
        if (!response.ok) throw new Error("Prompt model lists unavailable");
        if (!live) return;
        const lmModels = data.lmstudio?.models ?? [];
        setLmStudioModels(lmModels);
        setLmStudioModel(lmModels.includes(data.lmstudio?.selected ?? "") ? data.lmstudio?.selected ?? "" : lmModels[0] ?? "");
        setProviderModelsError(data.lmstudio?.error || "");
      })
      .catch((error) => { if (live) setProviderModelsError(error instanceof Error ? error.message : "Prompt model lists unavailable"); });
    return () => { live = false; };
  }, []);
  useEffect(() => () => generationAbortRef.current?.abort(), []);

  function editActivePrompt(value: string, source: PromptSource = "manual") {
    if(source==='manual'||source==='notepad')manualPromptRef.current=value;
    setActivePrompt(value);
    setPromptSource(source);
    setServerChecked(false);
    setEnhanceError("");
    setEnhanceModel("");
  }

  async function checkComfyUI() {
    setCheckingComfy(true);setEngineError("");
    try { const response=await fetch("/api/generate-image",{cache:"no-store",signal:AbortSignal.timeout(3000)});if(!response.ok)throw new Error("Engine unavailable");const data=await response.json();setComfyStatus(data);setLoraNames(data.generationSettingsSchema?.loras?.options??[]);if(!data.ready)setEngineError("Engine is not ready"); }
    catch {setComfyStatus(null);setEngineError("Engine check failed or timed out after 3s");}
    finally{setCheckingComfy(false);}
  }

  async function checkPrompt() {
    const response = await fetch("/api/prompt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft, prompt: activePrompt }) });
    const data = await response.json();
    setValidation(data.validation ?? validatePrompt(activePrompt));
    setServerChecked(true);
  }

  async function enhancePrompt() {
    if (!providerReady) { setEnhanceError(`${providerLabel} is not ready. Start the configured local model, then refresh status.`); return; }
    setEnhancing(true); setEnhanceError("");
    try {
      const response = await fetch("/api/enhance-prompt", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft, prompt: activePrompt, model: lmStudioModel }) });
      const data = await response.json();
      if (!response.ok || typeof data.prompt !== "string" || !data.prompt.trim()) { setEnhanceError(data.error ?? `${providerLabel} could not enhance this prompt.`); return; }
      setActivePrompt(data.prompt); setPromptSource("lmstudio"); setEnhanceModel(data.model ?? providerLabel); setValidation(data.validation ?? validatePrompt(data.prompt)); setServerChecked(true);
    } catch { setEnhanceError(`HOTPROMPTER could not reach ${providerLabel} on the local network.`); }
    finally { setEnhancing(false); }
  }

  async function copy(text: string, key: string) {
    await navigator.clipboard.writeText(text); setCopied(key); window.setTimeout(() => setCopied(null), 1500);
  }

  function updateNegativeGroup(key: keyof NegativeGroups, enabled: boolean) {
    const next = { ...negativeGroups, [key]: enabled };
    setNegativeGroups(next);

    setNegativeCustomized(false);
    setNegativePrompt(buildNegativePrompt(next, activePrompt));
  }

  async function generateImage(seedOverride?:number) {
    if (!comfyStatus?.ready || submitting || !dimensions) return;
    if(!validatePrompt(activePrompt).allowed || !negativeValidation.ok){setEnhanceError('Check the active and negative prompts before queueing.');return;}
    const submittedPrompt = activePrompt;
    const submittedNegative = requestedCfg<2.5?"":negativeValidation.value;
    const submittedDimensions = dimensions;
    const submissionSequence = ++submissionSequenceRef.current;
    generationAbortRef.current?.abort();
    const controller = new AbortController();
    generationAbortRef.current = controller;
    setSubmitting(true); setJobOpen(true);
    setJob({ promptId: "", prompt: submittedPrompt, negativePrompt: submittedNegative, status: "Sending prompt to ComfyUI…", width: submittedDimensions.width, height: submittedDimensions.height, image: null, filename: "HOTPROMPTER.png", error: "", seed: seedOverride??(seed ? Number(seed) : null), steps, cfg: resolvedCfgPreview, hash: "" });
    try {
      const response = await fetch("/api/generate-image", { method: "POST", headers: { "Content-Type": "application/json" }, body: JSON.stringify({ draft, prompt: submittedPrompt, negativePrompt: submittedNegative, width: submittedDimensions.width, height: submittedDimensions.height, ...settings, seed:seedOverride??((seedLocked||seedEdited.current)?settings.seed:null), steps, cfg: requestedCfg, presetStack:presetStack.map(p=>p.id),manualDraft:{...manualDraftRef.current,...Object.fromEntries(lockedKeys.map(key=>[key,draft[key]]))} }), signal: controller.signal });
      const data = await response.json();
      if (!response.ok || !data.promptId) { setJob((current) => current ? { ...current, error: data.error ?? "ComfyUI did not accept the workflow." } : current); return; }
      setJob((current) => current ? { ...current, promptId: data.promptId, negativePrompt: data.negativePrompt ?? submittedNegative, seed: data.seed ?? current.seed, steps: data.steps ?? steps, cfg: data.cfg ?? resolvedCfgPreview, hash: data.hash ?? "", status: "Queued in ComfyUI…" } : current); onQueueRefresh();if(data.seed!==undefined){setSeed(String(data.seed));seedEdited.current=false;}
      if (submissionSequenceRef.current === submissionSequence) setSubmitting(false);
      while (true) {
        await waitForPoll(2000, controller.signal);
        const statusResponse = await fetch(`/api/generate-image?promptId=${encodeURIComponent(data.promptId)}`, { cache: "no-store", signal: controller.signal });
        const statusData = await statusResponse.json();
        if (statusResponse.status === 202) {
          const status = statusData.status === "running" ? "ComfyUI is creating the image…" : "Queued in ComfyUI…";
          setJob((current) => current ? { ...current, status } : current); onQueueRefresh(); continue;
        }
        if (!statusResponse.ok || !statusData.image?.url) { setJob((current) => current ? { ...current, error: statusData.error ?? "Image generation failed." } : current); onQueueRefresh(); return; }
        const image = `${statusData.image.url}&v=${Date.now()}`;
        setJob((current) => current ? { ...current, image, filename: statusData.image.filename ?? "HOTPROMPTER.png", status: "Image ready" } : current); onQueueRefresh(); return;
      }
    } catch (error) {
      if (!(error instanceof DOMException && error.name === "AbortError")) setJob((current) => current ? { ...current, error: "HOTPROMPTER lost contact with ComfyUI. The job was not submitted again." } : current);
    } finally {
      if (generationAbortRef.current === controller) generationAbortRef.current = null;
      if (submissionSequenceRef.current === submissionSequence) setSubmitting(false);
    }
  }

  async function handleImageUpload(event: React.ChangeEvent<HTMLInputElement>) {
    const file = event.target.files?.[0]; if (!file) return;
    setUploadingImage(true); setDescribeError("");
    try {
      const formData = new FormData(); formData.append("image", file);
      const response = await fetch("/api/describe-image", { method: "POST", body: formData });
      const data = await response.json();
      if (!response.ok) { setDescribeError(data.error ?? "Failed to describe image"); return; }
      setDraft((current) => ({ ...current, user: data.description })); setPromptSource("controls");
    } catch { setDescribeError("Failed to process image"); }
    finally { setUploadingImage(false); if (fileInputRef.current) fileInputRef.current.value = ""; }
  }

  function loadFromNotepad() {
    try {
      const parsed = JSON.parse(notepadText);
      if (parsed.prompt || parsed.draft) { const next = JSON.parse(parsed.draft || "{}"); setDraft({ ...emptyDraft, ...next }); setPromptSource("controls"); if (hasExplicitSelections(next)) setExplicitMode(true); return; }
      if (parsed.persona || parsed.age) { setDraft({ ...emptyDraft, ...parsed }); setPromptSource("controls"); return; }
    } catch { /* Plain text is a valid prompt. */ }
    editActivePrompt(notepadText, "notepad");
  }

  const fieldsForGroup=(group:string)=>FIELD_DEFS.filter(f=>(f.key==="finish"?SCENE_GROUP:
    f.key==="bodyDetail"||f.key==="expression"?LOOK_GROUP:f.group)===group);
  const eligibleForGroup=(group:string)=>fieldsForGroup(group).filter(f=>!lockedKeys.includes(f.key)&&(!f.explicit||explicitMode)&&f.options.some(v=>!NULL_VALUES.has(v)));
  function randomizeGroup(group:string){
    const fields=eligibleForGroup(group);if(!fields.length)return;
    const next={...draft};for(const field of fields){const options=field.options.filter(v=>!NULL_VALUES.has(v)||(field.key==="fantasyRace"&&v==="human"));next[field.key]=options[Math.floor(Math.random()*options.length)]}
    if(group===SUBJECT_GROUP&&next.fantasyRace!=="human"&&!lockedKeys.includes("heritage"))next.heritage="";
    const resolved=resolveDraft(next);const projected={...draft};for(const field of fieldsForGroup(group).filter(f=>!lockedKeys.includes(f.key))){projected[field.key]=resolved[field.key]??"";manualDraftRef.current[field.key]=projected[field.key]}
    manualPromptRef.current=null;setDraft(projected);setPromptSource("controls");setServerChecked(false);
  }
  function renderFieldGroup(group:(typeof GROUPS)[number]){
    const fields=fieldsForGroup(group),allPinned=fields.every(f=>lockedKeys.includes(f.key)),isCollapsed=collapsed.includes(group);
    const id='group-'+GROUPS.indexOf(group);const eligible=eligibleForGroup(group);
    return <section key={group} className="field-group" data-group={group}>
      <div className="group-heading"><strong>{group}</strong><span>{fields.filter(f=>draft[f.key]).length}/{fields.length}</span>
      <button type="button" aria-label={`Pin all ${group}`} aria-pressed={allPinned} onClick={()=>{for(const f of fields)if(lockedKeys.includes(f.key)!==!allPinned)onToggleKey(f.key)}}>Pin all</button>
      <button type="button" className="group-dice" aria-label={`Randomise ${group}`} disabled={!eligible.length} title={eligible.length?`Randomise ${group}`:group===EXPLICIT_GROUP&&!explicitMode?"Explicit options disabled":"All fields pinned or no non-NULL options"} onClick={()=>randomizeGroup(group)}>&#x2684;</button>
      <button type="button" aria-label={`Collapse ${group}`} aria-expanded={!isCollapsed} aria-controls={id} onClick={()=>setCollapsed(old=>old.includes(group)?old.filter(g=>g!==group):[...old,group])}>&#x2304;</button></div>
      <div id={id} hidden={isCollapsed}>
      {group===EXPLICIT_GROUP&&!explicitMode&&<p className="muted small">Enable explicit content options to edit these.</p>}
      <div className="rotary-grid">{fields.map(field=><fieldset key={field.key} className="prompt-field" disabled={Boolean(field.explicit&&!explicitMode)} aria-disabled={Boolean(field.explicit&&!explicitMode)}>
      <RotaryField id={`prompt-${field.key}`} label={field.label} value={draft[field.key]} options={field.options}
        labelAction={<button type="button" className="control-pin" aria-pressed={lockedKeys.includes(field.key)} aria-label={`Pin ${field.label}`} title={`${lockedKeys.includes(field.key)?"Unpin":"Pin"} ${field.label}`} onClick={()=>onToggleKey(field.key)}><svg viewBox="0 0 24 24" width="16" height="16" fill="none" stroke="currentColor" strokeWidth="1.7" aria-hidden="true"><path d="M8 3h8l-1 7 4 4H5l4-4-1-7ZM12 14v7"/></svg></button>}
        onChange={value=>{manualDraftRef.current[field.key]=value;setDraft(old=>({...old,[field.key]:value}));setPromptSource("controls")}}/>
      </fieldset>)}</div></div>
    </section>;
  }

  return (
    <div className="prompt-workspace">
      {mounted && document.getElementById("provider-toolbar-slot") && createPortal(
        <div className="provider-toolbar">
          <div className="row-gap" role="status" aria-label="LM Studio connection status">
            <span className={`dot dot--${lmStudioService?.state ?? "not-configured"}`} aria-hidden="true" />
            <span>LM Studio · {lmStudioService?.state ?? "checking"}</span>
          </div>
          <label className="provider-model-select" htmlFor="prompt-provider-model"><span className="sr-only">{providerLabel} model</span>
            <select id="prompt-provider-model" aria-label={`${providerLabel} model`} value={lmStudioModel} onChange={(event) => setLmStudioModel(event.target.value)}>
              {lmStudioModels.map((model) => <option key={model} value={model}>{model}</option>)}
            </select>
          </label>
        </div>,
        document.getElementById("provider-toolbar-slot") as HTMLElement
      )}
      <section className="panel-card prompt-console">
        <div className="console-title row-between">
          <div><p className="eyebrow">Prompt console</p><h2>Active prompt</h2></div>
          <span className="muted small">{providerLabel} · {lmStudioModel}</span>
        </div>
        {providerModelsError && <p className="error-text small">Provider models: {providerModelsError}</p>}
        <label className="console-label" htmlFor="active-prompt">Active prompt <span>source: {promptSource} · {activePrompt.length} / 6000</span></label>
        <textarea id="active-prompt" className="prompt-editor" value={activePrompt} maxLength={6000} onChange={(event) => editActivePrompt(event.target.value)} placeholder="Build with the controls below or write a complete adult image prompt here." />
        <div className="console-label row-between">
          <label htmlFor="negative-prompt">Negative prompt <span>{negativeValidation.value.length} / 900</span></label>
          <div className="row-gap">
            <button type="button" className="btn btn-small" onClick={() => setNegativeLocked((current) => !current)}>{negativeLocked ? "Unlock" : "Lock"}</button>
            <button type="button" className="btn btn-small" disabled={!negativePrompt} onClick={() => copy(negativePrompt, "n")}>{copied === "n" ? "Copied!" : "Copy negative"}</button>
            <button type="button" className="btn btn-small" disabled={negativeLocked} onClick={() => { setNegativeCustomized(false); setNegativePrompt(buildNegativePrompt(negativeGroups, activePrompt)); }}>Revert</button>
          </div>
        </div>
        <textarea id="negative-prompt" className="negative-editor" value={negativePrompt} disabled={requestedCfg<2.5} readOnly={negativeLocked} maxLength={1_200} onChange={(event) => { setNegativePrompt(event.target.value); setNegativeCustomized(true);  }} placeholder="Negative conditioning is off below CFG 2.5." />
        {negativeValidation.notes.map((note) => <p key={note} className="muted small">{note}</p>)}
        {!negativeValidation.ok && <p className="error-text small" role="status">Shorten the negative prompt to 900 characters or fewer before queueing.</p>}

        <div className={`prompt-health ${validation.allowed ? "is-valid" : "is-invalid"}`} role="status">
          <strong>{validation.allowed ? "Prompt valid — ready to generate" : validation.reason ?? "Prompt incomplete"}</strong>
          <span>{serverChecked ? "Checked by HOTPROMPTER server" : "Local check — use Check prompt to verify"}</span>
        </div>
        <div className="console-actions">
          <button type="button" className="btn" onClick={checkPrompt}>Check prompt</button>
          <button type="button" className="btn" disabled={!validation.allowed || enhancing || !providerReady} onClick={enhancePrompt}>{enhancing ? "Enhancing…" : `Enhance with ${providerLabel}`}</button>
          <button type="button" className="btn" disabled={!activePrompt} onClick={() => copy(activePrompt, "p")}>{copied === "p" ? "Copied!" : "Copy"}</button>
          <button type="button" className="btn btn-secondary" onClick={() => { setNotepadText(activePrompt); setNotepadOpen(true); }}>Send to notepad</button>
        </div>
        {enhanceModel && <p className="ok-text small">Enhanced by {enhanceModel}</p>}
        {enhanceError && <p className="error-text">{enhanceError}</p>}
      </section>

      <div className="workbench-grid">
        <section className="panel-card stack controls-panel">
          <div><p className="eyebrow">Prompt controls</p><h2>Build with controls</h2></div>
          <label className="check-row explicit-toggle"><input type="checkbox" checked={explicitMode} onChange={(event) => { const on = event.target.checked; setExplicitMode(on); setPromptSource("controls"); if (!on) { const clean = { ...draft }; for (const key of EXPLICIT_KEYS) clean[key] = ""; setDraft(clean); } }} /><span>Explicit (18+)</span></label>
          <div className="control-groups">
            <div className="control-column">{renderFieldGroup(SUBJECT_GROUP)}{renderFieldGroup(SCENE_GROUP)}</div>
            <div className="control-column">{renderFieldGroup(EXPLICIT_GROUP)}{renderFieldGroup(LOOK_GROUP)}</div>
          </div>
        </section>

        <aside className="stack config-column">
          <details className="config-sheet" open><summary>Image settings</summary><section className="panel-card stack-sm">
            <fieldset className="ratio-options"><legend>Aspect ratio</legend>{ASPECT_RATIOS.map(ratio=>{let count=0,invalid=false;try{const d=resolveDimensions(ratio,settings.longEdge);count=d.width*d.height}catch(error){invalid=true;count=error instanceof PixelLimitError?error.pixelCount:0}const [w,h]=ratio.split(":").map(Number);return <button key={ratio} type="button" aria-label={`Aspect ratio ${ratio}`} aria-pressed={settings.aspectRatio===ratio} disabled={invalid} title={`${count.toLocaleString()} pixels${invalid?" exceeds cap":""}`} onClick={()=>setSettings(old=>({...old,aspectRatio:ratio}))}><span aria-hidden="true" style={{display:"inline-block",width:24*w/Math.max(w,h),height:24*h/Math.max(w,h),border:"1px solid currentColor"}}/>{ratio}</button>})}</fieldset>
            <label className="field-row"><span>Long edge</span><select aria-label="Long edge" value={settings.longEdge} onChange={e=>setSettings(old=>({...old,longEdge:Number(e.target.value) as GenerationSettings['longEdge']}))}>{IMAGE_SIZES.map(size=><option key={size} value={size}>{size}</option>)}</select></label>
            {!dimensions&&<p role="alert">This size and ratio exceed the pixel cap. Choose an enabled ratio.</p>}
            <label className="field-row"><span>Steps</span><input aria-label="Steps" type="number" min={8} max={50} value={steps} onChange={e=>setSteps(Number(e.target.value))} onBlur={()=>setSteps(Math.min(50,Math.max(8,Math.round(steps||20))))}/></label>
            <label className="field-row"><span>CFG</span><input aria-label="CFG" type="number" min={1} max={6} step={0.1} value={requestedCfg} onChange={e=>setRequestedCfg(Number(e.target.value))} onBlur={()=>setRequestedCfg(Math.min(6,Math.max(1,requestedCfg||1)))}/></label>
            <label className="field-row"><span>Seed</span><input aria-label="Seed" type="number" min={0} max={4294967295} value={seed} placeholder="random" onChange={e=>{seedEdited.current=true;setSeed(e.target.value)}}/></label>
            <label><input type="checkbox" checked={seedLocked} onChange={e=>setSeedLocked(e.target.checked)}/> Lock seed</label><span aria-live="polite">Resolved seed: {job?.seed??"random"}</span>
            <fieldset><legend>LoRA</legend><select aria-label="Add LoRA" value="" disabled={!loraNames.length||settings.loras.length>=3} onChange={e=>{const name=e.target.value;if(name)setSettings(old=>({...old,loras:[...old.loras,name],loraWeights:{...old.loraWeights,[name]:0.8}}))}}><option value="">Select LoRA</option>{loraNames.filter(n=>!settings.loras.includes(n)).map(n=><option key={n}>{n}</option>)}</select>
            {!loraNames.length&&<p className="muted small">No installed LoRAs available.</p>}{settings.loras.map(name=><div key={name}><span>{name}</span><input aria-label={`Weight ${name}`} type="range" min={0} max={1} step={0.05} value={settings.loraWeights[name]??0.8} onChange={e=>setSettings(old=>({...old,loraWeights:{...old.loraWeights,[name]:Number(e.target.value)}}))}/><button type="button" aria-label={`Remove ${name}`} onClick={()=>setSettings(old=>({...old,loras:old.loras.filter(n=>n!==name)}))}>Remove</button></div>)}</fieldset>
            <details><summary>Model / encoder and sampling</summary><small>{comfyStatus?.workflow}</small><p>{comfyStatus?.encoder?.filename}</p><label>Sampler<select value={settings.sampler} onChange={e=>setSettings(old=>({...old,sampler:e.target.value as GenerationSettings['sampler']}))}>{IMAGE_SAMPLERS.map(v=><option key={v}>{v}</option>)}</select></label><label>Scheduler<select value={settings.scheduler} onChange={e=>setSettings(old=>({...old,scheduler:e.target.value as GenerationSettings['scheduler']}))}>{IMAGE_SCHEDULERS.map(v=><option key={v}>{v}</option>)}</select></label></details>
            <details><summary>Negative groups</summary><fieldset disabled={negativeLocked||requestedCfg<2.5}>{(["qualityFloor","anatomy","text","artifacts"] as Array<keyof NegativeGroups>).map(key=><label key={key}><input type="checkbox" checked={negativeGroups[key]} onChange={e=>updateNegativeGroup(key,e.target.checked)}/>{key}</label>)}</fieldset></details>
            <div className="engine-status"><button type="button" onClick={checkComfyUI} disabled={checkingComfy}>{checkingComfy?"Checking…":"Refresh engine"}</button><span role="status">{checkingComfy?"checking":engineError?"error":"idle"}</span></div>{engineError&&<span className="error-chip" role="alert">{engineError}</span>}
          </section></details>
          <section className="panel-card stack-sm">
            <p className="eyebrow">Image to prompt</p><h2>Describe image</h2>
            <p className="muted small">Use a local vision model to create a starting point.</p>
            <input type="file" ref={fileInputRef} accept="image/*" onChange={handleImageUpload} disabled={uploadingImage} hidden id="image-upload" />
            <label htmlFor="image-upload" className="btn btn-secondary">{uploadingImage ? "Describing image…" : "Upload image"}</label>
            {describeError && <p className="error-text">{describeError}</p>}
          </section>
          <PresetsPanel draft={draft} validationAllowed={validation.allowed} onLoad={(loaded) => { setDraft({ ...emptyDraft, ...loaded }); setPromptSource("controls"); if (hasExplicitSelections(loaded)) setExplicitMode(true); }} />
        </aside>
      </div>

      <div className="sticky-bottom-action utility-dock">
        <button type="button" className="btn" onClick={()=>setJobOpen(true)}>Latest image job</button>
        <button type="button" className="btn" onClick={()=>setNotepadOpen(true)}>Notepad</button>
        <label className="finishing-toggle"><input type="checkbox" checked={settings.finishing} onChange={e=>setSettings(old=>({...old,finishing:e.target.checked}))}/> Finishing pass <small>adds ~12 min</small></label>
        <button type="button" className="btn btn-primary generate-button" disabled={!validation.allowed||!negativeValidation.ok||submitting||!comfyStatus?.ready||!dimensions} onClick={()=>void generateImage()}>{submitting?"Adding to queue?":"Generate image"}</button>
      </div>

      {mounted && createPortal(<>
        <ImageJobDrawer open={jobOpen} onClose={() => setJobOpen(false)} job={job} running={latestJobActive} onReuseSeed={(value) => setSeed(String(value))} />
        <Notepad open={notepadOpen} onClose={() => setNotepadOpen(false)} text={notepadText} onChange={setNotepadText} onLoad={() => { loadFromNotepad(); onShowPrompt(); }} onCopy={() => copy(notepadText, "np")} copied={copied === "np"} />
      </>, document.body)}
    </div>
  );
}
