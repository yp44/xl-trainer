/**
 * Learning progress (docs/ARCHITECTURE.md §9.2). A pass is never lost by a later failure. When a
 * module's major version changes, its old progress no longer counts (the content changed).
 */
import { z } from 'zod';
import { majorVersion } from '../sdk/manifest';
import { KEYS, type AppStorage } from './storage';

export const ExerciseProgressSchema = z.object({
  status: z.enum(['todo', 'passed']),
  attempts: z.number().int().nonnegative(),
  hintsUsed: z.number().int().nonnegative(),
  solutionViewed: z.boolean(),
  passedAt: z.string().optional(),
});

export const ModuleProgressSchema = z.object({
  version: z.string(),
  currentStep: z.number().int().nonnegative(),
  totalSteps: z.number().int().nonnegative(),
  startedAt: z.string(),
  updatedAt: z.string(),
  exercises: z.record(z.string(), ExerciseProgressSchema),
  completedAt: z.string().optional(),
});

export const ProgressSchema = z.object({ modules: z.record(z.string(), ModuleProgressSchema) });

export type ExerciseProgress = z.infer<typeof ExerciseProgressSchema>;
export type ModuleProgress = z.infer<typeof ModuleProgressSchema>;
export type Progress = z.infer<typeof ProgressSchema>;

export const emptyProgress = (): Progress => ({ modules: {} });

export interface ModuleStatus {
  state: 'not-started' | 'in-progress' | 'done';
  /** Current step, counted from 1. */
  step: number;
  total: number;
  /** Progress exists for an older major version of the module. */
  oldVersion: boolean;
}

export function moduleStatus(p: ModuleProgress | undefined, version: string): ModuleStatus {
  if (!p) return { state: 'not-started', step: 0, total: 0, oldVersion: false };
  if (majorVersion(p.version) !== majorVersion(version))
    return { state: 'not-started', step: 0, total: 0, oldVersion: true };
  if (p.completedAt) return { state: 'done', step: p.totalSteps, total: p.totalSteps, oldVersion: false };
  return { state: 'in-progress', step: p.currentStep + 1, total: p.totalSteps, oldVersion: false };
}

const newExercise = (): ExerciseProgress => ({
  status: 'todo',
  attempts: 0,
  hintsUsed: 0,
  solutionViewed: false,
});

export class ProgressStore {
  private data: Progress;
  private readonly listeners = new Set<() => void>();

  constructor(
    private readonly storage: AppStorage,
    private readonly now: () => Date = () => new Date(),
  ) {
    const r = ProgressSchema.safeParse(storage.get(KEYS.progress));
    this.data = r.success ? r.data : emptyProgress();
  }

  get(moduleId: string): ModuleProgress | undefined {
    return this.data.modules[moduleId];
  }

  all(): Progress {
    return this.data;
  }

  subscribe(listener: () => void): () => void {
    this.listeners.add(listener);
    return () => this.listeners.delete(listener);
  }

  private save(): void {
    this.data = { modules: { ...this.data.modules } };
    this.storage.set(KEYS.progress, this.data);
    for (const l of this.listeners) l();
  }

  /** The module record for a version; a new major version starts over. */
  private module(id: string, version: string): ModuleProgress {
    const t = this.now().toISOString();
    const old = this.data.modules[id];
    const m: ModuleProgress =
      old && majorVersion(old.version) === majorVersion(version)
        ? { ...old, version, exercises: { ...old.exercises }, updatedAt: t }
        : { version, currentStep: 0, totalSteps: 0, startedAt: t, updatedAt: t, exercises: {} };
    this.data.modules[id] = m;
    return m;
  }

  private exercise(id: string, version: string, exerciseId: string): ExerciseProgress {
    const m = this.module(id, version);
    const e = { ...(m.exercises[exerciseId] ?? newExercise()) };
    m.exercises[exerciseId] = e;
    return e;
  }

  visitStep(id: string, version: string, step: number, total: number): void {
    const m = this.module(id, version);
    m.currentStep = step;
    m.totalSteps = total;
    this.save();
  }

  recordAttempt(id: string, version: string, exerciseId: string, ok: boolean): void {
    const e = this.exercise(id, version, exerciseId);
    e.attempts++;
    if (ok && e.status !== 'passed') {
      e.status = 'passed';
      e.passedAt = this.now().toISOString();
    }
    this.save();
  }

  recordHint(id: string, version: string, exerciseId: string): void {
    this.exercise(id, version, exerciseId).hintsUsed++;
    this.save();
  }

  recordSolutionViewed(id: string, version: string, exerciseId: string): void {
    this.exercise(id, version, exerciseId).solutionViewed = true;
    this.save();
  }

  completeModule(id: string, version: string): void {
    const m = this.module(id, version);
    m.completedAt ??= this.now().toISOString();
    this.save();
  }

  replace(p: Progress): void {
    this.data = p;
    this.save();
  }

  reset(): void {
    this.data = emptyProgress();
    this.save();
  }
}
