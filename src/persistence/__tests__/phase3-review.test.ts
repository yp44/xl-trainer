/** Phase 3 review findings (PR 4) on progress and import. */
import { describe, expect, test } from 'vitest';
import { createStorage, KEYS, memoryBackend } from '../storage';
import { ProgressStore, moduleStatus, type ModuleProgress } from '../progress';
import { mergeProgress } from '../exportImport';

const NOW = new Date('2026-03-15T10:00:00Z');

describe('progress review fixes', () => {
  test('a new major version keeps the old progress aside (finding 3)', () => {
    const p = new ProgressStore(createStorage(memoryBackend()), () => NOW);
    p.recordAttempt('m', '1.0.0', 'e1', true);
    p.completeModule('m', '1.0.0');
    p.visitStep('m', '2.0.0', 0, 3);
    expect(p.get('m')!.version).toBe('2.0.0');
    expect(p.get('m')!.exercises).toEqual({});
    expect(p.archived('m')).toMatchObject({ version: '1.0.0', completedAt: NOW.toISOString() });
  });
  test('snapshots are not mutated in place (finding 13)', () => {
    const p = new ProgressStore(createStorage(memoryBackend()), () => NOW);
    p.visitStep('m', '1.0.0', 0, 3);
    const before = p.all();
    const copy = JSON.stringify(before);
    p.visitStep('m', '1.0.0', 2, 3);
    expect(JSON.stringify(before)).toBe(copy);
  });
  test('reload picks up what another tab wrote (finding 5)', () => {
    const storage = createStorage(memoryBackend());
    const a = new ProgressStore(storage, () => NOW);
    const b = new ProgressStore(storage, () => NOW);
    a.visitStep('m', '1.0.0', 1, 3);
    b.reload();
    expect(b.get('m')!.currentStep).toBe(1);
    let n = 0;
    b.subscribe(() => n++);
    b.reload();
    expect(n).toBe(1);
  });
  test('merging across major versions keeps only the newer major (finding 4)', () => {
    const rec = (version: string, completed: boolean): ModuleProgress => ({
      version,
      currentStep: 0,
      totalSteps: 2,
      startedAt: '',
      updatedAt: '',
      exercises: completed
        ? { e1: { status: 'passed' as const, attempts: 1, hintsUsed: 0, solutionViewed: false } }
        : {},
      ...(completed ? { completedAt: 'x' } : {}),
    });
    const merged = mergeProgress(
      { modules: { m: rec('2.0.0', false) } },
      { modules: { m: rec('1.0.0', true) } },
    );
    expect(moduleStatus(merged.modules.m, '2.0.0').state).toBe('in-progress');
    expect(merged.modules.m!.exercises).toEqual({});
    const merged2 = mergeProgress(
      { modules: { m: rec('1.0.0', true) } },
      { modules: { m: rec('2.0.0', false) } },
    );
    expect(merged2.modules.m!.version).toBe('2.0.0');
    expect(merged2.modules.m!.completedAt).toBeUndefined();
  });
  test('the draft key exists per module and exercise', () => {
    expect(KEYS.draft('m', 'e')).toBe('xltrainer.v1.draft.m.e');
  });
});
