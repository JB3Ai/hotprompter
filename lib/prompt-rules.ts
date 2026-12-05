export type Tier = "wide" | "full" | "medium" | "cowboy" | "closeup" | "macro";

export const TIER_BUDGET: Record<Tier, number> = {
  wide: 6, full: 8, medium: 12, cowboy: 12, closeup: 18, macro: 20,
};

/** Framing values must match these strings exactly. */
export const FRAMING_TIER: Record<string, Tier> = {
  "extreme wide shot": "wide",
  "full body": "full",
  "cowboy shot": "cowboy",
  "medium shot": "medium",
  "close-up": "closeup",
  "face close-up": "closeup",
  "extreme close-up": "macro",
  "macro detail": "macro",
};

/** Only emitted at medium or tighter — invisible at 512 in a full-body frame. */
export const DETAIL_KEYS = new Set([
  "eyebrows", "lashes", "eyeShape", "lips", "features", "areola", "pubicHair", "freckles",
]);

/** Never emitted at full-body or wider. */
export const DROP_AT_FULL = new Set([
  "footwear", "thighs", "muscleDef", "bodyHair", "tattoos", "piercings", "accessories",
]);

export type Rule = {
  when: { key: string; values: string[] };
  suppress?: string[];
  force?: Record<string, string>;
};

export const RULES: Rule[] = [
  // bare states own the wardrobe axis
  { when: { key: "wearing", values: ["completely naked", "topless", "bottomless", "topless in panties"] },
    suppress: ["lingerieStyle", "undressState"] },
  // hair length owns the hair axis
  { when: { key: "hairLength", values: ["shaved head"] }, suppress: ["hairStyle", "hairColor"] },
  { when: { key: "hairLength", values: ["buzz cut"] }, suppress: ["hairStyle"] },
  // chest descriptors don't apply
  { when: { key: "persona", values: ["man", "two men"] }, suppress: ["breastSize", "areola"] },
  // multi-subject: one set of descriptors can't cover both bodies
  { when: { key: "persona", values: ["two women", "two men", "woman and man", "group of people"] },
    suppress: ["heritage", "freckles", "tattoos", "piercings", "bodyHair"] },
  // the act implies the state of dress
  { when: { key: "action", values: ["getting dressed", "undressing", "striptease", "getting out of the shower"] },
    suppress: ["wearing", "undressState"] },
  // genital/areola detail is unreadable in a full-body frame
  { when: { key: "framing", values: ["full body", "extreme wide shot"] },
    suppress: ["areola", "pubicHair", "eyebrows", "lashes", "lips", "features"] },
];