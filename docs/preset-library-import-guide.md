# Preset Library JSON import

Use [basic-scene.json](../examples/presets/basic-scene.json) for a ready-to-upload example. It selects **forest**, **waterfall mist**, and **golden hour sunlight**. Its checksum has been generated with the application's exporter and verified with the import validator.

This guide describes the fourth dashboard tab, **Preset Library**. Its format is separate from the older SQLite saved-prompt panel.

## Upload the example

1. Open HOTPROMPTER and select **Preset Library**.
2. Click **Import JSON** and choose `examples/presets/basic-scene.json` from this repository.
3. Switch to **Import quarantine** if the view does not change automatically.
4. Select the imported card, then click **Accept**.
5. Return to **Active**, click **Compose**, review the preview, and click **Apply composition**.
6. Choose the remaining subject controls, including an adult age and persona, before generating an image.

Importing and accepting a preset do not generate images. This scene example does not set a subject, render style, seed, or other engine settings. Reimporting the same ID is rejected; it does not update or overwrite an existing preset.

## Required envelope

The file must contain an object with exactly the following functional structure:

```json
{
  "body": {
    "schema": 2,
    "presets": [
      {
        "id": "hp-example-forest-scene-v1",
        "name": "Forest at golden hour",
        "kind": "scene",
        "schema": 2,
        "version": 1,
        "owns": ["scene", "background", "lighting"],
        "rotaries": {
          "scene": "scene:forest",
          "background": "background:waterfall%20mist",
          "lighting": "lighting:golden%20hour%20sunlight"
        },
        "chips": [],
        "notes": "Scene-only preset. Choose an adult subject, age, and render style separately.",
        "source": "authored",
        "createdAt": "2026-11-25T00:00:00.000Z",
        "quarantined": false
      }
    ]
  },
  "sha256": "4d56110820e465501923e9d1324690b1b4dcbaaee9d7e91dee74ae8c55546bf5"
}
```

The checksum above applies only to that exact `body`. Formatting and object-key order can change without invalidating it; modifying values, adding fields inside `body`, or reordering arrays requires recalculation.

## Preset fields

| Field | Requirement |
| --- | --- |
| `id` | Unique, 8–100 characters; letters, digits, hyphens, and underscores only |
| `name` | Nonblank, maximum 80 characters |
| `kind` | `complete`, `scene`, `subject`, or `camera` |
| `schema` | Number `2` |
| `version` | Integer 1–100000; use `1` for a new preset |
| `owns` | Unique list of supported control keys belonging to this kind |
| `rotaries` | Object mapping owned keys to valid encoded option IDs |
| `chips` | Array of supported option IDs; use `[]` for basic presets |
| `notes` | String, maximum 2000 characters; empty string is allowed |
| `source` | `authored`, `imported`, or `forked` |
| `createdAt` | Valid date string; use ISO 8601 |
| `quarantined` | Boolean; the importer always forces imported entries into quarantine |
| `parentId` | Optional parent ID with the same ID-character rules |
| `trashedAt` | Optional valid date string; omit for a new active preset |

The importer changes `source` to `imported` and `quarantined` to `true`, regardless of the values in the uploaded file. Accept the entry through the UI before composing it.

## Supported control scopes

| Kind | Allowed keys |
| --- | --- |
| `scene` | `scene`, `action`, `background`, `expression`, `lighting` |
| `camera` | `renderStyle`, `camera` |
| `subject` | `persona`, `fantasyRace`, `age`, `heritage`, `body`, `eyeColor`, `features`, `hairColor`, `hairTexture`, `hairLength`, `hairStyle`, `outfit`, `mood` |
| `complete` | All 20 keys listed above |

Despite its name, `complete` means the supported catalogue controls, not every generation parameter. The current import format excludes all adult-only fields and does not store arbitrary positive/negative text, steps, CFG, seed, dimensions, model selection, or provider settings.

Composition precedence is `complete` → `scene` → `subject` → `camera` → manual edits. Pinned controls retain their current values.

## Encode selections correctly

An option ID is the control key followed by a colon and JavaScript `encodeURIComponent` applied to the exact catalogue value:

```javascript
const id = `${key}:${encodeURIComponent(value)}`;
// lighting + golden hour sunlight => lighting:golden%20hour%20sunlight
```

Every `rotaries` key must also appear in `owns`. Its option ID must match an existing option for that same field. To leave a control unchanged, omit it from `rotaries`; an empty string is not a valid option ID.

See the [full matrix](image-generation-options.md) for readable values. The [catalogue JSON](image-generation-options.json) includes `optionIds` for all supported library fields. That catalogue is a reference file, not an uploadable preset envelope.

## Editing JSON and recalculating its checksum

The simplest supported workflow is to create or fork a preset in the app, then **Export** it. The exported file already contains a valid checksum.

If editing a JSON file manually, save this as a separate `sign-preset.cjs` file and run it on your edited envelope:

```javascript
const fs = require('node:fs');
const { createHash } = require('node:crypto');
const filename = process.argv[2];
if (!filename) throw new Error('Usage: node sign-preset.cjs <preset-file.json>');
const envelope = JSON.parse(fs.readFileSync(filename, 'utf8'));
if (envelope.body?.schema !== 2 || !Array.isArray(envelope.body.presets)) {
  throw new Error('Expected a schema-2 preset envelope.');
}
function canonicalJson(value) {
  if (Array.isArray(value)) return `[${value.map(canonicalJson).join(',')}]`;
  if (value && typeof value === 'object') {
    return `{${Object.keys(value).sort().map(key =>
      `${JSON.stringify(key)}:${canonicalJson(value[key])}`).join(',')}}`;
  }
  return JSON.stringify(value);
}
envelope.sha256 = createHash('sha256').update(canonicalJson(envelope.body)).digest('hex');
fs.writeFileSync(filename, JSON.stringify(envelope, null, 2) + '\n');
console.log('Checksum updated. The app will validate IDs, scopes, and selections on import.');
```

```powershell
node sign-preset.cjs .\my-presets.json
```

This updates the checksum only. It does not make unsupported fields or invalid selections acceptable.

## Import limits and common errors

- Keep the file below 2,000,000 bytes and use at most 500 presets per envelope.
- Duplicate IDs inside the file, IDs already in the library, and tombstoned IDs reject the whole import. To make a separate preset, choose a fresh ID and recalculate the checksum; increasing `version` alone does not allow replacing an existing ID.
- A checksum mismatch means the `body` changed without a matching checksum update.
- A scope error means a key is not supported by that `kind` or belongs to an adult-only group.
- Unknown options usually mean a misspelling, an unencoded value, or an option absent from this catalogue version.
- Import does not add new dropdown options. Available options are defined in `lib/options.ts`.
- These references were validated against the source and import functions; no preset was added to your live library while preparing them.

Git: `main` · `8e392be`
