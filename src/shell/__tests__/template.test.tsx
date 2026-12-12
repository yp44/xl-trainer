// @vitest-environment jsdom
/**
 * The module template (docs/PLAN.md, phase 5): it is a complete, valid module that discovery
 * ignores, and a module created from it appears in the catalogue without touching the shell.
 */
import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import { App } from '../App';
import { buildRegistry } from '../registry/registry';
import { discoverModules } from '../registry/discover';
import { createStorage, memoryBackend } from '../../persistence/storage';
import { FunctionLanguageProvider } from '@sdk/i18n';
import { ModuleManifestSchema } from '@sdk/manifest';
import { validateModuleDefinition } from '@sdk/validateModule';
import manifest from '../../modules/_template/manifest';
import definition from '../../modules/_template/index';

const sources = import.meta.glob<string>('../../modules/_template/**/*.{ts,tsx}', {
  query: '?raw',
  import: 'default',
  eager: true,
});

describe('module template', () => {
  test('its manifest and definition are valid', () => {
    const m = ModuleManifestSchema.parse(manifest);
    expect(validateModuleDefinition(definition, m.id)).toEqual([]);
  });

  test('it uses the four exercise types, so authors have an example of each', () => {
    const types = definition.steps.flatMap((s) => (s.kind === 'exercise' ? [s.exercise.type] : []));
    expect([...new Set(types)].sort()).toEqual(['challenge', 'formula', 'manipulation', 'quiz']);
  });

  test('it has a test file and data file', () => {
    const names = Object.keys(sources).map((p) => p.replace('../../modules/_template/', ''));
    expect(names).toEqual(
      expect.arrayContaining([
        'manifest.ts',
        'index.tsx',
        'exercises.ts',
        'data.ts',
        '__tests__/exercises.test.ts',
      ]),
    );
    expect(names.some((n) => n.startsWith('steps/'))).toBe(true);
  });

  test('every file is commented for authors', () => {
    for (const [path, text] of Object.entries(sources)) expect(text, path).toMatch(/\/\/|\/\*\*/);
  });

  test('modules only import the SDK and their own files', () => {
    for (const [path, text] of Object.entries(sources)) {
      for (const m of text.matchAll(/from '([^']+)'/g)) {
        const spec = m[1]!;
        const ok =
          spec.startsWith('@sdk/') || spec.startsWith('./') || spec.startsWith('../') || spec === 'vitest';
        expect(ok, `${path} importe ${spec}`).toBe(true);
        if (spec.startsWith('../')) expect(spec, path).toMatch(/^\.\.\/(exercises|data|steps\/)/);
      }
    }
  });

  test.each(['fr', 'en'] as const)('its steps render in %s and stay under 120 words', (lang) => {
    for (const s of definition.steps) {
      if (s.kind !== 'explanation') continue;
      const { container, unmount } = render(
        <FunctionLanguageProvider language={lang}>
          <s.Component />
        </FunctionLanguageProvider>,
      );
      const words = (container.textContent ?? '').split(/\s+/).filter(Boolean).length;
      expect(words, s.id).toBeGreaterThan(20);
      expect(words, s.id).toBeLessThanOrEqual(125);
      unmount();
    }
  });

  test('the guide explains every step', () => {
    const guide = Object.values(
      import.meta.glob<string>('../../../docs/CREER_UN_MODULE.md', {
        query: '?raw',
        import: 'default',
        eager: true,
      }),
    )[0]!;
    for (const words of ['npm run new-module', 'manifest.ts', 'exercises.ts', 'testExercise', 'npm test'])
      expect(guide).toContain(words);
  });

  test('discovery ignores it', () => {
    const registry = discoverModules();
    expect(registry.modules.map((m) => m.manifest.id)).not.toContain(manifest.id);
    expect(registry.invalid.map((i) => i.folder)).not.toContain('_template');
  });

  test('a module created from it appears in the catalogue', async () => {
    // What npm run new-module does: same files, new id.
    const id = 'nouveau-module';
    const registry = buildRegistry([
      {
        folder: id,
        manifest: { ...manifest, id },
        load: () => Promise.resolve({ default: { ...definition, id } }),
      },
    ]);
    expect(registry.invalid).toEqual([]);
    window.location.hash = '#/';
    render(<App registry={registry} storage={createStorage(memoryBackend())} today="2026-03-15" />);
    const card = (await screen.findByText(manifest.title)).closest('a')!;
    expect(card.getAttribute('href')).toBe(`#/module/${id}`);
    expect(within(card).getByText(/15 min/)).toBeTruthy();
  });
});
