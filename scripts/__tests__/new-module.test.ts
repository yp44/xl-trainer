/** npm run new-module <id> (docs/PLAN.md, phase 5). */
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { mkdtempSync, readFileSync, readdirSync, rmSync, statSync, mkdirSync, existsSync } from 'node:fs';
import { join, relative } from 'node:path';
import { tmpdir } from 'node:os';
import { createModule, checkModuleId, TEMPLATE_ID } from '../new-module.mjs';

const TEMPLATE = join(import.meta.dirname, '../../src/modules/_template');

function files(dir: string): string[] {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

describe('checkModuleId', () => {
  test.each(['fonction-somme-si', 'tri', 'graphiques-2', 'a1-b2'])('accepts %s', (id) => {
    expect(checkModuleId(id)).toBeNull();
  });
  test.each([
    ['', /identifiant/],
    ['Tri', /minuscules/],
    ['somme_si', /minuscules/],
    ['somme--si', /tiret/],
    ['-tri', /tiret/],
    ['tri-', /tiret/],
    ['fonction-écart', /minuscules/],
    ['_template', /minuscules/],
    ['x'.repeat(61), /60/],
  ])('refuses "%s"', (id, message) => {
    expect(checkModuleId(id)).toMatch(message);
  });
});

describe('createModule', () => {
  let root: string;
  beforeEach(() => {
    root = mkdtempSync(join(tmpdir(), 'new-module-'));
  });
  afterEach(() => rmSync(root, { recursive: true, force: true }));

  test('copies every file of the template', () => {
    const r = createModule('fonction-somme-si', { modulesDir: root, templateDir: TEMPLATE });
    expect(r.ok).toBe(true);
    const created = join(root, 'fonction-somme-si');
    expect(
      files(created)
        .map((f) => relative(created, f))
        .sort(),
    ).toEqual(
      files(TEMPLATE)
        .map((f) => relative(TEMPLATE, f))
        .sort(),
    );
  });

  test('replaces the template id everywhere', () => {
    createModule('fonction-somme-si', { modulesDir: root, templateDir: TEMPLATE });
    const created = join(root, 'fonction-somme-si');
    for (const f of files(created)) expect(readFileSync(f, 'utf8')).not.toContain(TEMPLATE_ID);
    expect(readFileSync(join(created, 'manifest.ts'), 'utf8')).toContain("id: 'fonction-somme-si'");
    expect(readFileSync(join(created, 'index.tsx'), 'utf8')).toContain("id: 'fonction-somme-si'");
  });

  test('the template explains how to use it but the copy drops the template-only notice', () => {
    expect(readFileSync(join(TEMPLATE, 'manifest.ts'), 'utf8')).toContain('GABARIT');
    createModule('tri', { modulesDir: root, templateDir: TEMPLATE });
    expect(readFileSync(join(root, 'tri', 'manifest.ts'), 'utf8')).not.toContain('GABARIT');
  });

  test('refuses an invalid id without writing anything', () => {
    const r = createModule('Somme_Si', { modulesDir: root, templateDir: TEMPLATE });
    expect(r.ok).toBe(false);
    expect(readdirSync(root)).toEqual([]);
  });

  test('refuses an existing folder and leaves it untouched', () => {
    mkdirSync(join(root, 'tri'));
    const r = createModule('tri', { modulesDir: root, templateDir: TEMPLATE });
    expect(r).toEqual({ ok: false, message: expect.stringMatching(/existe déjà/) });
    expect(readdirSync(join(root, 'tri'))).toEqual([]);
  });

  test('says what to do next', () => {
    const r = createModule('tri', { modulesDir: root, templateDir: TEMPLATE });
    expect(r.ok && r.message).toMatch(/CREER_UN_MODULE\.md/);
    expect(existsSync(join(root, 'tri', '__tests__'))).toBe(true);
  });
});
