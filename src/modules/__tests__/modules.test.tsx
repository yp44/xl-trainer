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

describe('delivered modules', () => {
  test('the five phase 4 modules are present', () => {
    expect(modules.map((m) => m.folder)).toEqual(expect.arrayContaining(PHASE_4));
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
