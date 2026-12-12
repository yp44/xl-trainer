/**
 * Module isolation (docs/MODULE_SDK.md §9): a module imports only @sdk/*, react and its own
 * files; it never imports another module.
 */
import { describe, expect, test } from 'vitest';
import { readdirSync, readFileSync, statSync } from 'node:fs';
import { join, relative, resolve } from 'node:path';

const root = resolve(__dirname, '..');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((name) => {
    const p = join(dir, name);
    return statSync(p).isDirectory() ? files(p) : /\.(ts|tsx)$/.test(name) ? [p] : [];
  });
}

const modules = readdirSync(root).filter((d) => d !== '__tests__' && statSync(join(root, d)).isDirectory());

describe('module structure', () => {
  test('there is at least one module', () => {
    expect(modules.length).toBeGreaterThan(0);
  });
  test.each(modules)('%s has a manifest and an index', (m) => {
    if (m.startsWith('_')) return;
    expect(readdirSync(join(root, m))).toEqual(expect.arrayContaining(['manifest.ts', 'index.tsx']));
  });
  test.each(modules)('%s only imports @sdk, react, vitest and its own files', (m) => {
    for (const file of files(join(root, m))) {
      const src = readFileSync(file, 'utf8');
      for (const [, spec] of src.matchAll(/(?:import|export)[^'"]*from\s+['"]([^'"]+)['"]/g)) {
        const s = spec!;
        if (s.startsWith('@sdk/') || s === 'react' || s === 'vitest' || s === 'react/jsx-runtime') continue;
        expect(s.startsWith('.'), `${relative(root, file)} imports ${s}`).toBe(true);
        const target = resolve(join(file, '..'), s);
        expect(target.startsWith(join(root, m)), `${relative(root, file)} imports ${s}`).toBe(true);
      }
    }
  });
});
