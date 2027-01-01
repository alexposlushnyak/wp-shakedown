import assert from 'node:assert/strict';
import { execFileSync } from 'node:child_process';
import { readFileSync } from 'node:fs';
import path from 'node:path';
import { test } from 'node:test';
import { fileURLToPath } from 'node:url';
import { tmp, write } from './helpers.ts';

const script = fileURLToPath(new URL('../scripts/action-sarif.mjs', import.meta.url));

test('action-sarif prefixes the files and keeps the most severe results under the limit of GitHub', (t) => {
  const result = (level: string) => ({ level, locations: [{ physicalLocation: { artifactLocation: { uri: 'a.php' } } }] });
  const results = [...Array.from({ length: 25000 }, () => result('note')), result('warning'), result('error')];
  const file = write(path.join(tmp(t), 'report.sarif'), JSON.stringify({ runs: [{ results }] }));
  execFileSync(process.execPath, [script, file, 'themes/my theme']);
  const kept = JSON.parse(readFileSync(file, 'utf8')).runs[0].results;
  assert.equal(kept.length, 25000);
  assert.deepEqual(kept.slice(0, 3).map((r: { level: string }) => r.level), ['error', 'warning', 'note']);
  assert.equal(kept[0].locations[0].physicalLocation.artifactLocation.uri, 'themes/my%20theme/a.php');
});

test('action-sarif leaves the paths alone when the tested folder is the repository root', (t) => {
  const sarif = { runs: [{ results: [{ level: 'note', locations: [{ physicalLocation: { artifactLocation: { uri: 'a.php' } } }] }] }] };
  const file = write(path.join(tmp(t), 'report.sarif'), JSON.stringify(sarif));
  execFileSync(process.execPath, [script, file, '']);
  assert.deepEqual(JSON.parse(readFileSync(file, 'utf8')), sarif);
});
