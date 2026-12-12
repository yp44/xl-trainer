/** My progress (docs/UX.md §7): summary, export, import with preview, erase. */
import { useEffect, useRef, useState, type ChangeEvent } from 'react';
import type { Locale } from '../../engine/locale/locale';
import {
  buildExport,
  exportFileName,
  mergeProgress,
  parseImport,
  type ImportResult,
} from '../../persistence/exportImport';
import { loadPrefs, savePrefs } from '../../persistence/prefs';
import { moduleStatus } from '../../persistence/progress';
import { KEYS } from '../../persistence/storage';
import { PATHS } from '../../sdk/manifest';
import { PATH_LABELS } from '../catalogue/search';
import { useShell } from '../context';
import { Confirm } from '../Confirm';

const plural = (n: number, word: string) => `${n} ${word}${n > 1 ? 's' : ''}`;

export function ProgressPage({ onLanguage }: { onLanguage: (l: Locale) => void }) {
  const { registry, progress, storage } = useShell();
  const [pending, setPending] = useState<Extract<ImportResult, { ok: true }> | null>(null);
  const [mode, setMode] = useState<'merge' | 'replace'>('merge');
  const [error, setError] = useState('');
  const [done, setDone] = useState('');
  const [confirmErase, setConfirmErase] = useState(false);
  const refocus = useRef(false);
  const eraseTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    eraseTrigger.current?.focus();
  });

  const counts = PATHS.map((path) => {
    const all = registry.modules.filter((e) => e.manifest.path === path);
    const finished = all.filter((e) => moduleStatus(progress.get(e.id), e.manifest.version).state === 'done');
    return { path, done: finished.length, total: all.length };
  }).filter((c) => c.total > 0);

  const exportNow = () => {
    const now = new Date();
    const data = buildExport(loadPrefs(storage), progress.all(), now);
    const blob = new Blob([JSON.stringify(data, null, 2)], { type: 'application/json' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = exportFileName(now);
    // Some browsers drop the download if the link is not in the page or the URL is revoked at once.
    document.body.appendChild(a);
    a.click();
    a.remove();
    setTimeout(() => URL.revokeObjectURL(url), 10_000);
  };

  const onFile = async (e: ChangeEvent<HTMLInputElement>) => {
    setError('');
    setDone('');
    setPending(null);
    const file = e.target.files?.[0];
    e.target.value = '';
    if (!file) return;
    const r = parseImport(await file.text());
    if (r.ok) setPending(r);
    else setError(r.message);
  };

  const importNow = () => {
    if (!pending) return;
    const { progress: imported, prefs } = pending.data;
    if (mode === 'replace') {
      progress.replace(imported);
      savePrefs(storage, prefs);
      onLanguage(prefs.functionLanguage);
    } else {
      progress.replace(mergeProgress(progress.all(), imported));
    }
    setPending(null);
    setDone('Progression importée.');
  };

  const erase = () => {
    progress.reset();
    for (const prefix of [KEYS.draft('', '').replace(/\.\.$/, '.'), KEYS.sandbox('')]) {
      for (const k of storage.keys(prefix)) storage.remove(k);
    }
    refocus.current = true;
    setConfirmErase(false);
    setDone('Ta progression a été effacée.');
  };

  return (
    <main className="app-main progress-page">
      <h1>Ma progression</h1>
      <ul className="progress-summary">
        {counts.map((c) => (
          <li key={c.path}>{`${PATH_LABELS[c.path]} ${c.done}/${c.total}`}</li>
        ))}
      </ul>
      <p>
        Ta progression est enregistrée dans ce navigateur. Pour la retrouver sur un autre ordinateur,
        exporte-la puis importe le fichier là-bas.
      </p>
      <div className="progress-actions">
        <button type="button" onClick={exportNow}>
          ⬇ Exporter ma progression
        </button>
        <label className="file-button">
          ⬆ Importer une progression
          <input type="file" accept="application/json,.json" onChange={(e) => void onFile(e)} />
        </label>
      </div>
      {error && (
        <p role="alert" className="feedback feedback-error">
          {error}
        </p>
      )}
      {pending && (
        <div className="import-preview">
          <p>{`Ce fichier contient ${plural(pending.summary.modules, 'module')}, ${plural(pending.summary.exercisesPassed, 'exercice')} réussi${pending.summary.exercisesPassed > 1 ? 's' : ''}.`}</p>
          <fieldset>
            <legend>Que faire de ta progression actuelle ?</legend>
            <label>
              <input
                type="radio"
                name="import-mode"
                checked={mode === 'merge'}
                onChange={() => setMode('merge')}
              />{' '}
              Fusionner avec ma progression actuelle
            </label>
            <label>
              <input
                type="radio"
                name="import-mode"
                checked={mode === 'replace'}
                onChange={() => setMode('replace')}
              />{' '}
              Remplacer ma progression actuelle
            </label>
          </fieldset>
          <button type="button" className="primary" onClick={importNow}>
            Importer
          </button>{' '}
          <button type="button" onClick={() => setPending(null)}>
            Annuler
          </button>
        </div>
      )}
      {done && <p role="status">{done}</p>}
      <section className="danger-zone" aria-labelledby="danger">
        <h2 id="danger">Zone sensible</h2>
        {confirmErase ? (
          <Confirm
            question="Effacer toute ta progression, tes brouillons et tes bacs à sable ? Exporte-la d'abord si tu veux la garder."
            yes="Oui, tout effacer"
            danger
            onYes={erase}
            onNo={() => {
              refocus.current = true;
              setConfirmErase(false);
            }}
          />
        ) : (
          <button ref={eraseTrigger} type="button" onClick={() => setConfirmErase(true)}>
            Tout effacer…
          </button>
        )}
      </section>
    </main>
  );
}
