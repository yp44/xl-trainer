/** Catalogue search and filters (docs/UX.md §4): accents and case ignored, both function languages. */
import { localizeFunction } from '../../engine/locale/functions';
import { PATHS, type ModuleManifest } from '../../sdk/manifest';
import type { ModuleStatus } from '../../persistence/progress';

export type ModuleState = ModuleStatus['state'];

export interface CatalogueFilters {
  query?: string;
  level?: ModuleManifest['level'];
  tag?: string;
  fn?: string;
  state?: ModuleState;
}

export const normalize = (s: string): string => s.normalize('NFD').replace(/[̀-ͯ]/g, '').toLowerCase().trim();

function haystack(m: ModuleManifest): string {
  return normalize(
    [
      m.title,
      m.description,
      ...m.tags,
      ...m.functionsCovered,
      ...m.functionsCovered.map((f) => localizeFunction(f, 'fr')),
    ].join(' \n '),
  );
}

export function filterModules<T extends ModuleManifest>(
  list: T[],
  f: CatalogueFilters,
  statusOf: (id: string) => ModuleState,
): T[] {
  const words = normalize(f.query ?? '')
    .split(/\s+/)
    .filter(Boolean);
  return list.filter((m) => {
    if (f.level && m.level !== f.level) return false;
    if (f.tag && !m.tags.includes(f.tag)) return false;
    if (f.fn && !m.functionsCovered.includes(f.fn)) return false;
    if (f.state && statusOf(m.id) !== f.state) return false;
    if (words.length) {
      const h = haystack(m);
      if (!words.every((w) => h.includes(w))) return false;
    }
    return true;
  });
}

export const PATH_LABELS: Record<ModuleManifest['path'], string> = {
  debutant: 'Débutant',
  intermediaire: 'Intermédiaire',
  fonctions: 'Fonctions',
};

export const LEVEL_LABELS: Record<ModuleManifest['level'], string> = {
  debutant: 'Débutant',
  intermediaire: 'Intermédiaire',
};

export function groupByPath<T extends ModuleManifest>(
  list: T[],
): { path: ModuleManifest['path']; label: string; modules: T[] }[] {
  return PATHS.map((path) => ({
    path,
    label: path === 'fonctions' ? 'Fonctions' : `Parcours ${PATH_LABELS[path]}`,
    modules: list.filter((m) => m.path === path).sort((a, b) => a.order - b.order),
  })).filter((g) => g.modules.length > 0);
}
