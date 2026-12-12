/** Catalogue search and filters (docs/UX.md §4). */
import { describe, expect, test } from 'vitest';
import { filterModules, groupByPath, normalize } from '../catalogue/search';
import { ModuleManifestSchema, type ModuleManifest } from '../../sdk/manifest';

const m = (patch: Partial<ModuleManifest>): ModuleManifest =>
  ModuleManifestSchema.parse({
    id: 'x',
    title: 'Titre du module',
    description: 'Une description assez longue.',
    level: 'debutant',
    path: 'debutant',
    order: 1,
    durationMinutes: 10,
    version: '1.0.0',
    ...patch,
  });

const all = [
  m({
    id: 'somme-si',
    title: 'Calculs conditionnels',
    path: 'intermediaire',
    level: 'intermediaire',
    functionsCovered: ['SUMIF', 'COUNTIF'],
    tags: ['conditions'],
  }),
  m({ id: 'references', title: 'Références relatives et absolues', tags: ['formules'] }),
  m({
    id: 'recherche',
    title: 'Fonction RECHERCHEX',
    path: 'fonctions',
    level: 'intermediaire',
    functionsCovered: ['XLOOKUP'],
  }),
];
const none = () => 'not-started' as const;

describe('search', () => {
  test('normalize removes accents and case', () => {
    expect(normalize('Références À')).toBe('references a');
  });
  test.each([
    ['sumif', ['somme-si']],
    ['somme.si', ['somme-si']],
    ['NB.SI', ['somme-si']],
    ['references', ['references']],
    ['formules', ['references']],
    ['xlookup', ['recherche']],
    ['', ['somme-si', 'references', 'recherche']],
  ])('"%s"', (query, ids) => {
    expect(filterModules(all, { query }, none).map((x) => x.id)).toEqual(ids);
  });
  test('level, tag, function and state filters combine', () => {
    expect(filterModules(all, { level: 'intermediaire' }, none).map((x) => x.id)).toEqual([
      'somme-si',
      'recherche',
    ]);
    expect(filterModules(all, { tag: 'conditions' }, none).map((x) => x.id)).toEqual(['somme-si']);
    expect(filterModules(all, { fn: 'XLOOKUP' }, none).map((x) => x.id)).toEqual(['recherche']);
    const status = (id: string) => (id === 'references' ? ('done' as const) : ('not-started' as const));
    expect(filterModules(all, { state: 'done' }, status).map((x) => x.id)).toEqual(['references']);
    expect(filterModules(all, { level: 'intermediaire', query: 'recherche' }, none).map((x) => x.id)).toEqual(
      ['recherche'],
    );
  });
  test('groups by path in the catalogue order', () => {
    const groups = groupByPath(all);
    expect(groups.map((g) => g.path)).toEqual(['debutant', 'intermediaire', 'fonctions']);
    expect(groups[0]!.label).toBe('Parcours Débutant');
  });
});
