/** JSON export and import of preferences and progress (docs/ARCHITECTURE.md §9.3). */
import { z } from 'zod';
import { PrefsSchema, type Prefs } from './prefs';
import { majorVersion } from '../sdk/manifest';
import {
  archiveKey,
  ProgressSchema,
  type ExerciseProgress,
  type ModuleProgress,
  type Progress,
} from './progress';

export const EXPORT_FORMAT = 'xltrainer-progress';
export const EXPORT_SCHEMA_VERSION = 1;

const ExportSchema = z.object({
  format: z.literal(EXPORT_FORMAT),
  schemaVersion: z.literal(EXPORT_SCHEMA_VERSION),
  exportedAt: z.string().optional(),
  prefs: PrefsSchema,
  progress: ProgressSchema,
});

export type ExportData = z.infer<typeof ExportSchema>;

export function exportFileName(now: Date): string {
  return `xltrainer-progression-${now.toISOString().slice(0, 10)}.json`;
}

export function buildExport(prefs: Prefs, progress: Progress, now: Date): ExportData {
  return {
    format: EXPORT_FORMAT,
    schemaVersion: EXPORT_SCHEMA_VERSION,
    exportedAt: now.toISOString(),
    prefs,
    progress,
  };
}

export interface ImportSummary {
  modules: number;
  exercisesPassed: number;
}

export type ImportResult =
  { ok: true; data: ExportData; summary: ImportSummary } | { ok: false; message: string };

export function parseImport(text: string): ImportResult {
  let json: unknown;
  try {
    json = JSON.parse(text);
  } catch {
    return { ok: false, message: "Ce fichier n'est pas un fichier JSON valide." };
  }
  if (typeof json !== 'object' || json === null || (json as { format?: unknown }).format !== EXPORT_FORMAT)
    return { ok: false, message: "Ce fichier n'est pas une sauvegarde de progression XL Trainer." };
  const version = (json as { schemaVersion?: unknown }).schemaVersion;
  if (typeof version === 'number' && version > EXPORT_SCHEMA_VERSION)
    return {
      ok: false,
      message:
        "Ce fichier vient d'une version plus récente de l'application. Mets la page à jour puis réessaie.",
    };
  const r = ExportSchema.safeParse(json);
  if (!r.success) return { ok: false, message: 'Ce fichier de progression est abîmé ou incomplet.' };
  const modules = Object.values(r.data.progress.modules);
  return {
    ok: true,
    data: r.data,
    summary: {
      modules: modules.length,
      exercisesPassed: modules.reduce(
        (n, m) => n + Object.values(m.exercises).filter((e) => e.status === 'passed').length,
        0,
      ),
    },
  };
}

function mergeExercise(a: ExerciseProgress | undefined, b: ExerciseProgress | undefined): ExerciseProgress {
  if (!a) return b!;
  if (!b) return a;
  const passed = a.status === 'passed' ? a : b.status === 'passed' ? b : undefined;
  const out: ExerciseProgress = {
    status: passed ? 'passed' : 'todo',
    attempts: Math.max(a.attempts, b.attempts),
    hintsUsed: Math.max(a.hintsUsed, b.hintsUsed),
    solutionViewed: a.solutionViewed || b.solutionViewed,
  };
  if (passed?.passedAt) out.passedAt = passed.passedAt;
  return out;
}

function compareVersions(a: string, b: string): number {
  const pa = a.split('.').map(Number);
  const pb = b.split('.').map(Number);
  for (let i = 0; i < 3; i++) if ((pa[i] ?? 0) !== (pb[i] ?? 0)) return (pa[i] ?? 0) - (pb[i] ?? 0);
  return 0;
}

function mergeModule(a: ModuleProgress, b: ModuleProgress): ModuleProgress {
  const exercises: Record<string, ExerciseProgress> = {};
  for (const id of new Set([...Object.keys(a.exercises), ...Object.keys(b.exercises)]))
    exercises[id] = mergeExercise(a.exercises[id], b.exercises[id]);
  const out: ModuleProgress = {
    version: compareVersions(a.version, b.version) >= 0 ? a.version : b.version,
    currentStep: Math.max(a.currentStep, b.currentStep),
    totalSteps: Math.max(a.totalSteps, b.totalSteps),
    startedAt: a.startedAt <= b.startedAt ? a.startedAt : b.startedAt,
    updatedAt: a.updatedAt >= b.updatedAt ? a.updatedAt : b.updatedAt,
    exercises,
  };
  const completed = a.completedAt ?? b.completedAt;
  if (completed !== undefined) out.completedAt = completed;
  return out;
}

/**
 * Keeps the most advanced state of each module and exercise. Records of different major
 * versions are not mixed: the newer major wins and the older one is kept aside.
 */
export function mergeProgress(current: Progress, imported: Progress): Progress {
  const modules: Record<string, ModuleProgress> = { ...current.modules };
  for (const [id, m] of Object.entries(imported.modules)) {
    const here = modules[id];
    if (!here) modules[id] = m;
    else if (majorVersion(here.version) === majorVersion(m.version)) modules[id] = mergeModule(here, m);
    else {
      const [newer, older] = majorVersion(m.version) > majorVersion(here.version) ? [m, here] : [here, m];
      modules[id] = newer;
      const key = archiveKey(id, older.version);
      const kept = modules[key];
      modules[key] = kept ? mergeModule(kept, older) : older;
    }
  }
  return { modules };
}
