/** localStorage persistence, progress, export/import and migrations (docs/ARCHITECTURE.md §9). */
import { describe, expect, test } from 'vitest';
import { createStorage, KEYS, memoryBackend } from '../storage';
import { ProgressStore, moduleStatus } from '../progress';
import { buildExport, parseImport, mergeProgress, exportFileName } from '../exportImport';
import { runMigrations, type Migration } from '../migrations';
import { loadPrefs, savePrefs } from '../prefs';

const NOW = new Date('2026-03-15T10:00:00Z');

describe('storage', () => {
  test('uses the backend when it works', () => {
    const backend = memoryBackend();
    const s = createStorage(backend);
    expect(s.persistent).toBe(true);
    s.set('k', { a: 1 });
    expect(JSON.parse(backend.getItem('k')!)).toEqual({ a: 1 });
    expect(s.get('k')).toEqual({ a: 1 });
  });
  test('falls back to memory when storage is unavailable', () => {
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('SecurityError');
      },
      removeItem: () => {},
      key: () => null,
      length: 0,
    };
    const s = createStorage(broken);
    expect(s.persistent).toBe(false);
    s.set('k', 1);
    expect(s.get('k')).toBe(1);
  });
  test('switches to memory when the quota is exceeded and tells listeners', () => {
    const backend = memoryBackend();
    let full = false;
    const quota = {
      ...backend,
      setItem: (k: string, v: string) => {
        if (full) throw new Error('QuotaExceededError');
        backend.setItem(k, v);
      },
    };
    const s = createStorage(quota);
    let notified = false;
    s.onDegraded(() => (notified = true));
    full = true;
    s.set('big', 'x');
    expect(s.persistent).toBe(false);
    expect(notified).toBe(true);
    expect(s.get('big')).toBe('x');
  });
  test('corrupt JSON reads as undefined', () => {
    const backend = memoryBackend();
    backend.setItem('k', '{oops');
    expect(createStorage(backend).get('k')).toBeUndefined();
  });
  test('versioned keys', () => {
    expect(KEYS.progress).toBe('xltrainer.v1.progress');
    expect(KEYS.prefs).toBe('xltrainer.v1.prefs');
    expect(KEYS.sandbox('libre')).toBe('xltrainer.v1.sandbox.libre');
    expect(KEYS.draft('m', 'e')).toBe('xltrainer.v1.draft.m.e');
  });
});

describe('prefs', () => {
  test('default French, saved and loaded', () => {
    const s = createStorage(memoryBackend());
    expect(loadPrefs(s).functionLanguage).toBe('fr');
    savePrefs(s, { functionLanguage: 'en' });
    expect(loadPrefs(s).functionLanguage).toBe('en');
  });
});

describe('progress', () => {
  const make = () => new ProgressStore(createStorage(memoryBackend()), () => NOW);
  test('records steps, attempts, hints, solutions and completion', () => {
    const p = make();
    p.visitStep('m', '1.0.0', 2, 5);
    p.recordHint('m', '1.0.0', 'e1');
    p.recordAttempt('m', '1.0.0', 'e1', false);
    p.recordAttempt('m', '1.0.0', 'e1', true);
    p.recordSolutionViewed('m', '1.0.0', 'e2');
    const m = p.get('m')!;
    expect(m.currentStep).toBe(2);
    expect(m.totalSteps).toBe(5);
    expect(m.exercises.e1).toMatchObject({
      status: 'passed',
      attempts: 2,
      hintsUsed: 1,
      solutionViewed: false,
    });
    expect(m.exercises.e1!.passedAt).toBe(NOW.toISOString());
    expect(m.exercises.e2!.solutionViewed).toBe(true);
    p.completeModule('m', '1.0.0');
    expect(p.get('m')!.completedAt).toBe(NOW.toISOString());
  });
  test('a pass is never lost by a later failure', () => {
    const p = make();
    p.recordAttempt('m', '1.0.0', 'e1', true);
    p.recordAttempt('m', '1.0.0', 'e1', false);
    expect(p.get('m')!.exercises.e1!.status).toBe('passed');
  });
  test('persisted across instances', () => {
    const storage = createStorage(memoryBackend());
    new ProgressStore(storage, () => NOW).visitStep('m', '1.0.0', 1, 3);
    expect(new ProgressStore(storage, () => NOW).get('m')!.currentStep).toBe(1);
  });
  test('status, and old major versions', () => {
    const p = make();
    expect(moduleStatus(undefined, '1.0.0').state).toBe('not-started');
    p.visitStep('m', '1.0.0', 1, 4);
    expect(moduleStatus(p.get('m'), '1.0.0')).toEqual({
      state: 'in-progress',
      step: 2,
      total: 4,
      oldVersion: false,
    });
    expect(moduleStatus(p.get('m'), '1.2.0').state).toBe('in-progress');
    expect(moduleStatus(p.get('m'), '2.0.0')).toMatchObject({ state: 'not-started', oldVersion: true });
    p.completeModule('m', '1.0.0');
    expect(moduleStatus(p.get('m'), '1.0.0').state).toBe('done');
  });
  test('subscribers are notified', () => {
    const p = make();
    let n = 0;
    p.subscribe(() => n++);
    p.visitStep('m', '1.0.0', 0, 1);
    expect(n).toBe(1);
  });
  test('reset clears everything', () => {
    const p = make();
    p.visitStep('m', '1.0.0', 0, 1);
    p.reset();
    expect(p.get('m')).toBeUndefined();
  });
});

describe('export and import', () => {
  const progress = {
    modules: {
      m: {
        version: '1.0.0',
        currentStep: 1,
        totalSteps: 3,
        startedAt: NOW.toISOString(),
        updatedAt: NOW.toISOString(),
        exercises: {
          e1: {
            status: 'passed' as const,
            attempts: 1,
            hintsUsed: 0,
            solutionViewed: false,
            passedAt: NOW.toISOString(),
          },
          e2: { status: 'todo' as const, attempts: 2, hintsUsed: 1, solutionViewed: false },
        },
      },
    },
  };
  test('file name and content', () => {
    expect(exportFileName(NOW)).toBe('xltrainer-progression-2026-03-15.json');
    const data = buildExport({ functionLanguage: 'fr' }, progress, NOW);
    expect(data).toMatchObject({
      format: 'xltrainer-progress',
      schemaVersion: 1,
      exportedAt: NOW.toISOString(),
    });
  });
  test('import gives a summary', () => {
    const text = JSON.stringify(buildExport({ functionLanguage: 'en' }, progress, NOW));
    const r = parseImport(text);
    expect(r.ok).toBe(true);
    if (r.ok) {
      expect(r.summary).toEqual({ modules: 1, exercisesPassed: 1 });
      expect(r.data.prefs.functionLanguage).toBe('en');
    }
  });
  test.each([
    ['not JSON', '{'],
    ['another format', JSON.stringify({ format: 'autre' })],
    ['newer schema', JSON.stringify({ format: 'xltrainer-progress', schemaVersion: 99 })],
    [
      'bad progress',
      JSON.stringify({ format: 'xltrainer-progress', schemaVersion: 1, prefs: {}, progress: { modules: 3 } }),
    ],
  ])('refuses %s with a message', (_, text) => {
    const r = parseImport(text);
    expect(r.ok).toBe(false);
    if (!r.ok) expect(r.message.length).toBeGreaterThan(5);
  });
  test('merge keeps the most advanced state per exercise', () => {
    const other = JSON.parse(JSON.stringify(progress));
    other.modules.m.exercises.e1 = { status: 'todo', attempts: 5, hintsUsed: 3, solutionViewed: true };
    other.modules.m.exercises.e2 = {
      status: 'passed',
      attempts: 3,
      hintsUsed: 1,
      solutionViewed: false,
      passedAt: NOW.toISOString(),
    };
    other.modules.m.currentStep = 2;
    other.modules.n = { ...progress.modules.m, exercises: {} };
    const merged = mergeProgress(progress, other);
    expect(merged.modules.m!.exercises.e1!.status).toBe('passed');
    expect(merged.modules.m!.exercises.e2!.status).toBe('passed');
    expect(merged.modules.m!.currentStep).toBe(2);
    expect(Object.keys(merged.modules)).toEqual(['m', 'n']);
  });
});

describe('migrations', () => {
  test('applies a migration from the previous version and writes the new key', () => {
    const backend = memoryBackend();
    backend.setItem('xltrainer.v0.progress', JSON.stringify({ done: ['m'] }));
    const m: Migration = {
      from: 0,
      to: 1,
      key: 'progress',
      migrate: (old) => {
        const o = old as { done: string[] };
        return {
          modules: Object.fromEntries(
            o.done.map((id) => [
              id,
              {
                version: '1.0.0',
                currentStep: 0,
                totalSteps: 1,
                startedAt: '',
                updatedAt: '',
                exercises: {},
                completedAt: '',
              },
            ]),
          ),
        };
      },
    };
    const s = createStorage(backend);
    runMigrations(s, [m]);
    expect((s.get('xltrainer.v1.progress') as { modules: Record<string, unknown> }).modules.m).toBeDefined();
  });
  test('does nothing when the new key exists', () => {
    const backend = memoryBackend();
    backend.setItem('xltrainer.v0.progress', '{}');
    backend.setItem('xltrainer.v1.progress', JSON.stringify({ modules: {} }));
    const s = createStorage(backend);
    runMigrations(s, [{ from: 0, to: 1, key: 'progress', migrate: () => ({ modules: { x: {} } }) }]);
    expect(s.get('xltrainer.v1.progress')).toEqual({ modules: {} });
  });
});
