/** Sandbox (docs/UX.md §6): every feature on, optional module data, autosaved. */
import { useEffect, useRef, useState } from 'react';
import { KEYS } from '../../persistence/storage';
import { createSheetStore, restoreStore, serializeStore, type SheetSpec } from '../../sdk/sheet';
import { Spreadsheet } from '../../simulator/Spreadsheet';
import type { FeatureFlags } from '../../workbook/features';
import type { WorkbookStore } from '../../workbook/store';
import { useShell } from '../context';
import { ModuleError, ModuleNotFound } from '../module/ModulePage';
import { useModule } from '../module/useModule';
import { withToday } from '../module/sheets';
import type { RegistryEntry } from '../registry/registry';
import { href } from '../router';
import { Confirm } from '../Confirm';

export const SANDBOX_ROWS = 50;
export const SANDBOX_COLS = 26;
const SAVE_DELAY = 500;

const ALL_FEATURES: FeatureFlags = {
  edit: true,
  formulas: true,
  fillHandle: true,
  copyPaste: true,
  sort: true,
  filter: true,
  formats: true,
  insertDelete: true,
  sheets: true,
  names: true,
  conditional: true,
  validation: true,
  tables: true,
  pivot: true,
  autosum: true,
  autocomplete: true,
};

const EMPTY: SheetSpec = { rows: SANDBOX_ROWS, cols: SANDBOX_COLS, cells: {} };

export function Sandbox({ id }: { id?: string }) {
  const { registry } = useShell();
  if (!id) return <SandboxView storageId="libre" spec={EMPTY} />;
  const entry = registry.modules.find((e) => e.id === id);
  if (!entry) return <ModuleNotFound />;
  return <ModuleSandbox entry={entry} />;
}

function ModuleSandbox({ entry }: { entry: RegistryEntry }) {
  const state = useModule(entry);
  if (state.status === 'loading')
    return (
      <main className="app-main">
        <p role="status">Chargement du module…</p>
      </main>
    );
  if (state.status === 'error')
    return (
      <main className="app-main">
        <ModuleError title={entry.manifest.title} problems={state.problems} />
      </main>
    );
  return <SandboxView storageId={entry.id} spec={state.def.sandbox ?? EMPTY} entry={entry} />;
}

function SandboxView({
  storageId,
  spec,
  entry,
}: {
  storageId: string;
  spec: SheetSpec;
  entry?: RegistryEntry;
}) {
  const { storage, language, today } = useShell();
  const key = KEYS.sandbox(storageId);
  const make = (restore: boolean): WorkbookStore => {
    const full = withToday(
      { ...spec, rows: Math.max(spec.rows, SANDBOX_ROWS), cols: Math.max(spec.cols, SANDBOX_COLS) },
      today,
    );
    const s = createSheetStore(full, { language, features: ALL_FEATURES });
    if (restore) {
      const saved = storage.get(key);
      if (saved !== undefined && !restoreStore(s, saved)) storage.remove(key);
    }
    return s;
  };
  const [store, setStore] = useState(() => make(true));
  const [confirm, setConfirm] = useState(false);
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const refocus = useRef(false);
  const resetTrigger = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (!refocus.current) return;
    refocus.current = false;
    resetTrigger.current?.focus();
  });

  useEffect(() => store.setLanguage(language), [store, language]);
  useEffect(() => {
    const save = () => {
      timer.current = null;
      storage.set(key, serializeStore(store));
    };
    const unsubscribe = store.subscribeContent(() => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(save, SAVE_DELAY);
    });
    return () => {
      unsubscribe();
      if (timer.current) {
        clearTimeout(timer.current);
        save();
      }
    };
  }, [store, storage, key]);

  const reset = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    storage.remove(key);
    setStore(make(false));
    refocus.current = true;
    setConfirm(false);
  };

  return (
    <main className="app-main sandbox">
      <div className="sandbox-head">
        <h1>
          Bac à sable
          {entry && <span className="sandbox-data">{` · données : « ${entry.manifest.title} »`}</span>}
        </h1>
        <div className="sandbox-actions">
          {confirm ? (
            <Confirm
              question="Tout effacer et repartir des données de départ ?"
              yes="Oui, réinitialiser"
              onYes={reset}
              onNo={() => {
                refocus.current = true;
                setConfirm(false);
              }}
            />
          ) : (
            <button ref={resetTrigger} type="button" onClick={() => setConfirm(true)}>
              ↺ Réinitialiser
            </button>
          )}
          {entry && <a href={href.module(entry.id)}>← Revenir au module</a>}
        </div>
      </div>
      <p className="sandbox-help">Tout est permis ici : ta feuille est enregistrée automatiquement.</p>
      <Spreadsheet store={store} label="Bac à sable" />
    </main>
  );
}
