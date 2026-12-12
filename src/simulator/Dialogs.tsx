/** Filter dropdown and sort dialog of the simulator. */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { colToLetters, type Area } from '../engine/address';
import { BLANK_LABEL } from '../workbook/store';

function Dialog(props: { label: string; onClose: () => void; children: ReactNode }) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(props.onClose);
  useEffect(() => {
    onCloseRef.current = props.onClose;
  }, [props.onClose]);
  useEffect(() => {
    const el = ref.current;
    el?.querySelector<HTMLElement>('input, select, button')?.focus();
    const onKeyDown = (e: globalThis.KeyboardEvent) => {
      if (e.key === 'Escape') {
        e.stopPropagation();
        onCloseRef.current();
        return;
      }
      if (e.key === 'Tab' && el) {
        // Modal: the focus stays inside the dialog
        const items = [...el.querySelectorAll<HTMLElement>('input, select, button')].filter(
          (x) => !(x as HTMLButtonElement).disabled,
        );
        const first = items[0];
        const last = items[items.length - 1];
        if (e.shiftKey && document.activeElement === first) {
          e.preventDefault();
          last?.focus();
        } else if (!e.shiftKey && document.activeElement === last) {
          e.preventDefault();
          first?.focus();
        }
      }
    };
    el?.addEventListener('keydown', onKeyDown);
    return () => el?.removeEventListener('keydown', onKeyDown);
  }, []);
  return (
    <div ref={ref} role="dialog" aria-modal="true" aria-label={props.label} className="xl-dialog">
      {props.children}
    </div>
  );
}

export function FilterDialog(props: {
  column: string;
  values: { label: string; checked: boolean }[];
  sortEnabled: boolean;
  onSort: (order: 'asc' | 'desc') => void;
  onApply: (allowed: string[] | null) => void;
  onClose: () => void;
}) {
  const [checked, setChecked] = useState(
    () => new Set(props.values.filter((v) => v.checked).map((v) => v.label)),
  );
  const all = checked.size === props.values.length;
  const toggle = (label: string) =>
    setChecked((prev) => {
      const next = new Set(prev);
      if (next.has(label)) next.delete(label);
      else next.add(label);
      return next;
    });
  return (
    <Dialog label={`Filtre : colonne ${props.column}`} onClose={props.onClose}>
      <div className="xl-dialog-actions">
        <button type="button" disabled={!props.sortEnabled} onClick={() => props.onSort('asc')}>
          Trier du plus petit au plus grand
        </button>
        <button type="button" disabled={!props.sortEnabled} onClick={() => props.onSort('desc')}>
          Trier du plus grand au plus petit
        </button>
      </div>
      <fieldset className="xl-filter-values">
        <legend>Valeurs affichées</legend>
        <label>
          <input
            type="checkbox"
            checked={all}
            onChange={() => setChecked(all ? new Set() : new Set(props.values.map((v) => v.label)))}
          />
          (Sélectionner tout)
        </label>
        {props.values.map((v) => (
          <label key={v.label} className={v.label === BLANK_LABEL ? 'xl-blank-label' : undefined}>
            <input type="checkbox" checked={checked.has(v.label)} onChange={() => toggle(v.label)} />
            {v.label}
          </label>
        ))}
      </fieldset>
      <div className="xl-dialog-actions">
        <button
          type="button"
          disabled={checked.size === 0}
          onClick={() =>
            props.onApply(all ? null : props.values.filter((v) => checked.has(v.label)).map((v) => v.label))
          }
        >
          OK
        </button>
        <button type="button" onClick={props.onClose}>
          Annuler
        </button>
      </div>
    </Dialog>
  );
}

type SortKey = { col: number; order: 'asc' | 'desc' };

/** Sort dialog: "Sort by" plus optional "Then by" levels, as Excel's "Add Level". */
export function SortDialog(props: {
  area: Area;
  headerGuess: boolean;
  headerNames: string[];
  onSort: (keys: SortKey[], header: boolean) => void;
  onClose: () => void;
}) {
  const [header, setHeader] = useState(props.headerGuess);
  const [levels, setLevels] = useState<SortKey[]>([{ col: 0, order: 'asc' }]);
  const [error, setError] = useState<string | null>(null);
  const width = props.area.right - props.area.left + 1;
  const columns = Array.from({ length: width }, (_, i) =>
    header && props.headerNames[i] ? props.headerNames[i] : `Colonne ${colToLetters(props.area.left + i)}`,
  );
  const update = (i: number, change: Partial<SortKey>) => {
    setError(null);
    setLevels(levels.map((l, j) => (j === i ? { ...l, ...change } : l)));
  };
  const firstUnused = () => columns.findIndex((_, k) => !levels.some((l) => l.col === k));
  const ok = () => {
    // Excel refuses a column used by two levels.
    const twice = levels.find((l, i) => levels.findIndex((m) => m.col === l.col) !== i);
    if (twice)
      setError(
        `La colonne « ${columns[twice.col]} » est triée plusieurs fois selon les valeurs. Supprime le niveau en double et réessaie.`,
      );
    else props.onSort(levels, header);
  };
  return (
    <Dialog label="Trier" onClose={props.onClose}>
      <label>
        <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} />
        Ma plage a des en-têtes
      </label>
      {levels.map((level, i) => (
        <div key={i} className="xl-sort-level">
          <label>
            {i === 0 ? 'Trier par' : 'Puis par'}
            <select value={level.col} onChange={(e) => update(i, { col: Number(e.target.value) })}>
              {columns.map((c, k) => (
                <option key={k} value={k}>
                  {c}
                </option>
              ))}
            </select>
          </label>
          <label>
            Ordre
            <select
              value={level.order}
              onChange={(e) => update(i, { order: e.target.value as 'asc' | 'desc' })}
            >
              <option value="asc">Croissant</option>
              <option value="desc">Décroissant</option>
            </select>
          </label>
        </div>
      ))}
      <div className="xl-dialog-actions">
        <button
          type="button"
          disabled={levels.length >= width}
          onClick={() => {
            setError(null);
            setLevels([...levels, { col: firstUnused(), order: 'asc' }]);
          }}
        >
          Ajouter un niveau
        </button>
        {levels.length > 1 && (
          <button
            type="button"
            onClick={() => {
              setError(null);
              setLevels(levels.slice(0, -1));
            }}
          >
            Supprimer un niveau
          </button>
        )}
      </div>
      {error && (
        <p role="alert" className="xl-dialog-error">
          {error}
        </p>
      )}
      <div className="xl-dialog-actions">
        <button type="button" onClick={ok}>
          OK
        </button>
        <button type="button" onClick={props.onClose}>
          Annuler
        </button>
      </div>
    </Dialog>
  );
}
