/** Module manifest: metadata loaded at start-up for the catalogue (docs/MODULE_SDK.md §2). */
import { z } from 'zod';

export const LEVELS = ['debutant', 'intermediaire'] as const;
export const PATHS = ['debutant', 'intermediaire', 'fonctions'] as const;

export const ModuleManifestSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/, 'identifiant en kebab-case attendu'),
    title: z.string().min(3).max(80),
    description: z.string().min(10).max(300),
    level: z.enum(LEVELS),
    path: z.enum(PATHS),
    order: z.number().int().nonnegative(),
    durationMinutes: z.number().int().min(5).max(180),
    prerequisites: z.array(z.string()).default([]),
    tags: z.array(z.string()).default([]),
    /** Canonical (English) function names. */
    functionsCovered: z.array(z.string()).default([]),
    version: z.string().regex(/^\d+\.\d+\.\d+$/, 'version semver attendue (1.0.0)'),
  })
  .strict();

export type ModuleManifest = z.infer<typeof ModuleManifestSchema>;
export type ModuleManifestInput = z.input<typeof ModuleManifestSchema>;

export const defineManifest = <T extends ModuleManifestInput>(m: T): T => m;

export const majorVersion = (v: string): number => Number(v.split('.')[0]);
