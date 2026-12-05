import type { FieldDef } from "./types";

export const FIELD_DEFS: FieldDef[] = [
  // ---------- Render Style ----------
  { key: "renderStyle", label: "Art / Render Style", group: "Render Style", options: [
    "photorealistic photograph", "hyperrealistic photo", "cinematic photograph",
    "editorial fashion photograph", "35mm film photograph", "polaroid snapshot",
    "anime illustration (seinen style)", "retro 90s anime style", "manga style",
    "digital painting", "fantasy oil painting", "watercolor illustration",
    "3D render (Unreal Engine)", "stylized 3D animated look",
    "cyberpunk concept art", "gothic dark art", "pixel art",
    "close-up", "wide-angle", "low-angle"
  ]},
  // ---------- Character ----------
  { key: "character", label: "Character", group: "Character", options: [
    "woman", "man", "androgynous person", "nonbinary person",
    "dominatrix", "submissive", "couple"
  ]},
  // ---------- Hair ----------
  { key: "hair", label: "Hair", group: "Hair", options: [
    "long hair", "short hair", "ponytail",
    "jet black", "dark brown", "chestnut brown", "auburn", "copper red",
    "bright red", "strawberry blonde", "golden blonde", "ash blonde",
    "platinum blonde", "silver", "grey", "white", "pastel pink",
    "lavender", "violet", "blue", "teal", "mint green", "two-tone black and red"
  ]},
  // ---------- Sex Acts ----------
  { key: "sexActs", label: "Sex Acts", group: "Sex Acts", options: [
    "vaginal sex", "anal sex", "oral sex", "handjob", "footjob",
    "masturbation", "orgy", "threesome", " foursome"
  ]},
  // ---------- Fetishes ----------
  { key: "fetishes", label: "Fetishes", group: "Fetishes", options: [
    "foot fetish", "shoe fetish", "stocking fetish", "latex fetish",
    "leather fetish", "bondage", "discipline", "sadism", "masochism"
  ]},
  // ---------- Bondage ----------
  { key: "bondage", label: "Bondage", group: "Bondage", options: [
    "handcuffs", "ropes", "chains", "leather straps", "silken cords"
  ]},
  // ---------- Roleplay ----------
  { key: "roleplay", label: "Roleplay", group: "Roleplay", options: [
    "teacher and student", "boss and employee", "doctor and patient",
    "master and slave", "dominatrix and submissive"
  ]},
  // ---------- Group Scenes ----------
  { key: "groupScenes", label: "Group Scenes", group: "Group Scenes", options: [
    "threesome", "foursome", "orgy", "gangbang"
  ]},
  // ---------- Scenario ----------
  { key: "scenario", label: "Scenario", group: "Scenario", options: [
    "office", "bedroom", "outdoor", "fantasy world"
  ]},
  // ---------- Adult Theme ----------
  { key: "adultTheme", label: "Adult Theme", group: "Adult Theme", options: [
    "romantic", "erotic", "kinky", "fetish"
  ]},
  // ---------- Explicit ----------
  { key: "explicit", label: "Explicit", group: "Explicit", options: [
    "nude", "semi-nude", "implied nudity"
  ]},
];
