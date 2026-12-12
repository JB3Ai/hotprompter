import type { Draft } from "./types";
import { FIELD_DEFS, migrateDraft } from "./options";
import { SUBJECT_KEYS, NULL_VALUES } from "./constants";
import { EXPLICIT_KEYS } from "./options";
import { RULES, FRAMING_TIER, TIER_BUDGET, FULL_BODY_HIDDEN, type Tier } from "./prompt-rules";

const byKey = new Map(FIELD_DEFS.map((f) => [f.key, f]));

export type BuildOptions = { allowExplicit?: boolean };

export function resolveDraft(draft: Draft): Draft {
  const out: Draft = { ...draft };
  for (const r of RULES) {
    const v = out[r.when.key];
    if (!v || !r.when.values.includes(v)) continue;
    for (const k of r.suppress ?? []) delete out[k];
  }
  return out;
}

/** Subject, explicit/look, then scene; finish is outside the budget. */
const ORDER: string[] = [
  "persona", "fantasyRace", "age", "heritage", "body", "breastSize", "buttSize", "bodyDetail", "hairColor",
  "hairLength", "hairStyle", "eyeColor",
  "attire", "adultAction", "genitalDetail", "fluids",
  "expression", "look", "theme", "scene", "cameraAngle",
];

const S1 = new Set(ORDER.slice(0, ORDER.indexOf("attire")));
const S2 = new Set(ORDER.slice(ORDER.indexOf("attire"), ORDER.indexOf("theme")));
const S3 = new Set(ORDER.slice(ORDER.indexOf("theme")));
const SUBJ = new Set<string>(SUBJECT_KEYS);

function score(key: string, tier: Tier): number {
  const def = byKey.get(key);
  if (!def) return 0;
  const tight = tier === "closeup" || tier === "macro";
  let p = def.core ? 3 : 0;
  if (def.explicit) p += tight ? 4 : 1;
  if (FULL_BODY_HIDDEN.has(key)) p += tight ? 3 : 0;
  return p;
}

function subjectClause(d: Draft): string {
  const persona = d.persona ?? "woman";
  const age = d.age ? `${d.age}-year-old ` : "";
  const species = d.fantasyRace && d.fantasyRace !== "human" ? `${d.fantasyRace} ` : "";
  const heritage = d.heritage ? ` of ${d.heritage} heritage` : "";
  return `an adult ${age}${species}${persona}${heritage}`;
}

const NOUN_SUFFIX: Record<string, (v: string) => string> = {
  body: (v) => (/(frame|build|figure|physique)$/.test(v) ? v : `${v} build`),
  hairColor: (v) => `${v} hair`,
  eyeColor: (v) => `${v} eyes`,
  hairLength: (v) => (v.endsWith("-length") || v === "mid-back" ? `${v} hair` : v),
};

/** Control fields that never compete for budget. */
const FORCED = new Set(["cameraAngle"]);

export function buildPrompt(raw: Draft, opts: BuildOptions = {}): string {
  const d = resolveDraft(migrateDraft(raw));
  if (!opts.allowExplicit) for (const key of EXPLICIT_KEYS) delete d[key];

  const tier = FRAMING_TIER[d.cameraAngle ?? ""] ?? "medium";
  const budget = TIER_BUDGET[tier];

  const eligible = ORDER.filter((k) => {
    const v = d[k];
    if (!v || NULL_VALUES.has(v) || SUBJ.has(k)) return false;
    if (FULL_BODY_HIDDEN.has(k) && (tier === "full" || tier === "wide")) return false;
    return true;
  });

  const kept = new Set(
    eligible
      .map((k) => ({ k, p: score(k, tier) }))
      .sort((a, b) => b.p - a.p)
      .slice(0, budget)
      .map((s) => s.k),
  );

  for (const key of FORCED) if (d[key]) kept.add(key);

  const label = (k: string) => NOUN_SUFFIX[k]?.(d[k]) ?? d[k];
  const pick = (bucket: Set<string>) =>
    ORDER.filter((k) => bucket.has(k) && kept.has(k)).map(label);

  const base = [
    [subjectClause(d), ...pick(S1)].filter(Boolean).join(", "),
    pick(S2).join(", "),
    pick(S3).join(", "),
  ].filter(Boolean);

  // Fold fragments into the preceding sentence.
  const merged: string[] = [];
  for (const s of base) {
    if (s.split(", ").length < 2 && merged.length) merged[merged.length - 1] += `, ${s}`;
    else merged.push(s);
  }

  const absences = ORDER.filter((k) => d[k]?.startsWith("no ")).map((k) => d[k]);
  if (absences.length) merged.push(absences.join(", "));
  if (d.finish) merged.push(d.finish);

  return merged.join(". ") + ".";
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
