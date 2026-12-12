/**
 * Module isolation (docs/MODULE_SDK.md §9): a module imports only @sdk/*, react and its own
 * files; it never imports another module. Sources are read with import.meta.glob (?raw) so the
 * test needs no Node APIs.
 */
import { describe, expect, test } from 'vitest';

const sources = import.meta.glob<string>(['../*/**/*.ts', '../*/**/*.tsx', '!../__tests__/**'], {
  query: '?raw',
  import: 'default',
  eager: true,
});

/** '../premiers-pas/steps/a.tsx' -> ['premiers-pas', 'steps/a.tsx'] */
const split = (path: string): [string, string] => {
  const [, folder, ...rest] = path.split('/');
  return [folder!, rest.join('/')];
};

const byModule = new Map<string, Map<string, string>>();
for (const [path, src] of Object.entries(sources)) {
  const [folder, file] = split(path);
  if (!byModule.has(folder)) byModule.set(folder, new Map());
  byModule.get(folder)!.set(file, src);
}
const modules = [...byModule.keys()];

/** Resolves a relative import against a file inside a module; undefined when it leaves the module. */
function resolveInside(file: string, spec: string): string | undefined {
  const parts = file.split('/').slice(0, -1);
  for (const seg of spec.split('/')) {
    if (seg === '.' || seg === '') continue;
    if (seg === '..') {
      if (parts.length === 0) return undefined;
      parts.pop();
    } else parts.push(seg);
  }
  return parts.join('/');
}

describe('module structure', () => {
  test('there is at least one module', () => {
    expect(modules.length).toBeGreaterThan(0);
  });
  test.each(modules)('%s has a manifest and an index', (m) => {
    if (m.startsWith('_')) return;
    expect([...byModule.get(m)!.keys()]).toEqual(expect.arrayContaining(['manifest.ts', 'index.tsx']));
  });
  test.each(modules)('%s only imports @sdk, react, vitest and its own files', (m) => {
    for (const [file, src] of byModule.get(m)!) {
      for (const [, spec] of src.matchAll(/(?:import|export)[^'"]*from\s+['"]([^'"]+)['"]/g)) {
        const s = spec!;
        if (s.startsWith('@sdk/') || s === 'react' || s === 'vitest' || s === 'react/jsx-runtime') continue;
        expect(s.startsWith('.'), `${m}/${file} imports ${s}`).toBe(true);
        expect(resolveInside(file, s), `${m}/${file} imports ${s}`).toBeDefined();
      }
    }
  });
  test('the isolation check catches an import that leaves the module', () => {
    expect(resolveInside('steps/a.tsx', '../exercises')).toBe('exercises');
    expect(resolveInside('steps/a.tsx', '../../autre/exercises')).toBeUndefined();
  });
});
