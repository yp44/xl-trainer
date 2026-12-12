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

export function SortDialog(props: {
  area: Area;
  headerGuess: boolean;
  headerNames: string[];
  onSort: (col: number, order: 'asc' | 'desc', header: boolean) => void;
  onClose: () => void;
}) {
  const [header, setHeader] = useState(props.headerGuess);
  const [col, setCol] = useState(0);
  const [order, setOrder] = useState<'asc' | 'desc'>('asc');
  const columns = Array.from({ length: props.area.right - props.area.left + 1 }, (_, i) =>
    header && props.headerNames[i] ? props.headerNames[i] : `Colonne ${colToLetters(props.area.left + i)}`,
  );
  return (
    <Dialog label="Trier" onClose={props.onClose}>
      <label>
        <input type="checkbox" checked={header} onChange={(e) => setHeader(e.target.checked)} />
        Ma plage a des en-têtes
      </label>
      <label>
        Trier par
        <select value={col} onChange={(e) => setCol(Number(e.target.value))}>
          {columns.map((c, i) => (
            <option key={i} value={i}>
              {c}
            </option>
          ))}
        </select>
      </label>
      <label>
        Ordre
        <select value={order} onChange={(e) => setOrder(e.target.value as 'asc' | 'desc')}>
          <option value="asc">Croissant</option>
          <option value="desc">Décroissant</option>
        </select>
      </label>
      <div className="xl-dialog-actions">
        <button type="button" onClick={() => props.onSort(col, order, header)}>
          OK
        </button>
        <button type="button" onClick={props.onClose}>
          Annuler
        </button>
      </div>
    </Dialog>
  );
}
