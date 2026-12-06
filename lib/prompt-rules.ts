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
  // bare states own the wardrobe axis
  { when: { key: "wearing", values: ["completely naked", "naked"] },
    suppress: ["nudityLevel", "outfit"] },
  { when: { key: "wearing", values: ["underwear", "lingerie"] },
    suppress: ["outfit"] },
  // nudity level is redundant once bare
  { when: { key: "nudityLevel", values: ["full nudity, artistic", "full nudity, natural"] },
    suppress: ["outfit"] },
  // clothed hides genitalia
  { when: { key: "nudityLevel", values: ["fully clothed", "lingerie / boudoir attire"] },
    suppress: ["genitalDetail"] },
  // hair length owns the hair axis
  { when: { key: "hairLength", values: ["buzz cut", "pixie cut"] }, suppress: ["hairStyle"] },
  // no chest descriptors
  { when: { key: "persona", values: ["man"] }, suppress: ["breastSize"] },
  // the act implies the state of dress
  { when: { key: "adultAction", values: ["striptease"] }, suppress: ["wearing", "nudityLevel"] },
  { when: { key: "adultTheme", values: ["undressing for bed"] }, suppress: ["wearing"] },
  // genital detail is invisible in a full-body frame
  { when: { key: "cameraAngle", values: ["full body", "extreme wide shot"] },
    suppress: ["genitalDetail", "bodyDetail"] },
];
