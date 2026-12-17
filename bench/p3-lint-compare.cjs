const fs = require('node:fs');
const { execFileSync } = require('node:child_process');
const { ESLint } = require('eslint');
(async () => {
 const LegacyESLint = await require('eslint').loadESLint({useFlatConfig:false});
 const eslint = new LegacyESLint({cache:false,extensions:['.ts','.tsx']});
 const files = execFileSync('git', ['ls-files', 'app', 'lib'], { encoding: 'utf8' }).trim().split('\n').filter(f => /\.(ts|tsx)$/.test(f));
 const current = await eslint.lintFiles(['app', 'lib']);
 const baseline = [];
 for (const file of files) {
  const source = execFileSync('git', ['show', 'HEAD:' + file], { encoding: 'utf8', maxBuffer: 10000000 });
  const results = await eslint.lintText(source, { filePath: file });
  for (const result of results) for (const m of result.messages) baseline.push({ file, line: m.line, rule: m.ruleId, message: m.message });
 }
 const now = current.flatMap(r => r.messages.map(m => ({ file: r.filePath.replace(/\\/g, '/').split('/HOTPROMPTER/')[1], line: m.line, rule: m.ruleId, message: m.message })));
 const introduced = now.filter(m => !baseline.some(b => b.file === m.file && b.rule === m.rule && b.message === m.message));
 fs.writeFileSync('bench/p3-lint-comparison.json', JSON.stringify({ baseline, current: now, introduced }, null, 2));
 console.log(JSON.stringify({ baseline: baseline.length, current: now.length, introduced }, null, 2));
})().catch(e => { console.error(e); process.exitCode = 1; });
