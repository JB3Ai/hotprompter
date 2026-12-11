export const SUBJECT_GROUP = "Subject";
export const EXPLICIT_GROUP = "Explicit (18+)";
export const LOOK_GROUP = "Look & Camera";
export const SCENE_GROUP = "Scene & Theme";

export const GROUPS = [SUBJECT_GROUP, EXPLICIT_GROUP, LOOK_GROUP, SCENE_GROUP] as const;

/** Fields emitted by the prompt's subject clause. */
export const SUBJECT_KEYS = ["persona", "fantasyRace", "age", "heritage"] as const;

/** Values omitted when building the prompt. */
export const NULL_VALUES = new Set([
  "surprise me", "none", "no props", "clean", "human", "no tattoos", "no piercings",
  "no glasses", "no freckles", "no body hair", "barefoot"
]);
