/** npm run new-module <id> (docs/PLAN.md, phase 5). */
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import {
  cpSync,
  existsSync,
  mkdirSync,
  mkdtempSync,
  readFileSync,
  readdirSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { spawnSync } from 'node:child_process';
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

  test('drops the notice from a template checked out with CRLF line endings', () => {
    const crlf = join(root, '_crlf');
    cpSync(TEMPLATE, crlf, { recursive: true });
    const m = join(crlf, 'manifest.ts');
    writeFileSync(m, readFileSync(m, 'utf8').replace(/\n/g, '\r\n'));
    const out = join(root, 'out');
    mkdirSync(out);
    expect(createModule('tri', { modulesDir: out, templateDir: crlf }).ok).toBe(true);
    const text = readFileSync(join(out, 'tri', 'manifest.ts'), 'utf8');
    expect(text).not.toContain('GABARIT');
    expect(text).toContain("id: 'tri'");
  });

  test('leaves nothing behind when the copy fails', () => {
    expect(() => createModule('tri', { modulesDir: root, templateDir: join(root, 'absent') })).toThrow();
    expect(readdirSync(root)).toEqual([]);
  });

  test('copies files that are not text unchanged', () => {
    const tpl = join(root, '_tpl');
    cpSync(TEMPLATE, tpl, { recursive: true });
    const bytes = Buffer.from([0x89, 0x50, 0x4e, 0x47, 0xff, 0xfe, 0x00, 0x6d]);
    writeFileSync(join(tpl, 'image.png'), bytes);
    const out = join(root, 'out');
    mkdirSync(out);
    createModule('tri', { modulesDir: out, templateDir: tpl });
    expect(readFileSync(join(out, 'tri', 'image.png')).equals(bytes)).toBe(true);
  });
});

describe('npm run new-module (command line)', () => {
  const script = join(import.meta.dirname, '../new-module.mjs');
  const run = (...args: string[]) => spawnSync(process.execPath, [script, ...args], { encoding: 'utf8' });
  test('an invalid id exits with an error and creates nothing', () => {
    const r = run('Mon_Module');
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/minuscules/);
  });
  test('no id exits with an error', () => {
    expect(run().status).toBe(1);
  });
  test('more than one argument is refused', () => {
    const r = run('tri', 'extra');
    expect(r.status).toBe(1);
    expect(r.stderr).toMatch(/Un seul identifiant/);
  });
});
