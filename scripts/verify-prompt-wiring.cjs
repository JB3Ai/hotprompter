const fs = require('node:fs');
const assert = require('node:assert/strict');
const ts = require('typescript');
require.extensions['.ts'] = (module, filename) => module._compile(ts.transpileModule(fs.readFileSync(filename, 'utf8'), {
  compilerOptions: { module: ts.ModuleKind.CommonJS, target: ts.ScriptTarget.ES2020, esModuleInterop: true }
}).outputText, filename);
const options = require('../lib/options.ts');
assert.equal(options.FIELD_DEFS.find(field => field.key === 'fluids').label, 'Fluids / Mess');
const originalRandom = Math.random;
let randomSeed = 42, sawHuman = false, sawNonHuman = false;
try {
  Math.random = () => ((randomSeed = (Math.imul(randomSeed, 1664525) + 1013904223) >>> 0) / 0x100000000);
  for (let i = 0; i < 256; i++) {
    const randomized = options.randomizeDraft();
    if (randomized.fantasyRace === 'human') { sawHuman = true; assert(randomized.heritage); }
    else { sawNonHuman = true; assert(!randomized.heritage); }
  }
  assert(sawHuman && sawNonHuman);
} finally { Math.random = originalRandom; }
const { RULES, FRAMING_TIER, TIER_BUDGET, FULL_BODY_HIDDEN } = require('../lib/prompt-rules.ts');
const { buildPrompt, resolveDraft } = require('../lib/prompt.ts');
const presets = require('../lib/preset-library.ts');
const value = key => options.FIELD_DEFS.find(field => field.key === key).options[0];
assert.equal(options.FIELD_DEFS.find(field => field.key === 'fantasyRace').options.length, 26);
assert.equal(options.FIELD_DEFS[1].key, 'fantasyRace');
assert.equal(options.FIELD_DEFS[1].core, true);
const elf = buildPrompt({ persona: 'woman', age: '35', fantasyRace: 'elf' });
assert.equal(elf, 'an adult 35-year-old elf woman.');
assert.equal(buildPrompt({ persona: 'woman', age: '35', fantasyRace: 'human' }), 'an adult 35-year-old woman.');
const bodyDetail = options.FIELD_DEFS.find(field => field.key === 'bodyDetail').options.find(option => option !== 'none' && !option.startsWith('no '));
assert(bodyDetail);
assert(buildPrompt({ persona: 'woman', age: '35', cameraAngle: 'close-up', bodyDetail }).includes(bodyDetail));
assert(!buildPrompt({ persona: 'woman', age: '35', cameraAngle: 'full body', bodyDetail }).includes(bodyDetail));
assert.equal(RULES.length, 3);
assert.deepEqual(RULES[0].when.values, ['fully clothed', 'lingerie / boudoir attire']);
for (const rule of RULES) for (const selected of rule.when.values) {
  assert(options.FIELD_DEFS.find(field => field.key === rule.when.key).options.includes(selected));
  const result = resolveDraft({ [rule.when.key]: selected, ...Object.fromEntries(rule.suppress.map(key => [key, value(key)])) });
  for (const key of rule.suppress) assert.equal(result[key], undefined);
}
assert.deepEqual([...FULL_BODY_HIDDEN], ['genitalDetail', 'bodyDetail']);
assert.deepEqual(TIER_BUDGET, { wide: 6, full: 8, medium: 12, cowboy: 12, closeup: 18, macro: 20 });
assert.equal(Object.keys(FRAMING_TIER).length, 7);
for (const framing of Object.keys(FRAMING_TIER)) assert(options.FIELD_DEFS.find(f => f.key === 'cameraAngle').options.includes(framing));
for (const key of ['cameraAngle', 'finish']) assert(!options.EXPLICIT_KEYS.has(key));
const legacy = { wearing: 'fully clothed', nudityLevel: 'completely naked', mood: value('expression'),
  adultTheme: value('theme'), features: value('bodyDetail'), renderStyle: value('look'), composition: 'full body' };
const migrated = options.migrateDraft(legacy);
assert.deepEqual(migrated, { attire: 'fully clothed', expression: value('expression'), theme: value('theme'),
  bodyDetail: value('bodyDetail'), look: value('look'), cameraAngle: 'full body' });
assert.deepEqual(options.migrateDraft(migrated), migrated);
assert.deepEqual(options.migrateDraft({ wearing: 'unknown', outfit: value('attire') }), {});
assert.deepEqual(options.sanitizeDraft(legacy, true), migrated);
assert.equal(options.sanitizeDraft(legacy, false).attire, undefined);
assert.deepEqual(options.sanitizeDraft(null, true), {});
assert.deepEqual(options.sanitizeDraft(['invalid'], true), {});
const draft = { persona: 'woman', age: '35', heritage: value('heritage'), ...migrated, finish: value('finish') };
assert.equal(buildPrompt({ ...legacy, persona: 'woman', age: '35', finish: value('finish') }, { allowExplicit: true }),
  buildPrompt({ ...migrated, persona: 'woman', age: '35', finish: value('finish') }, { allowExplicit: true }));
const prompt = buildPrompt(draft);
assert.equal(prompt.split(draft.heritage).length - 1, 1);
assert(prompt.includes('full body'));
assert(prompt.endsWith(`${draft.finish}.`));
assert(!prompt.includes('fully clothed'));
const crowded = { persona: 'woman', age: '35', heritage: 'British', body: 'athletic', breastSize: 'small breasts',
  buttSize: 'small butt', bodyDetail: 'collarbone definition', hairColor: 'chestnut brown', hairLength: 'shoulder-length',
  hairStyle: 'messy bun', eyeColor: 'green', attire: 'fully clothed', fluids: 'sweaty skin', expression: 'confident',
  look: 'photorealistic photograph', cameraAngle: 'full body', theme: 'solo portrait', scene: 'park', finish: 'high detail' };
const full = buildPrompt(crowded, { allowExplicit: true });
assert(full.includes('park, full body.'));
assert(full.includes('athletic build'));
const nounedBody = buildPrompt({ persona: 'woman', age: '35', body: 'average build' });
assert(nounedBody.includes('average build'));assert(!nounedBody.includes('build build'));
assert(full.includes('chestnut brown hair'));
assert(!full.includes('. park.'));
assert(!full.includes(crowded.bodyDetail));
for (const sentence of full.split('. ').slice(0, -1)) assert(sentence.split(', ').length >= 2);
const close = buildPrompt({ ...crowded, cameraAngle: 'close-up', attire: 'business attire' }, { allowExplicit: true });
for (const words of ['green eyes', 'chestnut brown hair', 'shoulder-length hair', crowded.bodyDetail]) assert(close.includes(words));
const sfw = buildPrompt({ ...crowded, cameraAngle: 'medium shot' });
assert(sfw.includes('medium shot'));assert(sfw.endsWith('high detail.'));
assert(sfw.includes('park, medium shot.'));
for (const key of options.EXPLICIT_KEYS) if (crowded[key]) assert(!sfw.includes(crowded[key]));
const detail = value('genitalDetail');
for (const framing of ['full body', 'extreme wide shot']) {
  assert(!buildPrompt({ persona: 'woman', age: '35', cameraAngle: framing, genitalDetail: detail }, { allowExplicit: true }).includes(detail));
}
assert(buildPrompt({ cameraAngle: 'close-up', genitalDetail: detail }, { allowExplicit: true }).includes(detail));
const base = { id: 'migration-test', name: 'Legacy camera', kind: 'camera', schema: 2, version: 1,
  owns: ['renderStyle', 'composition'], rotaries: { renderStyle: presets.optionId('renderStyle', value('look')), composition: presets.optionId('composition', 'full body') },
  chips: [presets.optionId('composition', 'full body')], notes: '', source: 'authored', createdAt: '2026-12-11T00:00:00Z', quarantined: false };
const upgraded = presets.migrateLibraryPreset(base);
assert.deepEqual(upgraded.owns, ['look', 'cameraAngle']);
assert.deepEqual(presets.presetValues(upgraded), { look: value('look'), cameraAngle: 'full body' });
assert.deepEqual(upgraded.chips, [presets.optionId('cameraAngle', 'full body')]);
assert.equal(upgraded.quarantined, false);
presets.validateLibraryPreset(upgraded);
assert.deepEqual(presets.migrateLibraryPreset(upgraded), upgraded);
assert(presets.migrateLibraryPreset({ ...base, kind: 'scene' }).quarantined);
assert(presets.migrateLibraryPreset({ ...base, rotaries: { renderStyle: 'renderStyle:%INVALID' } }).quarantined);
console.log('PASS: three rules, seven framing tiers, budgets, explicit gates, migration precedence/idempotence, sanitization, prompt migration/order boundaries, trailing finish, and encoded preset migration/quarantine.');
