export type Tier = "wide" | "full" | "medium" | "cowboy" | "closeup" | "macro";

export const TIER_BUDGET: Record<Tier, number> = {
  wide: 6, full: 8, medium: 12, cowboy: 12, closeup: 18, macro: 20,
};

/** Keyed on cameraAngle values — these strings must exist in that field. */
export const FRAMING_TIER: Record<string, Tier> = {
  "extreme wide shot": "wide",
  "full body": "full",
  "cowboy shot": "cowboy",
  "medium shot": "medium",
  "close-up": "closeup",
  "extreme close-up": "macro",
  "macro detail": "macro",
};

/** Unreadable at full-body or wider. */
export const FULL_BODY_HIDDEN = new Set(["genitalDetail", "bodyDetail"]);

export type Rule = {
  when: { key: string; values: string[] };
  suppress?: string[];
};

export const RULES: Rule[] = [
  { when: { key: "attire", values: ["fully clothed", "lingerie / boudoir attire"] }, suppress: ["genitalDetail"] },
  { when: { key: "hairLength", values: ["buzz cut", "pixie cut"] }, suppress: ["hairStyle"] },
  { when: { key: "persona", values: ["man"] }, suppress: ["breastSize"] },
];
