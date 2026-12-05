export type Draft = Record<string, string>;

export type FieldDef = {
  key: string;
  label: string;
  group: string;
  options: string[];
  explicit?: boolean;
  /** Included by randomizeDraft; high-impact fields only. */
  core?: boolean;
};

export const EXPLICIT_GROUP = "Explicit Detail (18+)";
export const ADULT_STYLE_GROUP = "Wardrobe & Undress (18+)";
export const ADULT_THEME_GROUP = "Scenario & Dynamic (18+)";
export const ACT_GROUP = "Pose & Act (18+)";
export const CAMERA_GROUP = "Camera & Framing";
export const LIGHT_GROUP = "Light & Mood";

export const GROUPS = [
  "Render Style",
  "Subject",
  "Face & Hair",
  "Body",
  ADULT_STYLE_GROUP,
  ACT_GROUP,
  "Scene",
  LIGHT_GROUP,
  CAMERA_GROUP,
  ADULT_THEME_GROUP,
  EXPLICIT_GROUP
] as const;

/** Keys consumed by buildPrompt's subject clause instead of the generic walk. */
export const SUBJECT_KEYS = ["persona", "age", "fantasyRace"] as const;

/** Values that carry no information and are dropped from the prompt. */
export const NULL_VALUES = new Set([
  "none", "no props", "clean", "human", "no tattoos", "no piercings",
  "no glasses", "no freckles", "no body hair", "barefoot"
]);

export const FIELD_DEFS: FieldDef[] = [
  // ---------- Render Style ----------
  { key: "renderStyle", label: "Medium / Look", group: "Render Style", core: true, options: [
    "amateur phone snapshot", "candid mirror selfie", "webcam screenshot aesthetic",
    "onlyfans-style bedroom selfie", "glossy magazine spread", "editorial fashion photograph",
    "soft-focus boudoir photograph", "art-nude gallery print", "vintage centerfold scan",
    "35mm film photograph", "expired-film colour cast", "polaroid instant photo",
    "disposable-camera flash photo", "POV camcorder still", "security-cam still",
    "hyperrealistic photograph", "photoreal skin with visible pores", "cinematic still frame",
    "semi-realistic anime", "cel-shaded anime", "90s OVA anime style", "doujin manga style",
    "ukiyo-e erotic print", "airbrushed pin-up poster", "oil-painted pin-up",
    "risque comic-book art", "stylised 3D render", "AI-girl 3D render",
    "cyberpunk concept art", "gothic dark art", "pixel art"
  ]},

  // ---------- Subject ----------
  { key: "persona", label: "Subject", group: "Subject", core: true, options: [
    "woman", "man", "trans woman", "futanari", "androgynous person", "nonbinary person",
    "two women", "two men", "woman and man", "mature woman", "mature man", "group of people"
  ]},
  { key: "age", label: "Age", group: "Subject", core: true, options: [
    "18", "19", "20", "21", "22", "23", "24", "25", "26", "27", "28", "29",
    "30", "32", "34", "36", "38", "40", "43", "46"
  ]},
  { key: "fantasyRace", label: "Species", group: "Subject", options: [
    "human", "elf", "dark elf", "high elf", "wood elf", "orc", "tiefling", "vampire",
    "succubus", "incubus", "demon", "angel", "fallen angel", "witch", "fairy", "mermaid",
    "android", "cyborg", "alien", "catgirl", "foxgirl", "wolfgirl", "dragon girl",
    "bunny girl", "cow girl", "slime girl"
  ]},
  { key: "heritage", label: "Heritage", group: "Subject", core: true, options: [
    "American", "european", "Japanese", "Korean", "Chinese", "Taiwanese", "Thai", "Vietnamese", "Filipino",
    "Indonesian", "Malaysian", "Indian", "Pakistani", "Sri Lankan", "Bangladeshi",
    "Iranian", "Turkish", "Lebanese", "Syrian", "Israeli", "Egyptian", "Moroccan",
    "Algerian", "Nigerian", "Ghanaian", "Ethiopian", "Kenyan", "South African",
    "African-American", "Afro-Caribbean", "Jamaican", "Brazilian", "Mexican",
    "Colombian", "Venezuelan", "Argentinian", "Cuban", "Peruvian", "Italian",
    "Spanish", "Portuguese", "French", "German", "Dutch", "British", "Irish",
    "Scottish", "Welsh", "Swedish", "Norwegian", "Danish", "Polish"
  ]},

  // ---------- Face & Hair ----------
  { key: "faceShape", label: "Face Shape", group: "Face & Hair", options: [
    "oval face", "round face", "heart-shaped face", "square jaw", "diamond face",
    "long face", "angular face", "soft round cheeks", "high cheekbones", "wide jaw"
  ]},
  { key: "eyeColor", label: "Eye Colour", group: "Face & Hair", options: [
    "dark brown eyes", "brown eyes", "amber eyes", "hazel eyes", "green eyes",
    "blue eyes", "grey eyes", "heterochromia", "crimson eyes", "gold eyes",
    "violet eyes", "black eyes"
  ]},
  { key: "eyeShape", label: "Eye Shape", group: "Face & Hair", options: [
    "almond eyes", "round eyes", "hooded eyes", "upturned eyes", "downturned eyes",
    "monolid eyes", "wide-set eyes", "sleepy eyes", "deep-set eyes", "cat-like eyes"
  ]},
  { key: "eyebrows", label: "Eyebrows", group: "Face & Hair", options: [
    "natural brows", "thick brows", "thin brows", "arched brows", "straight brows",
    "bleached brows", "bushy brows", "slit eyebrow", "feathered brows", "dark brows"
  ]},
  { key: "lashes", label: "Lashes", group: "Face & Hair", options: [
    "natural lashes", "long lashes", "false lashes", "mascara-coated lashes",
    "clumped wet lashes", "dramatic lashes", "sparse lashes", "curled lashes",
    "bottom-heavy lashes", "fluttery lashes"
  ]},
  { key: "makeup", label: "Makeup", group: "Face & Hair", options: [
    "bare-faced", "natural makeup", "soft glam", "smoky eye", "winged eyeliner",
    "red lipstick", "glossy lips", "heavy makeup", "goth makeup", "stage makeup",
    "smeared makeup", "runny mascara", "glitter makeup", "dewy makeup"
  ]},
  { key: "lips", label: "Lips", group: "Face & Hair", options: [
    "thin lips", "full lips", "bow-shaped lips", "glossy lips", "bitten lips",
    "chapped lips", "parted lips", "pouty lips", "wide mouth", "small mouth"
  ]},
  { key: "freckles", label: "Freckles", group: "Face & Hair", options: [
    "no freckles", "light freckles", "heavy freckles", "sun freckles",
    "freckles across the nose", "body freckles", "shoulder freckles",
    "chest freckles", "freckled cheeks", "faded freckles"
  ]},
  { key: "glasses", label: "Glasses", group: "Face & Hair", options: [
    "no glasses", "thin wire glasses", "thick black frames", "sunglasses",
    "reading glasses", "glasses pushed up into hair", "tinted glasses",
    "round glasses", "cat-eye glasses", "half-moon glasses"
  ]},
  { key: "hairColor", label: "Hair Colour", group: "Face & Hair", core: true, options: [
    "jet black hair", "blue-black hair", "dark brown hair", "chestnut hair", "auburn hair",
    "copper hair", "ginger hair", "strawberry blonde hair", "honey blonde hair",
    "platinum blonde hair", "silver hair", "white hair", "pastel pink hair",
    "lavender hair", "violet hair", "blue hair", "teal hair", "mint hair",
    "split-dye hair", "two-tone black and red hair", "ombre hair"
  ]},
  { key: "hairTexture", label: "Hair Texture", group: "Face & Hair", options: [
    "straight hair", "wavy hair", "curly hair", "coily hair", "kinky hair",
    "silky hair", "coarse hair", "wet hair", "frizzy hair", "thick hair"
  ]},
  { key: "hairLength", label: "Hair Length", group: "Face & Hair", options: [
    "shaved head", "buzz cut", "pixie cut", "short hair", "chin-length bob",
    "shoulder-length hair", "mid-back hair", "waist-length hair", "floor-length hair",
    "asymmetric cut"
  ]},
  { key: "hairStyle", label: "Hairstyle", group: "Face & Hair", options: [
    "hair worn loose", "high ponytail", "low ponytail", "pigtails", "twin braids",
    "single french braid", "messy bun", "sleek bun", "top knot", "half-up style",
    "dreadlocks", "afro", "wolf cut", "hime cut", "curtain bangs", "side-swept bangs",
    "blunt bangs", "bedhead", "hair tucked behind one ear", "space buns"
  ]},

  // ---------- Body ----------
  { key: "body", label: "Build", group: "Body", core: true, options: [
    "slim build", "lean build", "toned build", "athletic build", "muscular build",
    "curvy build", "voluptuous build", "hourglass figure", "pear-shaped figure",
    "thick build", "chubby build", "bbw build", "petite frame", "tall frame",
    "statuesque frame", "soft build", "bodybuilder physique"
  ]},
  { key: "skinTone", label: "Skin Tone", group: "Body", options: [
    "porcelain skin", "fair skin", "light skin", "olive skin", "golden tan",
    "sun-tanned skin", "bronze skin", "deep brown skin", "dark ebony skin",
    "freckled skin", "sunburnt skin"
  ]},
  { key: "breastSize", label: "Breasts", group: "Body", explicit: true, options: [
    "flat chest", "AA cup", "A cup", "B cup", "C cup", "D cup", "DD cup", "E cup",
    "F cup", "G cup", "H cup", "huge breasts", "natural sag", "implant look",
    "wide-set breasts"
  ]},
  { key: "areola", label: "Areola / Nipples", group: "Body", explicit: true, options: [
    "small areola", "large areola", "puffy areola", "dark areola", "pale areola",
    "inverted nipples", "pierced nipples", "hard nipples", "prominent nipples",
    "soft nipples"
  ]},
  { key: "buttSize", label: "Butt", group: "Body", explicit: true, options: [
    "small butt", "slim butt", "athletic butt", "firm butt", "round butt",
    "bubble butt", "big butt", "huge butt", "wide hips", "heart-shaped butt"
  ]},
  { key: "thighs", label: "Hips / Thighs", group: "Body", options: [
    "narrow hips", "wide hips", "thick thighs", "thigh gap", "dimpled thighs",
    "soft thighs", "muscular thighs", "strong thighs", "jiggly thighs", "toned thighs"
  ]},
  { key: "belly", label: "Stomach", group: "Body", options: [
    "flat stomach", "soft belly", "toned abs", "six-pack abs", "mom belly",
    "round belly", "defined obliques", "slight paunch", "firm stomach", "soft tummy"
  ]},
  { key: "muscleDef", label: "Definition", group: "Body", options: [
    "soft definition", "lightly defined", "clearly defined", "vascular arms",
    "cut physique", "ripped physique", "smooth physique", "wiry build",
    "broad shoulders", "narrow waist"
  ]},
  { key: "pubicHair", label: "Pubic Hair", group: "Body", explicit: true, options: [
    "shaved smooth", "landing strip", "trimmed", "natural bush", "full bush",
    "heart-shaped patch", "stubble", "waxed smooth", "neatly trimmed", "thick bush"
  ]},
  { key: "bodyHair", label: "Body Hair", group: "Body", options: [
    "hairless body", "light body hair", "happy trail", "hairy chest", "hairy legs",
    "hairy arms", "stubble on legs", "sparse body hair", "thick body hair", "waxed body"
  ]},
  { key: "tattoos", label: "Tattoos", group: "Body", options: [
    "no tattoos", "small wrist tattoo", "sleeve tattoo", "back tattoo", "thigh tattoo",
    "underboob tattoo", "tramp stamp", "collarbone tattoo", "hand tattoos",
    "sternum tattoo"
  ]},
  { key: "piercings", label: "Piercings", group: "Body", options: [
    "no piercings", "ear piercings", "multiple ear piercings", "septum ring",
    "nose stud", "eyebrow piercing", "lip ring", "tongue piercing", "navel piercing",
    "nipple piercings", "clit hood piercing", "industrial bar"
  ]},
  { key: "features", label: "Distinguishing Marks", group: "Body", options: [
    "none", "beauty mark", "mole above the lip", "dimples", "facial scar",
    "stretch marks", "birthmark", "vitiligo patches", "crow's feet", "smile lines",
    "gap teeth"
  ]},

  // ---------- Wardrobe & Undress (18+) ----------
  { key: "wearing", label: "Wearing", group: ADULT_STYLE_GROUP, explicit: true, core: true, options: [
    "completely naked", "topless", "bottomless", "topless in panties", "bra and panties",
    "mismatched underwear", "cotton underwear", "lace lingerie", "sheer lingerie",
    "black lingerie", "white lingerie", "red lingerie", "babydoll nightie",
    "corset and stockings", "garter belt and stockings", "thigh-high stockings",
    "fishnet stockings", "sheer pantyhose", "bodystocking", "bath towel",
    "wrapped in a bedsheet", "oversized t-shirt and nothing else", "boy shorts",
    "sports bra and leggings", "one-piece swimsuit", "bikini", "micro bikini",
    "latex catsuit", "latex lingerie", "leather harness", "strappy harness",
    "dominatrix corset", "bunny outfit", "maid outfit", "french maid outfit",
    "nurse outfit", "school uniform", "office blouse and pencil skirt",
    "business suit", "police uniform", "military fatigues", "pilot uniform",
    "chef whites", "lab coat", "nun habit", "cowgirl outfit", "royal gown",
    "evening gown", "slip dress", "sundress", "crop top and shorts"
  ]},
  { key: "undressState", label: "Undress State", group: ADULT_STYLE_GROUP, explicit: true, options: [
    "fully dressed", "partially undressed", "clothes falling off", "one shoulder bare",
    "straps slipped down", "bra pulled down", "panties around one ankle",
    "topless with clothes bunched at the waist", "nude with jewellery on",
    "nude except socks", "nude except heels", "shirt open and nothing underneath"
  ]},
  { key: "lingerieStyle", label: "Lingerie Style", group: ADULT_STYLE_GROUP, explicit: true, options: [
    "matching lace set", "sheer mesh set", "strappy set", "satin slip",
    "push-up bra", "balconette bra", "bralette", "thong", "cheeky briefs",
    "high-waisted briefs", "g-string", "crotchless panties", "open-cup bra",
    "corset and thong"
  ]},
  { key: "footwear", label: "Footwear", group: ADULT_STYLE_GROUP, options: [
    "barefoot", "ankle socks", "thigh-high socks", "knee-high boots", "ankle boots",
    "stiletto heels", "platform heels", "strappy heels", "mary janes", "sneakers",
    "ballet flats", "combat boots", "sandals", "barefoot with anklet", "mules"
  ]},
  { key: "accessories", label: "Accessories", group: ADULT_STYLE_GROUP, options: [
    "none", "choker", "collar and leash", "pendant necklace", "pearl necklace",
    "hoop earrings", "long earrings", "stacked rings", "bracelet", "anklet",
    "hair ribbon", "flower in hair", "wide-brim hat", "beanie", "sunglasses",
    "silk gloves", "opera gloves", "fishnet gloves", "garter", "body chain",
    "waist chain", "belly chain", "veil", "crown", "tiara", "masquerade mask",
    "ankle cuffs"
  ]},

  // ---------- Pose & Act (18+) ----------
  { key: "action", label: "Pose", group: ACT_GROUP, core: true, options: [
    "standing", "standing with weight on one hip", "leaning against a wall",
    "leaning forward", "sitting on the edge of the bed", "sitting cross-legged",
    "sitting with knees up", "kneeling", "kneeling upright", "kneeling and looking up",
    "crouching", "squatting", "lying on her back", "lying on her stomach",
    "lying on her side", "lying with legs raised", "on all fours", "arched back",
    "stretching", "bending over", "bending at the waist", "legs spread",
    "legs crossed", "legs behind head", "one leg raised", "both legs up",
    "against the wall with one leg up", "upside down", "doing a split",
    "twerking", "dancing", "grinding", "straddling", "sitting on a lap",
    "sitting on a face", "spooning", "cuddling", "sleeping", "waking up",
    "getting out of the shower", "getting dressed", "undressing", "striptease",
    "lap dance", "pole dance", "mirror selfie", "taking a selfie",
    "posing for a camera", "looking over the shoulder", "walking away"
  ]},
  { key: "adultAction", label: "Sex Act", group: ACT_GROUP, explicit: true, options: [
    "solo masturbation", "fingering herself", "using a vibrator", "using a dildo",
    "riding a dildo", "squirting", "guided masturbation", "handjob", "footjob",
    "titjob", "blowjob", "deep throat", "deepthroat with eye contact",
    "licking the tip", "kissing the tip", "ball licking", "rimming",
    "cunnilingus", "eating her out", "69 position", "facesitting",
    "missionary", "mating press", "doggystyle", "standing doggystyle",
    "cowgirl", "reverse cowgirl", "squatting on top", "spooning sex",
    "anal sex", "prone bone", "against the wall", "carrying during sex",
    "vaginal creampie", "anal creampie", "cum on stomach", "cum on breasts",
    "cum on face", "facial", "cum in mouth", "cum swallowing", "cum on back",
    "bukkake", "gangbang", "threesome", "foursquare", "orgy", "double penetration",
    "spitroast", "lesbian scissoring"
  ]},
  { key: "reveal", label: "Reveal / Focus", group: ACT_GROUP, explicit: true, options: [
    "breast reveal", "nipple slip", "underboob", "sideboob", "cleavage focus",
    "ass focus", "ass spread", "spreading her pussy", "pussy focus",
    "spreading her ass cheeks", "grabbing her own ass", "grabbing her own breasts",
    "squeezing her breasts", "lifting her breasts", "pulling her panties aside",
    "pulling her bra down", "lifting her skirt", "flash", "upskirt",
    "camel toe", "wet t-shirt", "see-through clothing", "wardrobe malfunction"
  ]},
  { key: "props", label: "Props & Toys", group: ACT_GROUP, explicit: true, options: [
    "no props", "dildo", "glass dildo", "vibrator", "wand vibrator", "rabbit vibrator",
    "bullet vibrator", "butt plug", "jeweled butt plug", "anal beads", "ben wa balls",
    "strap-on", "handcuffs", "silk rope", "shibari ropes", "blindfold", "feather",
    "ice cube", "riding crop", "whip", "paddle", "clothespins", "candle wax",
    "massage oil", "pillow", "tangled bedsheets", "mirror", "chair", "bed frame",
    "headboard", "kitchen counter", "washing machine", "car bonnet", "shower wall",
    "towel", "wine glass", "cigarette", "phone", "camera", "book", "guitar",
    "flowers", "fruit", "ice cream", "whipped cream", "honey", "chocolate sauce"
  ]},
  { key: "expression", label: "Expression", group: ACT_GROUP, core: true, options: [
    "neutral expression", "soft smile", "wide smile", "laughing", "grinning",
    "smirking", "biting her lip", "lip bite", "shy glance", "looking away",
    "looking down", "looking up through her lashes", "eye contact", "direct stare",
    "serious expression", "smouldering look", "flirty look", "seductive look",
    "bedroom eyes", "half-closed eyes", "eyes closed", "blissful expression",
    "moaning", "mouth open", "panting", "exhausted", "dazed",
    "fucked-silly expression", "ahegao", "orgasm face", "teary eyes", "crying",
    "overstimulated", "surprised", "shocked", "pouting", "sad", "angry", "defiant",
    "submissive look", "embarrassed", "blushing", "flustered", "sleepy", "winking",
    "tongue out"
  ]},
  { key: "mood", label: "Mood", group: ACT_GROUP, options: [
    "romantic", "passionate", "playful", "teasing", "sensual", "intimate",
    "tender", "hungry", "desperate", "urgent", "lazy", "dreamy", "mysterious",
    "dramatic", "confident", "empowered", "vulnerable", "melancholic",
    "mischievous", "serene", "calm", "cozy", "wild", "feral"
  ]},

  // ---------- Scene ----------
  { key: "scene", label: "Location", group: "Scene", core: true, options: [
    "bedroom", "unmade bed", "hotel room", "penthouse suite", "living room",
    "on a sofa", "kitchen counter", "bathroom", "steamy shower", "bathtub",
    "jacuzzi", "sauna", "hot spring", "swimming pool", "poolside lounger",
    "beach", "beach bungalow", "desert dunes", "forest clearing", "waterfall",
    "mountain viewpoint", "lake dock", "treehouse", "cabin", "chalet",
    "fireplace", "wine cellar", "art loft", "photo studio", "office desk",
    "conference room", "library", "bookshop", "classroom", "gym", "dojo",
    "locker room", "restaurant booth", "bar counter", "casino", "nightclub",
    "disco", "rooftop terrace", "balcony", "city street", "alleyway",
    "public transport", "inside a car", "airplane cabin", "train compartment"
  ]},
  { key: "background", label: "Background", group: "Scene", options: [
    "blurred bokeh", "city bokeh at night", "neon signs", "string lights",
    "fairy lights", "candles", "rain-streaked window", "frosted glass",
    "sheer curtains", "sunset sky", "starry sky", "ocean horizon",
    "cherry blossoms", "autumn leaves", "palm fronds", "ivy wall",
    "concrete wall", "brick wall", "wood panelling", "marble", "mirrors",
    "bookshelves", "gradient studio backdrop", "seamless paper backdrop",
    "dark void", "smoke haze", "steam", "waterfall mist", "firelight glow"
  ]},
  { key: "timeOfDay", label: "Time of Day", group: "Scene", options: [
    "dawn", "early morning", "morning", "midday", "afternoon", "golden hour",
    "sunset", "dusk", "blue hour", "night", "late night", "3am"
  ]},

  // ---------- Light & Mood ----------
  { key: "lighting", label: "Lighting", group: LIGHT_GROUP, options: [
    "soft window light", "diffused overcast light", "golden hour sunlight",
    "sunset backlight", "harsh midday sun", "dappled shade", "candlelight",
    "firelight", "warm low-key lighting", "single bedside lamp", "neon glow",
    "neon rim light", "coloured gel lighting", "blue hour ambient",
    "cool moonlight", "high-key softbox", "ring light", "beauty dish",
    "dramatic chiaroscuro", "hard flash", "on-camera flash", "bounced flash",
    "backlit silhouette", "rim light", "practical lights in frame",
    "light through blinds", "projected patterns", "underwater caustics"
  ]},
  { key: "colourGrade", label: "Colour Grade", group: LIGHT_GROUP, options: [
    "natural colour", "warm tones", "cool tones", "teal and orange",
    "muted desaturated", "high contrast", "pastel wash", "sepia",
    "black and white", "monochrome with one accent colour", "film grain",
    "vintage fade", "vibrant saturated", "moody shadows"
  ]},

  // ---------- Camera & Framing ----------
  { key: "cameraAngle", label: "Camera Angle", group: CAMERA_GROUP, explicit: true, options: [
    "eye level", "slightly above eye level", "high angle", "top-down",
    "low angle", "worm's eye view", "POV", "first-person POV",
    "over-the-shoulder", "from behind", "side profile", "three-quarter view",
    "dutch angle", "tilted frame", "mirror reflection", "through a doorway",
    "through a window", "shot from between the legs", "shot from above the bed"
  ]},
  {
    key: "framing", label: "Fram",
    group: "",
    options: []
  }
];
