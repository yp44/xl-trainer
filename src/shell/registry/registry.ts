/**
 * Module registry built from the discovered manifests (docs/ARCHITECTURE.md §8.2). Invalid
 * manifests are excluded with their problems; missing prerequisites and cycles are warnings.
 */
import { FUNCTIONS } from '../../engine/locale/functions';
import { ModuleManifestSchema, PATHS, type ModuleManifest } from '../../sdk/manifest';

export interface DiscoveredModule {
  folder: string;
  manifest: unknown;
  load: () => Promise<{ default: unknown }>;
}

export interface RegistryEntry {
  id: string;
  manifest: ModuleManifest;
  load: () => Promise<{ default: unknown }>;
}

export interface ModuleRegistry {
  modules: RegistryEntry[];
  invalid: { folder: string; problems: string[] }[];
  warnings: string[];
}

const KNOWN_FUNCTIONS = new Set(FUNCTIONS.map((f) => f.en));

export function buildRegistry(found: DiscoveredModule[]): ModuleRegistry {
  const modules: RegistryEntry[] = [];
  const invalid: ModuleRegistry['invalid'] = [];
  const warnings: string[] = [];
  const seen = new Set<string>();
  for (const f of found) {
    if (f.folder.startsWith('_')) continue;
    const parsed = ModuleManifestSchema.safeParse(f.manifest);
    if (!parsed.success) {
      invalid.push({
        folder: f.folder,
        problems: parsed.error.issues.map((i) => `${i.path.join('.') || 'manifeste'} : ${i.message}`),
      });
      continue;
    }
    const m = parsed.data;
    const problems: string[] = [];
    if (m.id !== f.folder)
      problems.push(`l'identifiant « ${m.id} » doit être égal au nom du dossier « ${f.folder} »`);
    if (seen.has(m.id)) problems.push(`identifiant « ${m.id} » déjà utilisé`);
    for (const fn of m.functionsCovered)
      if (!KNOWN_FUNCTIONS.has(fn)) problems.push(`fonction inconnue dans functionsCovered : ${fn}`);
    if (problems.length) {
      invalid.push({ folder: f.folder, problems });
      continue;
    }
    seen.add(m.id);
    modules.push({ id: m.id, manifest: m, load: f.load });
  }
  for (const e of modules)
    for (const p of e.manifest.prerequisites)
      if (!seen.has(p)) warnings.push(`${e.id} : prérequis inconnu « ${p} »`);
  // Cycles in prerequisites (depth-first search)
  const byId = new Map(modules.map((e) => [e.id, e]));
  const state = new Map<string, 'visiting' | 'done'>();
  const visit = (id: string, stack: string[]) => {
    if (state.get(id) === 'done') return;
    if (state.get(id) === 'visiting') {
      warnings.push(`cycle de prérequis : ${[...stack.slice(stack.indexOf(id)), id].join(' → ')}`);
      return;
    }
    state.set(id, 'visiting');
    for (const p of byId.get(id)?.manifest.prerequisites ?? []) if (byId.has(p)) visit(p, [...stack, id]);
    state.set(id, 'done');
  };
  for (const e of modules) visit(e.id, []);
  modules.sort(
    (a, b) =>
      PATHS.indexOf(a.manifest.path) - PATHS.indexOf(b.manifest.path) || a.manifest.order - b.manifest.order,
  );
  return { modules, invalid, warnings };
}
