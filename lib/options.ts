export type Draft = Record<string, string>;

export type FieldDef = {
  key: string;
  label: string;
  group: string;
  options: string[];
  explicit?: boolean;
  core?: boolean;
};

import { SUBJECT_GROUP, EXPLICIT_GROUP, LOOK_GROUP, SCENE_GROUP, GROUPS } from "./constants";
export { SUBJECT_GROUP, EXPLICIT_GROUP, LOOK_GROUP, SCENE_GROUP, GROUPS } from "./constants";

export const FIELD_DEFS: FieldDef[] = [
  { key: "persona", label: "Persona", group: SUBJECT_GROUP, core: true, options: [
    "woman", "man", "androgynous person", "nonbinary person"
  ]},
  { key: "fantasyRace", label: "Species", group: SUBJECT_GROUP, core: true, options: [
    "human", "elf", "dark elf", "high elf", "wood elf", "orc", "tiefling", "vampire",
    "succubus", "incubus", "demon", "angel", "fallen angel", "witch", "fairy", "mermaid",
    "android", "cyborg", "alien", "catgirl", "foxgirl", "wolfgirl", "dragon girl",
    "bunny girl", "cow girl", "slime girl"
  ]},
  { key: "age", label: "Age (adults only)", group: SUBJECT_GROUP, core: true, options: [
    "21", "25", "30", "35",
    "40", "45", "55"
  ]},
  { key: "heritage", label: "Heritage / Country", group: SUBJECT_GROUP, core: true, options: [
    "American", "european", "Japanese", "Korean",
    "Chinese", "Thai", "Vietnamese", "Filipino",
    "Indian", "Pakistani", "Iranian", "Turkish",
    "Egyptian", "Moroccan", "Nigerian", "Ethiopian",
    "Kenyan", "African-American", "Afro-Caribbean", "Brazilian",
    "Mexican", "Colombian", "Argentinian", "Cuban",
    "Italian", "Spanish", "French", "German",
    "British", "Irish", "Swedish", "Norwegian",
    "Danish", "Polish", "Ukrainian", "Russian",
    "Greek", "Australian", "Māori", "Samoan",
    "Inuit", "Kazakh", "Mongolian"
  ]},
  { key: "body", label: "Build / Body Type", group: SUBJECT_GROUP, core: true, options: [
    "slim", "lean and toned", "athletic", "muscular",
    "curvy", "voluptuous", "petite", "tall and statuesque",
    "plus-size", "average build"
  ]},
  { key: "breastSize", label: "Breast Size", group: EXPLICIT_GROUP, explicit: true, options: [
    "small breasts", "medium breasts", "large breasts", "extra-large breasts",
    "very large breasts"
  ]},
  { key: "buttSize", label: "Butt Size", group: EXPLICIT_GROUP, explicit: true, options: [
    "small butt", "slim butt", "athletic butt", "firm butt",
    "large butt", "very large butt"
  ]},
  { key: "hairColor", label: "Hair Color", group: SUBJECT_GROUP, core: true, options: [
    "jet black", "dark brown", "chestnut brown", "auburn",
    "copper red", "bright red", "strawberry blonde", "golden blonde",
    "ash blonde", "platinum blonde", "silver", "grey",
    "white", "pastel pink", "lavender", "violet",
    "blue", "teal", "mint green", "two-tone black and red"
  ]},
  { key: "hairLength", label: "Hair Length", group: SUBJECT_GROUP, options: [
    "buzz cut", "pixie cut", "short", "chin-length bob",
    "shoulder-length", "mid-back length", "waist-length"
  ]},
  { key: "hairStyle", label: "Hairstyle", group: SUBJECT_GROUP, options: [
    "worn loose", "high ponytail", "low ponytail", "messy bun",
    "sleek bun", "single french braid", "twin braids", "dreadlocks",
    "afro", "undercut", "wolf cut", "layered cut",
    "hime cut with blunt bangs", "curtain bangs", "side-swept bangs", "top knot"
  ]},
  { key: "eyeColor", label: "Eye Color", group: SUBJECT_GROUP, options: [
    "dark brown", "amber", "hazel", "green",
    "blue", "grey", "heterochromia (one blue, one gold)", "crimson red",
    "metallic gold"
  ]},
  // Sources: wearing -> nudityLevel -> outfit. Existing literals moved in order; duplicates removed.
  { key: "attire", label: "Attire", group: EXPLICIT_GROUP, explicit: true, core: true, options: [
    "completely naked", "naked", "underwear", "lingerie",
    "stockings", "pantyhose", "towel", "swimsuit",
    "latex outfit", "dominatrix outfit", "gothic outfit", "e-girl outfit",
    "bunny outfit", "maid outfit", "nurse roleplay outfit", "business attire",
    "police roleplay outfit", "military outfit", "pilot outfit", "fantasy outfit",
    "royal attire", "nun roleplay outfit", "cowgirl outfit", "elegant outfit",
    "glamorous outfit", "party outfit", "dancer outfit", "fitness outfit",
    "fully clothed", "lingerie / boudoir attire", "implied nudity, strategically covered", "partial nudity",
    "full nudity, artistic", "full nudity, natural", "pajamas", "gothic fashion",
    "e-girl fashion", "nurse outfit", "yoga tight sweatpants", "college casual",
    "librarian style", "police uniform", "military uniform", "pilot uniform",
    "chef whites", "scientist outfit", "futuristic scientist", "cyberpunk fashion",
    "nun habit", "elegant fashion", "glamorous fashion", "fitness wear",
    "tennis outfit", "streetwear", "skater style", "hipster style",
    "punk style", "rocker style", "biker style", "bohemian style",
    "vintage fashion", "artist outfit", "traveler outfit"
  ]},
  { key: "adultAction", label: "Adult Act / Pose", group: EXPLICIT_GROUP, explicit: true, core: true, options: [
    "breast reveal", "breast grab", "squeezing breasts", "spreading buttocks",
    "spreading vulva", "fingering", "squirting", "riding a dildo",
    "striptease", "lap dance", "footjob", "handjob",
    "oral sex while kneeling", "deep throat", "titjob", "facial",
    "creampie", "ejaculate on body", "bukkake", "gangbang",
    "missionary position", "mating press", "doggystyle", "cowgirl position",
    "reverse cowgirl", "squatting on top", "spooning", "anal sex",
    "69 position", "facesitting", "rimming", "fingered by partner"
  ]},
  { key: "genitalDetail", label: "Genital Detail", group: EXPLICIT_GROUP, explicit: true, options: [
    "visible labia", "pussy close-up", "spread pussy", "wet pussy",
    "glistening folds", "clit visible", "erect cock", "veiny cock",
    "circumcised", "uncircumcised", "cock close-up", "balls visible",
    "cum strings", "dripping", "wetness on thighs"
  ]},
  { key: "fluids", label: "Fluids / Mess", group: EXPLICIT_GROUP, explicit: true, options: [
    "clean", "sweaty skin", "glistening skin", "wet hair",
    "wet body", "dripping wet", "slick with oil", "baby oil sheen",
    "drool", "saliva strings", "tears", "runny makeup",
    "cum on skin", "cum dripping", "squirt", "wet sheets",
    "steam on skin"
  ]},
  // Sources: bodyDetail -> features. Existing literals moved in order; duplicates removed.
  { key: "bodyDetail", label: "Body Detail", group: SUBJECT_GROUP, options: [
    "visible ribs", "collarbone definition", "hip bones", "soft belly folds",
    "cellulite", "stretch marks", "tan lines", "bikini tan lines",
    "goosebumps", "flushed chest", "hard nipples through fabric", "nipples visible",
    "bouncing breasts", "breasts pressed against a surface", "ass pressed against a surface", "thighs pressed together",
    "none", "freckles", "beauty mark", "arm tattoos",
    "full sleeve tattoos", "delicate piercings", "stylish glasses", "subtle scar",
    "dimples"
  ]},
  // Sources: expression -> mood -> personality. Existing literals moved in order; duplicates removed.
  { key: "expression", label: "Expression", group: SUBJECT_GROUP, core: true, options: [
    "neutral", "happy", "laughing", "shy",
    "serious", "sad", "angry", "flirty",
    "exhausted", "shocked", "confident", "romantic",
    "playful", "mysterious", "dramatic", "sensual",
    "serene", "melancholic", "empowering", "mischievous",
    "calm", "seductive", "dominant", "submissive",
    "passionate", "loyal", "kinky", "rebellious",
    "adventurous", "sweet", "empathetic", "creative",
    "quirky", "witty", "nerdy"
  ]},
  // Sources: adultTheme -> additionalTheme -> intimacy -> relationshipDynamic. Existing literals moved in order; duplicates removed.
  { key: "theme", label: "Theme", group: SCENE_GROUP, options: [
    "waking up together", "shower together", "undressing for bed", "lazy sunday morning",
    "coming home from work", "stolen moment", "photoshoot gone further", "massage that escalates",
    "truth or dare", "skinny dipping", "stuck in the rain", "power cut by candlelight",
    "snowed in", "last night of the holiday", "reunion after time apart", "consensual BDSM",
    "brat taming roleplay", "breeding fantasy", "cuckolding fantasy", "femdom",
    "foot fetish", "furry fantasy", "trans / futanari fantasy", "guided masturbation",
    "lesbian scene", "lingerie fantasy", "RPG fantasy", "goth fantasy",
    "mafia fantasy", "travel romance", "solo portrait", "romantic couple embracing",
    "intimate couple, consensual adults", "passionate kiss", "sensual dance for a partner", "lovers in afterglow, relaxed",
    "best friends", "coworkers", "girlfriends", "gym partners",
    "long-distance partners", "neighbors", "roommates", "first date",
    "holiday getaway", "outdoor adventure", "workplace crush", "coffee-shop date",
    "cozy night in"
  ]},
  // Sources: renderStyle -> lighting -> timeOfDay -> colourGrade. Existing literals moved in order; duplicates removed.
  { key: "look", label: "Look & Lighting", group: LOOK_GROUP, core: true, options: [
    "photorealistic photograph", "hyperrealistic photo", "cinematic photograph", "editorial fashion photograph",
    "35mm film photograph", "polaroid snapshot", "anime illustration (seinen style)", "retro 90s anime style",
    "manga style", "digital painting", "fantasy oil painting", "watercolor illustration",
    "3D render (Unreal Engine)", "stylized 3D animated look", "cyberpunk concept art", "gothic dark art",
    "pixel art", "golden hour sunlight", "soft window light", "warm low-key lighting",
    "neon rim lighting", "high-key softbox lighting", "overcast diffused light", "cool moonlight",
    "flickering candlelight", "dramatic chiaroscuro", "sunset backlight", "blue hour ambient light"
  ]},
  // Sources: cameraAngle -> composition -> camera. Existing literals moved in order; duplicates removed.
  { key: "cameraAngle", label: "Camera Angle", group: LOOK_GROUP, options: [
    "eye level", "low angle", "high angle", "POV",
    "over-the-shoulder", "close-up", "medium shot", "full body",
    "cowboy shot", "extreme close-up", "extreme wide shot", "macro detail",
    "side profile", "selfie", "top-down", "focus blur",
    "cinematic framing", "tasteful crop", "full-body composition", "close-up on expression",
    "over-the-shoulder silhouette", "mirror reflection", "sheet-draped recline", "35mm lens",
    "50mm lens", "85mm portrait lens", "100mm macro lens", "wide-angle lens",
    "shallow depth of field", "deep focus", "editorial framing", "symmetrical composition"
  ]},
  // Sources: scene -> background. Existing literals moved in order; duplicates removed.
  { key: "scene", label: "Scene / Location", group: SCENE_GROUP, core: true, options: [
    "bedroom", "living room", "shower", "disco",
    "mountain viewpoint", "park", "public transport", "fantasy dungeon",
    "beach", "desert", "swimming pool", "city",
    "graveyard", "restaurant", "dojo", "church",
    "cave", "casino", "pool-table room", "garage",
    "shopping mall", "castle courtyard", "waterfall", "forest",
    "inside a car", "airplane cabin", "cinema", "office",
    "restroom", "jacuzzi", "sauna", "bathroom",
    "tent", "yacht", "penthouse suite", "hot spring",
    "rooftop terrace", "beach bungalow", "kitchen", "art loft",
    "wine cellar", "chalet", "library", "outdoor lounge",
    "treehouse", "castle hall", "rain-streaked window", "cherry blossoms",
    "ocean horizon", "floor-to-ceiling bookshelf", "minimalist concrete wall", "gradient studio backdrop"
  ]},
  { key: "finish", label: "Quality Tail", group: LOOK_GROUP, options: [
    "high detail", "photoreal skin texture", "sharp focus on the eyes", "professional quality",
    "8k detail", "film grain", "natural imperfections", "candid feel",
    "polished retouch", "raw unretouched"
  ]}
];

const MIGRATION_SOURCES: Record<string, readonly string[]> = {
  attire: ["attire", "wearing", "nudityLevel", "outfit"],
  expression: ["expression", "mood", "personality"],
  theme: ["theme", "adultTheme", "additionalTheme", "intimacy", "relationshipDynamic"],
  bodyDetail: ["bodyDetail", "features"],
  look: ["look", "renderStyle", "lighting"],
  cameraAngle: ["cameraAngle", "composition"],
};

/** Canonical ownership key for legacy preset controls. */
export function migrateFieldKey(key: string): string | undefined {
  return FIELD_DEFS.find(field => (MIGRATION_SOURCES[field.key] ?? [field.key]).includes(key))?.key;
}

/** Preserve valid canonical values; otherwise apply legacy source precedence. */
export function migrateDraft(old: Record<string, string>): Record<string, string> {
  const migrated: Record<string, string> = {};
  for (const field of FIELD_DEFS) {
    const sources = MIGRATION_SOURCES[field.key] ?? [field.key];
    const selected = sources.map(key => old[key]).find(value => typeof value === "string" && value.length > 0);
    if (selected !== undefined && field.options.includes(selected)) migrated[field.key] = selected;
  }
  return migrated;
}


export const EXPLICIT_KEYS = new Set(
  FIELD_DEFS.filter((f) => f.explicit).map((f) => f.key)
);

export const emptyDraft: Draft = Object.fromEntries(FIELD_DEFS.map((f) => [f.key, ""]));

/** Nude by default; the user opts into clothing via `attire`. */
export const defaultDraft: Draft = { ...emptyDraft, attire: "completely naked" };

const CORE_KEYS = FIELD_DEFS.filter((f) => f.core).map((f) => f.key);
const SPICE_KEYS = FIELD_DEFS.filter((f) => !f.core).map((f) => f.key);

function pick<T>(list: readonly T[]): T {
  return list[Math.floor(Math.random() * list.length)];
}

/** Randomises the core fields, then sprinkles a few optional ones. */
export function randomizeDraft(): Draft {
  const d: Draft = {};
  for (const key of CORE_KEYS) {
    if (key === "heritage" && d.fantasyRace !== "human") continue;
    const field = FIELD_DEFS.find((f) => f.key === key);
    if (field) d[key] = pick(field.options);
  }
  const extras = [...SPICE_KEYS].sort(() => Math.random() - 0.5).slice(0, 4);
  for (const key of extras) {
    const field = FIELD_DEFS.find((f) => f.key === key);
    if (field) d[key] = pick(field.options);
  }
  return d;
}

export function hasExplicitSelections(draft: Draft): boolean {
  return Object.entries(draft).some(([k, v]) => EXPLICIT_KEYS.has(k) && v !== "");
}

/** Whitelist + length-cap submitted drafts. Drops explicit keys unless allowed. */
export function sanitizeDraft(body: unknown, allowExplicit: boolean): Draft {
  const incoming = body && typeof body === "object" && !Array.isArray(body)
    ? Object.fromEntries(Object.entries(body).filter((entry): entry is [string, string] => typeof entry[1] === "string"))
    : {};
  const migrated = migrateDraft(incoming);
  const allowedKeys = new Set(
    FIELD_DEFS.filter((f) => allowExplicit || !f.explicit).map((f) => f.key)
  );
  return Object.fromEntries(
    Object.entries(migrated)
      .filter(([k]) => allowedKeys.has(k))
      .map(([k, v]) => [k, String(v).slice(0, 200)])
  );
}
