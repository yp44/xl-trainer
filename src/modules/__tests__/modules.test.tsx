// @vitest-environment jsdom
/**
 * Every delivered module: valid definition, explanation steps render in both languages and stay
 * short (docs/MODULE_SDK.md §3: 120 words per step), and together the modules use the four
 * exercise types (docs/PLAN.md, phase 4).
 */
import { describe, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { FunctionLanguageProvider } from '@sdk/i18n';
import { validateModuleDefinition } from '@sdk/validateModule';
import { ModuleManifestSchema } from '@sdk/manifest';
import type { ModuleDefinition } from '@sdk/module';
import templateManifest from '../_template/manifest';
import templateDefinition from '../_template/index';

const manifests = import.meta.glob<{ default: unknown }>(['../*/manifest.ts', '!../_*/manifest.ts'], {
  eager: true,
});
const definitions = import.meta.glob<{ default: ModuleDefinition }>(['../*/index.tsx', '!../_*/index.tsx'], {
  eager: true,
});
const folderOf = (p: string) => p.split('/')[1]!;
const modules = Object.entries(manifests).map(([path, m]) => {
  const folder = folderOf(path);
  return {
    folder,
    manifest: ModuleManifestSchema.parse(m.default),
    definition: definitions[`../${folder}/index.tsx`]!.default,
  };
});

// The template gets the same per-module checks, so a module created from it passes them too.
const template = {
  folder: '_template',
  manifest: ModuleManifestSchema.parse(templateManifest),
  definition: templateDefinition,
};

const PHASE_4 = [
  'references-relatives-absolues',
  'fonctions-de-base',
  'fonctions-logiques',
  'calculs-conditionnels',
  'fonctions-recherche',
];

// Second batch: the first five modules of the beginner path (docs/CATALOGUE.md D1 to D5).
const LOT_2 = [
  'decouvrir-interface',
  'saisir-donnees',
  'selectionner-naviguer',
  'premieres-formules',
  'recopie-series',
];

// Third batch: the end of the beginner path (D8, D10, D11, D12) and rounding (I6).
const LOT_3 = ['formats-nombre', 'trier-filtrer', 'messages-erreur', 'projet-debutant', 'arrondir'];

// Fourth batch: text, dates, dynamic arrays and the intermediate project (I3, I4, I11, I12).
const LOT_4 = ['travailler-texte', 'dates-heures', 'tableaux-dynamiques', 'projet-final'];

// Fifth batch: the first function sheets (F1 to F6).
const LOT_5 = [
  'fonction-somme',
  'fonction-moyenne',
  'fonction-nb-nbval',
  'fonction-min-max',
  'fonction-si',
  'fonction-et-ou',
];

const LOT_6 = [
  'fonction-sierreur',
  'fonction-si-conditions',
  'fonction-nb-si',
  'fonction-somme-si',
  'fonction-moyenne-si',
];

const LOT_7 = [
  'fonction-recherchev',
  'fonction-recherchex',
  'fonction-index-equiv',
  'fonction-arrondi',
  'fonction-concat',
];

const LOT_8 = [
  'fonction-gauche-droite-stxt',
  'fonction-nbcar-supprespace',
  'fonction-dates-base',
  'fonction-datedif-jours-ouvres',
  'fonction-sommeprod',
];

const LOT_9 = [
  'fonction-filtre-trier-unique',
  'fonction-trouve-cherche-substitue',
  'fonction-majuscule-minuscule',
  'fonction-decaler-dates',
  'fonction-est',
];

describe('delivered modules', () => {
  test('the five phase 4 modules are present', () => {
    expect(modules.map((m) => m.folder)).toEqual(expect.arrayContaining(PHASE_4));
  });
  test('the five modules of the second batch are present', () => {
    expect(modules.map((m) => m.folder)).toEqual(expect.arrayContaining(LOT_2));
  });
  test('the five modules of the third batch are present', () => {
    expect(modules.map((m) => m.folder)).toEqual(expect.arrayContaining(LOT_3));
  });
  test('the four modules of the fourth batch are present, with the catalogue prerequisites', () => {
    expect(modules.map((m) => m.folder)).toEqual(expect.arrayContaining(LOT_4));
    const prereq = (id: string) => modules.find((m) => m.manifest.id === id)!.manifest.prerequisites;
    expect(prereq('travailler-texte')).toEqual(['fonctions-de-base']);
    expect(prereq('dates-heures')).toEqual(['formats-nombre']);
    expect(prereq('tableaux-dynamiques')).toEqual(['calculs-conditionnels', 'fonctions-recherche']);
    expect(prereq('projet-final')).toEqual([
      'fonctions-logiques',
      'calculs-conditionnels',
      'fonctions-recherche',
      'tableaux-dynamiques',
    ]);
  });
  test('the function sheets of the fifth batch are in the functions path, in catalogue order', () => {
    const m = (id: string) => modules.find((x) => x.manifest.id === id)!.manifest;
    expect(LOT_5.map((id) => m(id).path)).toEqual(LOT_5.map(() => 'fonctions'));
    expect(LOT_5.map((id) => m(id).order)).toEqual([1, 2, 3, 4, 5, 6]);
    for (const id of LOT_5.slice(0, 5)) expect(m(id).prerequisites).toEqual(['premieres-formules']);
    expect(m('fonction-et-ou').prerequisites).toEqual(['fonction-si']);
  });
  test('the function sheets of the sixth batch follow, in catalogue order', () => {
    const m = (id: string) => modules.find((x) => x.manifest.id === id)!.manifest;
    expect(LOT_6.map((id) => m(id).path)).toEqual(LOT_6.map(() => 'fonctions'));
    expect(LOT_6.map((id) => m(id).order)).toEqual([7, 8, 9, 10, 11]);
    expect(modules.map((x) => x.folder)).toEqual(expect.arrayContaining(LOT_6));
    expect(LOT_6.map((id) => m(id).prerequisites)).toEqual([
      ['fonction-si', 'fonctions-recherche'],
      ['fonction-si'],
      ['fonction-si'],
      ['fonction-nb-si'],
      ['fonction-somme-si', 'fonction-sierreur'],
    ]);
  });
  test('the function sheets of the seventh batch follow, in catalogue order', () => {
    const m = (id: string) => modules.find((x) => x.manifest.id === id)!.manifest;
    expect(modules.map((x) => x.folder)).toEqual(expect.arrayContaining(LOT_7));
    expect(LOT_7.map((id) => m(id).path)).toEqual(LOT_7.map(() => 'fonctions'));
    expect(LOT_7.map((id) => m(id).order)).toEqual([12, 13, 14, 15, 16]);
    expect(LOT_7.map((id) => m(id).prerequisites)).toEqual([
      ['fonction-si'],
      ['fonction-si'],
      ['fonction-recherchev'],
      ['formats-nombre'],
      ['premieres-formules'],
    ]);
  });
  test('the function sheets of the eighth batch follow, in catalogue order', () => {
    const m = (id: string) => modules.find((x) => x.manifest.id === id)!.manifest;
    expect(modules.map((x) => x.folder)).toEqual(expect.arrayContaining(LOT_8));
    expect(LOT_8.map((id) => m(id).path)).toEqual(LOT_8.map(() => 'fonctions'));
    expect(LOT_8.map((id) => m(id).order)).toEqual([17, 18, 20, 21, 22]);
    expect(LOT_8.map((id) => m(id).prerequisites)).toEqual([
      ['premieres-formules'],
      ['fonction-gauche-droite-stxt'],
      ['formats-nombre'],
      ['fonction-dates-base'],
      ['fonction-somme-si'],
    ]);
  });
  test('F19 TEXT fills order 19, after D8', () => {
    const f19 = modules.find((x) => x.manifest.id === 'fonction-texte')!.manifest;
    expect(f19.path).toBe('fonctions');
    expect(f19.order).toBe(19);
    expect(f19.prerequisites).toEqual(['formats-nombre']);
    expect(f19.functionsCovered).toEqual(['TEXT']);
  });
  test('the function sheets of the ninth batch follow, in catalogue order', () => {
    const m = (id: string) => modules.find((x) => x.manifest.id === id)!.manifest;
    expect(modules.map((x) => x.folder)).toEqual(expect.arrayContaining(LOT_9));
    expect(LOT_9.map((id) => m(id).path)).toEqual(LOT_9.map(() => 'fonctions'));
    expect(LOT_9.map((id) => m(id).order)).toEqual([23, 24, 25, 26, 27]);
    expect(LOT_9.map((id) => m(id).prerequisites)).toEqual([
      ['tableaux-dynamiques'],
      ['fonction-gauche-droite-stxt'],
      ['premieres-formules'],
      ['fonction-dates-base'],
      ['fonction-si'],
    ]);
  });
  test('D9 completes the beginner path, after D6, with rows, columns and sheets enabled', () => {
    const d9 = modules.find((x) => x.manifest.id === 'lignes-colonnes-feuilles')!;
    expect(d9.manifest.order).toBe(9);
    expect(d9.manifest.prerequisites).toEqual(['references-relatives-absolues']);
  });
  test('I7 follows D6 and D9 on the intermediate path, with sheets and names', () => {
    const i7 = modules.find((x) => x.manifest.id === 'feuilles-et-noms')!;
    expect(i7.manifest.path).toBe('intermediaire');
    expect(i7.manifest.order).toBe(7);
    expect(i7.manifest.prerequisites).toEqual(['references-relatives-absolues', 'lignes-colonnes-feuilles']);
  });
  test('I8 comes after I7, with I1 as prerequisite', () => {
    const i8 = modules.find((x) => x.manifest.id === 'mise-en-forme-conditionnelle')!;
    expect(i8.manifest.path).toBe('intermediaire');
    expect(i8.manifest.order).toBe(8);
    expect(i8.manifest.prerequisites).toEqual(['fonctions-logiques']);
  });
  test('I9 comes after I8, with D7 as prerequisite', () => {
    const i9 = modules.find((x) => x.manifest.id === 'validation-donnees')!;
    expect(i9.manifest.path).toBe('intermediaire');
    expect(i9.manifest.order).toBe(9);
    expect(i9.manifest.prerequisites).toEqual(['fonctions-de-base']);
  });
  test('I10 comes after I9, with I2 and D10 as prerequisites', () => {
    const i10 = modules.find((x) => x.manifest.id === 'tableaux-structures')!;
    expect(i10.manifest.path).toBe('intermediaire');
    expect(i10.manifest.order).toBe(10);
    expect(i10.manifest.prerequisites).toEqual(['calculs-conditionnels', 'trier-filtrer']);
  });
  test('I13 comes after I12, with D10 as prerequisite', () => {
    const i13 = modules.find((x) => x.manifest.id === 'graphiques')!;
    expect(i13.manifest.path).toBe('intermediaire');
    expect(i13.manifest.order).toBe(13);
    expect(i13.manifest.prerequisites).toEqual(['trier-filtrer']);
  });
  test('I14 comes after I13, with I2 and D10 as prerequisites', () => {
    const i14 = modules.find((x) => x.manifest.id === 'tableaux-croises')!;
    expect(i14.manifest.path).toBe('intermediaire');
    expect(i14.manifest.order).toBe(14);
    expect(i14.manifest.prerequisites).toEqual(['calculs-conditionnels', 'trier-filtrer']);
  });
  test('I15 comes after I14, with I14 and I10 as prerequisites', () => {
    const i15 = modules.find((x) => x.manifest.id === 'tableaux-croises-avances')!;
    expect(i15.manifest.path).toBe('intermediaire');
    expect(i15.manifest.order).toBe(15);
    expect(i15.manifest.prerequisites).toEqual(['tableaux-croises', 'tableaux-structures']);
  });
  test('the intermediate path is in catalogue order', () => {
    const order = (id: string) => modules.find((m) => m.manifest.id === id)!.manifest.order;
    const path = [
      'fonctions-logiques',
      'calculs-conditionnels',
      'travailler-texte',
      'dates-heures',
      'fonctions-recherche',
      'arrondir',
      'feuilles-et-noms',
      'mise-en-forme-conditionnelle',
      'validation-donnees',
      'tableaux-structures',
      'tableaux-dynamiques',
      'projet-final',
      'graphiques',
      'tableaux-croises',
      'tableaux-croises-avances',
    ];
    expect(path.map(order)).toEqual([...path.map(order)].sort((a, b) => a - b));
  });
  test('the beginner path runs from D1 to D12 in order', () => {
    const order = (id: string) => modules.find((m) => m.manifest.id === id)!.manifest.order;
    const path = [
      ...LOT_2,
      'references-relatives-absolues',
      'fonctions-de-base',
      'formats-nombre',
      'lignes-colonnes-feuilles',
      'trier-filtrer',
      'messages-erreur',
      'projet-debutant',
    ];
    expect(path.map(order)).toEqual([...path.map(order)].sort((a, b) => a - b));
    for (const id of path) expect(modules.find((m) => m.manifest.id === id)!.manifest.path).toBe('debutant');
  });
  test('prerequisites of the third batch follow the catalogue', () => {
    const prereq = (id: string) => modules.find((m) => m.manifest.id === id)!.manifest.prerequisites;
    expect(prereq('formats-nombre')).toEqual(['saisir-donnees']);
    expect(prereq('trier-filtrer')).toEqual(['selectionner-naviguer']);
    expect(prereq('messages-erreur')).toEqual(['fonctions-de-base']);
    expect(prereq('projet-debutant')).toEqual([
      'references-relatives-absolues',
      'fonctions-de-base',
      'formats-nombre',
      'trier-filtrer',
    ]);
    expect(prereq('arrondir')).toEqual(['formats-nombre']);
    expect(prereq('fonctions-logiques')).toEqual(['fonctions-de-base', 'messages-erreur']);
  });
  test('the beginner path starts with D1 to D7 in order', () => {
    const order = (id: string) => modules.find((m) => m.manifest.id === id)!.manifest.order;
    const path = [...LOT_2, 'references-relatives-absolues', 'fonctions-de-base'];
    expect(path.map(order)).toEqual([...path.map(order)].sort((a, b) => a - b));
  });
  test('prerequisites follow the catalogue now that D1 to D5 exist', () => {
    const prereq = (id: string) => modules.find((m) => m.manifest.id === id)!.manifest.prerequisites;
    expect(prereq('decouvrir-interface')).toEqual([]);
    expect(prereq('saisir-donnees')).toEqual(['decouvrir-interface']);
    expect(prereq('selectionner-naviguer')).toEqual(['decouvrir-interface']);
    expect(prereq('premieres-formules')).toEqual(['saisir-donnees', 'selectionner-naviguer']);
    expect(prereq('recopie-series')).toEqual(['premieres-formules']);
    expect(prereq('references-relatives-absolues')).toEqual(['recopie-series']);
    expect(prereq('fonctions-de-base')).toEqual(['premieres-formules']);
  });
  test('together they use the four exercise types', () => {
    const types = new Set(
      modules.flatMap((m) =>
        m.definition.steps.flatMap((s) => (s.kind === 'exercise' ? [s.exercise.type] : [])),
      ),
    );
    expect([...types].sort()).toEqual(['challenge', 'formula', 'manipulation', 'quiz']);
  });
  test('prerequisites only name delivered modules', () => {
    const ids = new Set(modules.map((m) => m.manifest.id));
    for (const m of modules)
      for (const p of m.manifest.prerequisites) expect(ids.has(p), `${m.folder} → ${p}`).toBe(true);
  });
});

describe.each([...modules, template])('$folder', ({ manifest, definition }) => {
  test('valid definition', () => {
    expect(validateModuleDefinition(definition, manifest.id)).toEqual([]);
  });
  test('every exercise except quizzes has hints and a solution that shows in the sheet', () => {
    for (const s of definition.steps) {
      if (s.kind !== 'exercise' || s.exercise.type === 'quiz') continue;
      expect(s.exercise.hints.length, s.id).toBeGreaterThan(0);
      if (s.exercise.type !== 'challenge')
        expect(s.exercise.solution.apply?.length ?? 0, s.id).toBeGreaterThan(0);
    }
  });
  test.each(['fr', 'en'] as const)('explanation steps render in %s and stay under 120 words', (lang) => {
    for (const s of definition.steps) {
      if (s.kind !== 'explanation') continue;
      const { container, unmount } = render(
        <FunctionLanguageProvider language={lang}>
          <s.Component />
        </FunctionLanguageProvider>,
      );
      const heading = container.querySelector('h2')?.textContent ?? '';
      const words = (container.textContent ?? '')
        .replace(heading, '')
        .split(/\s+/)
        .filter((w) => /\w/.test(w));
      expect(words.length, `${s.id}: ${words.length} mots`).toBeLessThanOrEqual(120);
      unmount();
    }
  });
});
