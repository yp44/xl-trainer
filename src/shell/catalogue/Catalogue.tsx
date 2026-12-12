/** Catalogue (docs/UX.md §4): cards grouped by path, search, filters, resume link. */
import { useState } from 'react';
import { localizeFunction } from '../../engine/locale/functions';
import { moduleStatus, type ModuleStatus } from '../../persistence/progress';
import { LEVELS, type ModuleManifest } from '../../sdk/manifest';
import { useShell } from '../context';
import type { RegistryEntry } from '../registry/registry';
import { href } from '../router';
import { filterModules, groupByPath, LEVEL_LABELS, type CatalogueFilters, type ModuleState } from './search';

const STATE_LABELS: Record<ModuleState, string> = {
  'not-started': 'Non commencé',
  'in-progress': 'En cours',
  done: 'Terminé',
};

export function statusText(s: ModuleStatus): string {
  if (s.state === 'done') return '✔ Terminé';
  if (s.state === 'in-progress') return `◐ En cours ${s.step}/${s.total}`;
  return s.oldVersion ? '○ Contenu mis à jour : à refaire' : '○ Non commencé';
}

export function Catalogue() {
  const { registry, progress, language } = useShell();
  const [filters, setFilters] = useState<CatalogueFilters>({});
  const statuses = new Map(
    registry.modules.map((e) => [e.id, moduleStatus(progress.get(e.id), e.manifest.version)]),
  );
  // Unknown ids (prerequisites not in the catalogue) read as 'done': they cannot be taken.
  const statusOf = (id: string) => (statuses.has(id) ? statuses.get(id)!.state : 'done');
  const byId = new Map(registry.modules.map((e) => [e.id, e]));
  const manifests = registry.modules.map((e) => e.manifest);
  const shown = filterModules(manifests, filters, statusOf);
  const groups = groupByPath(shown);
  const allTags = [...new Set(manifests.flatMap((m) => m.tags))].sort((a, b) => a.localeCompare(b, 'fr'));
  const allFns = [...new Set(manifests.flatMap((m) => m.functionsCovered))].sort();
  const active = Object.values(filters).some((v) => v);

  const resume = registry.modules
    .filter((e) => statuses.get(e.id)?.state === 'in-progress')
    .sort((a, b) => (progress.get(b.id)!.updatedAt > progress.get(a.id)!.updatedAt ? 1 : -1))[0];

  const set = (patch: Partial<CatalogueFilters>) => {
    const next: CatalogueFilters = { ...filters, ...patch };
    for (const k of Object.keys(next) as (keyof CatalogueFilters)[]) if (!next[k]) delete next[k];
    setFilters(next);
  };

  return (
    <main className="app-main catalogue">
      <h1>Bonjour ! Que veux-tu apprendre aujourd'hui ?</h1>
      <div className="catalogue-top">
        <input
          type="search"
          className="catalogue-search"
          aria-label="Rechercher un module ou une fonction"
          placeholder="Rechercher un module ou une fonction…"
          value={filters.query ?? ''}
          onChange={(e) => set({ query: e.target.value })}
        />
        {resume && (
          <p className="catalogue-resume">
            <a href={href.module(resume.id, statuses.get(resume.id)!.step)}>
              {`▶ Reprendre : ${resume.manifest.title} (${statuses.get(resume.id)!.step}/${statuses.get(resume.id)!.total})`}
            </a>
          </p>
        )}
      </div>
      <div className="catalogue-filters">
        <label>
          Niveau{' '}
          <select
            value={filters.level ?? ''}
            onChange={(e) => set({ level: (e.target.value || undefined) as ModuleManifest['level'] })}
          >
            <option value="">Tous</option>
            {LEVELS.map((l) => (
              <option key={l} value={l}>
                {LEVEL_LABELS[l]}
              </option>
            ))}
          </select>
        </label>
        <label>
          Thème{' '}
          <select value={filters.tag ?? ''} onChange={(e) => set({ tag: e.target.value })}>
            <option value="">Tous</option>
            {allTags.map((t) => (
              <option key={t} value={t}>
                {t}
              </option>
            ))}
          </select>
        </label>
        <label>
          Fonction{' '}
          <select value={filters.fn ?? ''} onChange={(e) => set({ fn: e.target.value })}>
            <option value="">Toutes</option>
            {allFns.map((f) => (
              <option key={f} value={f}>
                {localizeFunction(f, language)}
              </option>
            ))}
          </select>
        </label>
        <label>
          État{' '}
          <select
            value={filters.state ?? ''}
            onChange={(e) => set({ state: (e.target.value || undefined) as ModuleState })}
          >
            <option value="">Tous</option>
            {(Object.keys(STATE_LABELS) as ModuleState[]).map((s) => (
              <option key={s} value={s}>
                {STATE_LABELS[s]}
              </option>
            ))}
          </select>
        </label>
        <span
          className="catalogue-count"
          aria-live="polite"
        >{`${shown.length} module${shown.length > 1 ? 's' : ''}`}</span>
        {active && (
          <button type="button" onClick={() => setFilters({})}>
            Effacer les filtres
          </button>
        )}
      </div>
      {groups.length === 0 && <p>Aucun module ne correspond à ta recherche.</p>}
      {groups.map((g) => {
        const all = registry.modules.filter((e) => e.manifest.path === g.path);
        const done = all.filter((e) => statuses.get(e.id)?.state === 'done').length;
        return (
          <section key={g.path} className="catalogue-group" aria-labelledby={`path-${g.path}`}>
            <h2 id={`path-${g.path}`}>
              {g.label} <span className="catalogue-group-count">{`${done}/${all.length} terminés`}</span>
            </h2>
            <ul className="catalogue-cards">
              {g.modules.map((m) => (
                <li key={m.id}>
                  <ModuleCard entry={byId.get(m.id)!} status={statuses.get(m.id)!} statusOf={statusOf} />
                </li>
              ))}
            </ul>
          </section>
        );
      })}
    </main>
  );
}

function ModuleCard({
  entry,
  status,
  statusOf,
}: {
  entry: RegistryEntry;
  status: ModuleStatus;
  statusOf: (id: string) => ModuleState;
}) {
  const { language } = useShell();
  const m = entry.manifest;
  const missing = m.prerequisites.filter((p) => statusOf(p) !== 'done');
  return (
    <a className={`card card-${status.state}`} href={href.module(m.id)}>
      <span className="card-title">{m.title}</span>
      <span className="card-meta">{`${LEVEL_LABELS[m.level]} · ${m.durationMinutes} min`}</span>
      {m.functionsCovered.length > 0 && (
        <span className="card-fns">
          {m.functionsCovered.map((f) => localizeFunction(f, language)).join(' · ')}
        </span>
      )}
      {missing.length > 0 && <span className="card-warning">⚠ Prérequis non terminés</span>}
      <span className="card-status">{statusText(status)}</span>
    </a>
  );
}
