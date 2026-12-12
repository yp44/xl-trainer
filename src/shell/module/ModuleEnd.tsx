/** End of a module (docs/UX.md §5.5). */
import { useShell } from '../context';
import { KEYS } from '../../persistence/storage';
import { href, navigate } from '../router';
import { ModuleNotFound } from './ModulePage';

export function ModuleEnd({ id }: { id: string }) {
  const { registry, progress, storage } = useShell();
  const entry = registry.modules.find((e) => e.id === id);
  if (!entry) return <ModuleNotFound />;
  const p = progress.get(id);
  const exercises = Object.values(p?.exercises ?? {});
  const passed = exercises.filter((e) => e.status === 'passed').length;
  const hints = exercises.reduce((n, e) => n + e.hintsUsed, 0);
  const next =
    registry.modules.find((e) => e.manifest.prerequisites.includes(id) && !progress.get(e.id)?.completedAt) ??
    registry.modules.find(
      (e) =>
        e.manifest.path === entry.manifest.path &&
        e.manifest.order > entry.manifest.order &&
        !progress.get(e.id)?.completedAt,
    );
  return (
    <main className="app-main module-end">
      <h1>
        <span aria-hidden="true">🎉 </span>Module terminé !
      </h1>
      <p className="module-end-title">{entry.manifest.title}</p>
      <p>{`${passed} exercice${passed > 1 ? 's' : ''} réussi${passed > 1 ? 's' : ''} · ${hints} indice${hints > 1 ? 's' : ''} utilisé${hints > 1 ? 's' : ''}`}</p>
      <h2>Et maintenant ?</h2>
      <p className="module-end-links">
        {next && <a href={href.module(next.id)}>{`${next.manifest.title} →`}</a>}
        <a href={href.catalogue()}>Retour au catalogue</a>
        <button
          type="button"
          onClick={() => {
            for (const k of storage.keys(KEYS.draft(id, ''))) storage.remove(k);
            navigate(href.module(id, 1));
          }}
        >
          Refaire les exercices
        </button>
      </p>
    </main>
  );
}
