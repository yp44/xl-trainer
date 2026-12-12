/** Manifest schema and module registry (docs/MODULE_SDK.md §2, docs/ARCHITECTURE.md §8). */
import { describe, expect, test } from 'vitest';
import { ModuleManifestSchema, defineManifest } from '../manifest';
import { buildRegistry } from '../../shell/registry/registry';

const base = {
  id: 'fonctions-de-base',
  title: 'Fonctions de base',
  description: 'Additionner, compter et faire des moyennes.',
  level: 'debutant',
  path: 'debutant',
  order: 10,
  durationMinutes: 20,
  version: '1.0.0',
} as const;

const loader = () => Promise.resolve({ default: {} });

describe('manifest schema', () => {
  test('a valid manifest gets defaults', () => {
    const m = ModuleManifestSchema.parse(base);
    expect(m.prerequisites).toEqual([]);
    expect(m.tags).toEqual([]);
    expect(m.functionsCovered).toEqual([]);
  });
  test.each([
    ['id in camelCase', { id: 'fonctionsDeBase' }],
    ['short title', { title: 'ab' }],
    ['unknown level', { level: 'expert' }],
    ['bad version', { version: '1.0' }],
    ['too short duration', { durationMinutes: 2 }],
    ['extra key', { extra: true }],
  ])('rejects %s', (_, patch) => {
    expect(ModuleManifestSchema.safeParse({ ...base, ...patch }).success).toBe(false);
  });
  test('defineManifest returns its argument', () => {
    expect(defineManifest(base)).toBe(base);
  });
});

describe('registry', () => {
  const entry = (folder: string, manifest: unknown) => ({ folder, manifest, load: loader });

  test('valid modules sorted by path then order', () => {
    const r = buildRegistry([
      entry('b', { ...base, id: 'b', order: 20 }),
      entry('a', { ...base, id: 'a', order: 5 }),
      entry('f', { ...base, id: 'f', path: 'fonctions', order: 1 }),
    ]);
    expect(r.modules.map((m) => m.id)).toEqual(['a', 'b', 'f']);
    expect(r.invalid).toEqual([]);
  });
  test('an invalid manifest is excluded with its problems; the others stay', () => {
    const r = buildRegistry([entry('ok', { ...base, id: 'ok' }), entry('broken', { id: 'broken' })]);
    expect(r.modules.map((m) => m.id)).toEqual(['ok']);
    expect(r.invalid[0]!.folder).toBe('broken');
    expect(r.invalid[0]!.problems.length).toBeGreaterThan(0);
  });
  test('the id must match the folder', () => {
    const r = buildRegistry([entry('autre-nom', { ...base, id: 'fonctions-de-base' })]);
    expect(r.modules).toEqual([]);
    expect(r.invalid[0]!.problems.join(' ')).toMatch(/dossier/);
  });
  test('duplicate ids are excluded', () => {
    const r = buildRegistry([entry('a', { ...base, id: 'a' }), entry('a', { ...base, id: 'a' })]);
    expect(r.modules).toHaveLength(1);
    expect(r.invalid).toHaveLength(1);
  });
  test('unknown functions in functionsCovered make the manifest invalid', () => {
    const r = buildRegistry([entry('a', { ...base, id: 'a', functionsCovered: ['SUMM'] })]);
    expect(r.invalid[0]!.problems.join(' ')).toMatch(/SUMM/);
  });
  test('a missing prerequisite is only a warning', () => {
    const r = buildRegistry([entry('a', { ...base, id: 'a', prerequisites: ['inconnu'] })]);
    expect(r.modules).toHaveLength(1);
    expect(r.warnings.join(' ')).toMatch(/inconnu/);
  });
  test('prerequisite cycles are reported', () => {
    const r = buildRegistry([
      entry('a', { ...base, id: 'a', prerequisites: ['b'] }),
      entry('b', { ...base, id: 'b', prerequisites: ['a'] }),
    ]);
    expect(r.warnings.join(' ')).toMatch(/cycle/);
  });
  test('folders starting with _ are ignored', () => {
    const r = buildRegistry([entry('_template', { id: 'x' })]);
    expect(r.modules).toEqual([]);
    expect(r.invalid).toEqual([]);
  });
});
