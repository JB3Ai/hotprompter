import { Draft, FieldDef } from './types';
import { FIELD_DEFS } from './fieldDefs';

export const EXPLICIT_KEYS = new Set(
  FIELD_DEFS.filter((f) => f.explicit).map((f) => f.key)
);

export const emptyDraft: Draft = Object.fromEntries(FIELD_DEFS.map((f) => [f.key, ""]));

export function randomizeDraft(): Draft {
  const d: Draft = {};
  for (const f of FIELD_DEFS) {
    d[f.key] = f.options[Math.floor(Math.random() * f.options.length)];
  }
  if (d.fantasyRace === "human") d.fantasyRace = "";
  if (d.features === "none") d.features = "";
  return d;
}

export function hasExplicitSelections(draft: Draft): boolean {
  return Object.entries(draft).some(([k, v]) => EXPLICIT_KEYS.has(k) && v !== "");
}

/** Whitelist + length-cap submitted drafts. Drops explicit keys unless allowed. */
export function sanitizeDraft(body: unknown, allowExplicit: boolean): Draft {
  const allowedKeys = new Set(
    FIELD_DEFS.filter((f) => allowExplicit || !f.explicit).map((f) => f.key)
  );
  return Object.fromEntries(
    Object.entries((body ?? {}) as Record<string, unknown>)
      .filter(([k]) => allowedKeys.has(k))
      .map(([k, v]) => [k, String(v).slice(0, 200)])
  );
}