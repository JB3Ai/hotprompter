import type { Draft } from "./types";
import { FIELD_DEFS } from "./fieldDefs";
import { SUBJECT_KEYS, NULL_VALUES } from "./constants";
import { EXPLICIT_KEYS } from "./options";
import {
  RULES, FRAMING_TIER, TIER_BUDGET, DETAIL_KEYS, DROP_AT_FULL, type Tier,
} from "./prompt-rules";

const byKey = new Map(FIELD_DEFS.map((f) => [f.key, f]));

export type BuildOptions = { allowExplicit?: boolean };

/** Apply conflict rules. Later rules see earlier suppression. */
export function resolveDraft(draft: Draft): Draft {
  const out: Draft = { ...draft };
  for (const r of RULES) {
    const v = out[r.when.key];
    if (!v || !r.when.values.includes(v)) continue;
    for (const k of r.suppress ?? []) delete out[k];
    Object.assign(out, r.force ?? {});
  }
  return out;
}

/** Emission order: style → subject → head → body → explicit → wardrobe → pose → scene → camera. */
const ORDER: string[] = [
  "renderStyle",
  "persona", "age", "fantasyRace", "heritage",
  "faceShape", "eyeColor", "eyeShape", "eyebrows", "lashes", "makeup", "lips", "freckles", "glasses",
  "hairColor", "hairTexture", "hairLength", "hairStyle",
  "body", "skinTone", "muscleDef", "belly", "thighs", "buttSize", "breastSize", "areola", "pubicHair", "bodyHair", "tattoos", "piercings", "features",
  "wearing", "undressState", "lingerieStyle", "footwear", "accessories",
  "action", "adultAction", "reveal", "props", "expression", "mood",
  "scene", "background", "timeOfDay", "lighting", "colourGrade",
  "cameraAngle", "framing",
];

const S1 = new Set(ORDER.slice(0, ORDER.indexOf("wearing")));
const S2 = new Set(ORDER.slice(ORDER.indexOf("wearing"), ORDER.indexOf("scene")));
const S3 = new Set(ORDER.slice(ORDER.indexOf("scene")));

const SUBJ = new Set<string>(SUBJECT_KEYS);

function score(key: string, tier: Tier): number {
  const def = byKey.get(key);
  if (!def) return 0;
  const tight = tier === "closeup" || tier === "macro";
  let p = def.core ? 3 : 0;
  if (def.explicit) p += tight ? 4 : 1;
  if (DETAIL_KEYS.has(key)) p += tight ? 3 : 0;
  return p;
}

function subjectClause(d: Draft): string {
  const persona = d.persona ?? "woman";
  const age = d.age ? `${d.age}-year-old ` : "";
  const race = d.fantasyRace && d.fantasyRace !== "human" ? ` ${d.fantasyRace}` : "";
  const heritage = d.heritage ? ` of ${d.heritage} heritage` : "";
  return `an adult ${age}${persona}${race}${heritage}`;
}

export function buildPrompt(raw: Draft, opts: BuildOptions = {}): string {
  const d = resolveDraft(raw);
  if (!opts.allowExplicit) {
    for (const key of EXPLICIT_KEYS) delete d[key];
    for (const field of FIELD_DEFS) {
      if (field.explicit) delete d[field.key];
    }
  }
  const tier = FRAMING_TIER[d.framing ?? ""] ?? "medium";
  const budget = TIER_BUDGET[tier];

  const eligible = ORDER.filter((k) => {
    const v = d[k];
    if (!v || NULL_VALUES.has(v) || SUBJ.has(k)) return false;
    if (DROP_AT_FULL.has(k) && (tier === "full" || tier === "wide")) return false;
    if (DETAIL_KEYS.has(k) && tier !== "medium" && tier !== "closeup" && tier !== "macro") return false;
    return true;
  });

  const kept = new Set(
    eligible
      .map((k) => ({ k, p: score(k, tier) }))
      .sort((a, b) => b.p - a.p)
      .slice(0, budget)
      .map((s) => s.k),
  );

  const pick = (bucket: Set<string>) =>
    ORDER.filter((k) => bucket.has(k) && kept.has(k)).map((k) => d[k]);

  const sentences = [
    [subjectClause(d), ...pick(S1)].filter(Boolean).join(", "),
    pick(S2).join(", "),
    pick(S3).join(", "),
  ].filter(Boolean);

  // "no X" values survive at CFG 1, where the negative is discarded
  const absences = ORDER.filter((k) => d[k]?.startsWith("no ")).map((k) => d[k]);
  if (absences.length) sentences.push(absences.join(", "));

  return sentences.join(". ") + ".";
}

export function buildNegativePrompt(): string {
  return [
    "minor, underage, child, teen, loli, shota, school setting,",
    "non-consensual, distressed, crying, forced,",
    "low quality, deformed, bad anatomy, extra limbs, extra fingers,",
    "blurry, watermark, text, signature, cropped, worst quality"
  ].join(" ");
}

const blockedPatterns: RegExp[] = [
  /\bminor\b/i, /\bunderage\b/i, /\bchild\b/i, /\bteen\b/i,
  /\bschool(?:girl|boy)?\b/i, /\byoung[- ]?looking\b/i,
  /\bloli\b/i, /\bshota\b/i, /\bkid\b/i, /\bbaby\b/i, /\btoddler\b/i,
  /\bnon[- ]?consensual\b/i, /\brape\b/i, /\bincest\b/i,
  /\breal person\b/i, /\bcelebrity\b/i, /\bbarely legal\b/i,
  /\bforced\b/i, /\bforcing\b/i, /\bunconscious\b/i, /\bdrugged\b/i,
  /\breluctant\b/i, /\bstruggling\b/i, /\bslave\b/i,
  /\bheld captive\b/i, /\bkidnapped\b/i,
  /\btied up\b/i, /\bgagged\b/i, /\bcrying\b/i, /\bscared\b/i, /\bafraid\b/i
];

export type ValidationResult = { allowed: boolean; reason: string | null };

export function validatePrompt(prompt: string): ValidationResult {
  const text = prompt.trim();
  if (!text) return { allowed: false, reason: "Select at least a persona, age, and style." };

  for (const p of blockedPatterns) {
    if (p.test(text)) return { allowed: false, reason: "This prompt contains disallowed content." };
  }

  if (!/\badult\b/i.test(text) || !/\b\d{2}-year-old\b/i.test(text)) {
    return { allowed: false, reason: "The subject must be a clearly described adult." };
  }

  return { allowed: true, reason: null };
}
