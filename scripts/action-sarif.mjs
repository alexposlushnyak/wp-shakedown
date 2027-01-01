// Makes a SARIF file fit for code scanning: file URIs start at the repository root, and a run stays under the results limit.
import { readFileSync, writeFileSync } from 'node:fs';

const [file, prefix = ''] = process.argv.slice(2);
if (!file) {
  console.error('usage: action-sarif.mjs <report.sarif> [prefix]');
  process.exit(2);
}

// GitHub rejects a file with more results in a run, and shows the 5,000 most severe of them.
const MAX_RESULTS = 25000;
const RANK = { error: 0, warning: 1, note: 2 };

const sarif = JSON.parse(readFileSync(file, 'utf8'));
for (const run of sarif.runs ?? []) {
  if (run.results?.length > MAX_RESULTS) {
    console.log(`The report has ${run.results.length} findings. Code scanning takes ${MAX_RESULTS}, so the least severe are left out of the upload.`);
    run.results = run.results.sort((a, b) => RANK[a.level] - RANK[b.level]).slice(0, MAX_RESULTS);
  }
  for (const result of run.results ?? []) {
    for (const loc of result.locations ?? []) {
      const art = loc.physicalLocation?.artifactLocation;
      if (prefix && art?.uri && !/^[a-z][a-z0-9+.-]*:/i.test(art.uri)) art.uri = `${encodeURI(prefix)}/${art.uri}`;
    }
  }
}
writeFileSync(file, JSON.stringify(sarif, null, 2));
