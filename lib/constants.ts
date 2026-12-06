export const EXPLICIT_GROUP = "Adult Explicit (18+)";
export const ADULT_STYLE_GROUP = "Adult Styling & Camera (18+)";
export const ADULT_THEME_GROUP = "Adult Theme & Personality (18+)";

/** Fields emitted by the prompt's subject clause. */
export const SUBJECT_KEYS = ["persona", "age", "fantasyRace"] as const;

/** Values omitted when building the prompt. */
export const NULL_VALUES = new Set([
  "surprise me", "none", "no props", "clean", "human", "no tattoos", "no piercings",
  "no glasses", "no freckles", "no body hair", "barefoot"
]);

export const GROUPS = [
  "Render Style",
  "Character",
  "Hair",
  "Look",
  "Scene & Action",
  "Technical",
  ADULT_STYLE_GROUP,
  ADULT_THEME_GROUP,
  EXPLICIT_GROUP
] as const;
