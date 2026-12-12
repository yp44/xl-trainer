// Lists the reference test cases whose Excel behaviour still has to be checked manually
// (marked "UNVERIFIED #n", numbers refer to docs/FONCTIONS.md §8).
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join } from 'node:path';

function walk(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? walk(p) : p.endsWith('.test.ts') ? [p] : [];
  });
}

const rows = [];
for (const file of walk('src')) {
  readFileSync(file, 'utf8')
    .split('\n')
    .forEach((line, i) => {
      const m = /UNVERIFIED #(\d+)/.exec(line);
      if (m) rows.push({ n: Number(m[1]), where: `${file}:${i + 1}`, line: line.trim() });
    });
}
rows.sort((a, b) => a.n - b.n);
for (const r of rows) console.log(`#${r.n}\t${r.where}\t${r.line}`);
console.log(`\n${rows.length} cas à vérifier dans Excel (voir docs/FONCTIONS.md §8).`);
