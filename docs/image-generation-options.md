# Image-generation parameter matrix

Source inventory: branch `main`, commit `8e392be`.

There are **32 catalogue fields** and **470 named selections**, plus a blank/not-selected value for every field.

This is a software catalogue, not a generated image prompt. Adult-only entries are listed as existing UI metadata. Their availability does not bypass application validation.

## Generation controls

| Parameter | Available selections / behaviour |
| --- | --- |
| UI image size | 512 x 512 only |
| API dimensions | Width and height independently clamped to 256–512 and rounded to the nearest multiple of 16 |
| Steps | Integers 8–50; default 12 |
| Requested CFG | 1–6 in increments of 0.1; default 1 |
| Resolved CFG | Empty negative: 1. Nonempty negative with requested CFG below 2.5: 3. Otherwise: requested CFG |
| Seed | Blank for random, or integer 0–4,294,967,295; randomize/reuse available |
| Negative groups | Quality floor; Anatomy; Text / watermark; Artifacts |
| Negative prompt | Editable; lock, rebuild, copy. Editor accepts 1,200 characters; normalized submission permits 40 terms and 900 characters. Builder budget is an estimate of 70 tokens |
| Positive prompt | Generated from controls or edited manually; optional enhancement |
| Text providers | Ollama or LM Studio; model choices come from provider discovery |
| Sampler / scheduler / denoise / batch | Fixed: euler / simple / 1 / 1. Not UI dropdowns |

## Generation profiles

| Profile | Steps | Requested CFG | Enabled negative groups |
| --- | --- | --- | --- |
| Draft | 12 | 1 | None |
| Balanced | 20 | 2.5 | qualityFloor |
| Final | 30 | 3.5 | qualityFloor, anatomy, text, artifacts |

Changing steps/CFG selects Custom. Negative edits and group changes also customize conditioning. These are settings for new jobs; existing submissions retain their frozen settings.

## All catalogue options

### Render Style

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Art / Render Style / `renderStyle` | 17 | photorealistic photograph; hyperrealistic photo; cinematic photograph; editorial fashion photograph; 35mm film photograph; polaroid snapshot; anime illustration (seinen style); retro 90s anime style; manga style; digital painting; fantasy oil painting; watercolor illustration; 3D render (Unreal Engine); stylized 3D animated look; cyberpunk concept art; gothic dark art; pixel art |
| Persona / `persona` | 4 | woman; man; androgynous person; nonbinary person |
| Race / Species (optional) / `fantasyRace` | 12 | human; elf; dark elf; orc; tiefling; vampire; angel; demon; android; cat-person; mermaid; fairy |
| Age (adults only) / `age` | 10 | 21; 25; 30; 35; 40; 45; 50; 55; 60; 65 |

### Character

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Heritage / Country / `heritage` | 41 | Japanese; Korean; Chinese; Thai; Vietnamese; Filipino; Indian; Pakistani; Iranian; Turkish; Egyptian; Moroccan; Nigerian; Ethiopian; Kenyan; African-American; Afro-Caribbean; Brazilian; Mexican; Colombian; Argentinian; Cuban; Italian; Spanish; French; German; British; Irish; Swedish; Norwegian; Danish; Polish; Ukrainian; Russian; Greek; Australian; Māori; Samoan; Inuit; Kazakh; Mongolian |
| Build / Body Type / `body` | 10 | slim; lean and toned; athletic; muscular; curvy; voluptuous; petite; tall and statuesque; plus-size; average build |
| Eye Color / `eyeColor` | 9 | dark brown; amber; hazel; green; blue; grey; heterochromia (one blue, one gold); crimson red; metallic gold |
| Distinguishing Features / `features` | 9 | none; freckles; beauty mark; arm tattoos; full sleeve tattoos; delicate piercings; stylish glasses; subtle scar; dimples |

### Hair

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Hair Color / `hairColor` | 20 | jet black; dark brown; chestnut brown; auburn; copper red; bright red; strawberry blonde; golden blonde; ash blonde; platinum blonde; silver; grey; white; pastel pink; lavender; violet; blue; teal; mint green; two-tone black and red |
| Hair Texture / `hairTexture` | 6 | straight; wavy; curly; coily; kinky; slicked-back |
| Hair Length / `hairLength` | 7 | buzz cut; pixie cut; short; chin-length bob; shoulder-length; mid-back length; waist-length |
| Hairstyle / `hairStyle` | 16 | worn loose; high ponytail; low ponytail; messy bun; sleek bun; single french braid; twin braids; dreadlocks; afro; undercut; wolf cut; layered cut; hime cut with blunt bangs; curtain bangs; side-swept bangs; top knot |

### Look

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Outfit / `outfit` | 36 | pajamas; swimsuit; gothic fashion; e-girl fashion; maid outfit; nurse outfit; college casual; librarian style; business attire; police uniform; military uniform; pilot uniform; chef whites; scientist outfit; futuristic scientist; cyberpunk fashion; fantasy outfit; royal attire; nun habit; cowgirl outfit; elegant fashion; glamorous fashion; party outfit; dancer outfit; fitness wear; tennis outfit; streetwear; skater style; hipster style; punk style; rocker style; biker style; bohemian style; vintage fashion; artist outfit; traveler outfit |
| Mood / `mood` | 11 | confident; romantic; playful; mysterious; dramatic; sensual; serene; melancholic; empowering; mischievous; calm |

### Scene & Action

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Scene / Location / `scene` | 46 | bedroom; living room; shower; disco; mountain viewpoint; park; public transport; fantasy dungeon; beach; desert; swimming pool; city; graveyard; restaurant; dojo; church; cave; casino; pool-table room; garage; shopping mall; castle courtyard; waterfall; forest; inside a car; airplane cabin; cinema; office; restroom; jacuzzi; sauna; bathroom; tent; yacht; penthouse suite; hot spring; rooftop terrace; beach bungalow; kitchen; art loft; wine cellar; chalet; library; outdoor lounge; treehouse; castle hall |
| Action / Pose / `action` | 19 | kneeling; sitting; stretching; lying down; squatting; twerking; dancing; ready to kiss; kissing; lying on stomach; on all fours; arched back; against the wall; both legs raised; one leg raised; sleeping; mirror selfie; standing from behind; looking over the shoulder |
| Background / `background` | 13 | blurred city bokeh; sunset sky; glowing neon signs; rain-streaked window; cherry blossoms; ocean horizon; floor-to-ceiling bookshelf; minimalist concrete wall; gradient studio backdrop; warm string lights; drifting autumn leaves; starry night sky; waterfall mist |
| Expression / `expression` | 10 | neutral; happy; laughing; shy; serious; sad; angry; flirty; exhausted; shocked |

### Technical

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Lighting / `lighting` | 11 | golden hour sunlight; soft window light; warm low-key lighting; neon rim lighting; high-key softbox lighting; overcast diffused light; cool moonlight; flickering candlelight; dramatic chiaroscuro; sunset backlight; blue hour ambient light |
| Camera / Framing / `camera` | 10 | 35mm lens; 50mm lens; 85mm portrait lens; 100mm macro lens; wide-angle lens; shallow depth of field; deep focus; cinematic framing; editorial framing; symmetrical composition |

### Adult Styling & Camera (18+)

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Wearing / `wearing` | 27 | naked; underwear; lingerie; stockings; pantyhose; towel; swimsuit; latex outfit; dominatrix outfit; gothic outfit; e-girl outfit; bunny outfit; maid outfit; nurse roleplay outfit; business attire; police roleplay outfit; military outfit; pilot outfit; fantasy outfit; royal attire; nun roleplay outfit; cowgirl outfit; elegant outfit; glamorous outfit; party outfit; dancer outfit; fitness outfit |
| Camera Angle / `cameraAngle` | 13 | eye level; low angle; high angle; POV; over-the-shoulder; close-up; medium shot; full body; side profile; selfie; top-down; focus blur; cinematic framing |
| Breast Size / `breastSize` | 5 | small breasts; medium breasts; large breasts; extra-large breasts; very large breasts |
| Butt Size / `buttSize` | 6 | small butt; slim butt; athletic butt; firm butt; large butt; very large butt |

### Adult Theme & Personality (18+)

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Adult Act / Pose / `adultAction` | 32 | breast reveal; breast grab; squeezing breasts; spreading buttocks; spreading vulva; fingering; squirting; riding a dildo; striptease; lap dance; footjob; handjob; oral sex while kneeling; deep throat; titjob; facial; creampie; ejaculate on body; bukkake; gangbang; missionary position; mating press; doggystyle; cowgirl position; reverse cowgirl; squatting on top; spooning; anal sex; 69 position; facesitting; rimming; fingered by partner |
| Additional Theme / `additionalTheme` | 15 | consensual BDSM; brat taming roleplay; breeding fantasy; cuckolding fantasy; femdom; foot fetish; furry fantasy; trans / futanari fantasy; guided masturbation; lesbian scene; lingerie fantasy; RPG fantasy; goth fantasy; mafia fantasy; travel romance |
| Relationship / Scenario / `relationshipDynamic` | 13 | best friends; coworkers; girlfriends; gym partners; long-distance partners; neighbors; roommates; first date; holiday getaway; outdoor adventure; workplace crush; coffee-shop date; cozy night in |
| Personality / `personality` | 18 | surprise me; seductive; playful; dominant; submissive; passionate; loyal; mysterious; kinky; rebellious; adventurous; sweet; shy; empathetic; creative; quirky; witty; nerdy |

### Adult Explicit (18+)

| Field / JSON key | Count | Available selections |
| --- | --- | --- |
| Nudity Level / `nudityLevel` | 6 | fully clothed; lingerie / boudoir attire; implied nudity, strategically covered; partial nudity; full nudity, artistic; full nudity, natural |
| Intimacy Context / `intimacy` | 6 | solo portrait; romantic couple embracing; intimate couple, consensual adults; passionate kiss; sensual dance for a partner; lovers in afterglow, relaxed |
| Adult Theme / `adultTheme` | 6 | boudoir photography session; erotic fine art study; romantic evening together; sensual morning light; candlelit bedroom scene; luxurious bath scene |
| Framing / Composition / `composition` | 6 | tasteful crop; full-body composition; close-up on expression; over-the-shoulder silhouette; mirror reflection; sheet-draped recline |

## Selection behaviour and preset compatibility

- Each rotary field selects one listed value or blank. Fields can be pinned to preserve them during randomization and merges.
- Adult-only catalogue groups require the 18+ UI toggle; server-side explicit-control handling also depends on ALLOW_EXPLICIT. Prompt validation still applies.
- The current Preset Library accepts only the 20 non-adult fields. Adult-only fields, free-text prompts, negative text, seed, steps, CFG, sampler, image size, provider, and model choices are not part of its import schema.
- A complete preset covers the 20 supported catalogue fields, not every engine setting.
- Hair appears in the composed prompt only when hair color, texture, and length are all selected. Human species and None features are omitted by normal randomization.
- Structured prompts must describe an adult with an explicit two-digit age to pass validation.

## Preset scopes

| Kind | Supported JSON keys |
| --- | --- |
| complete | `renderStyle`, `persona`, `fantasyRace`, `age`, `heritage`, `body`, `eyeColor`, `features`, `hairColor`, `hairTexture`, `hairLength`, `hairStyle`, `outfit`, `mood`, `scene`, `action`, `background`, `expression`, `lighting`, `camera` |
| scene | `scene`, `action`, `background`, `expression`, `lighting` |
| subject | `persona`, `fantasyRace`, `age`, `heritage`, `body`, `eyeColor`, `features`, `hairColor`, `hairTexture`, `hairLength`, `hairStyle`, `outfit`, `mood` |
| camera | `renderStyle`, `camera` |

See [Preset import instructions](preset-library-import-guide.md) and the [machine-readable catalogue](image-generation-options.json).

Git: `main` · `8e392be`
