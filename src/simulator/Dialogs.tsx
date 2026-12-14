/** Filter dropdown and sort dialog of the simulator. */
import {
  useEffect,
  useId,
  useRef,
  useState,
  type KeyboardEvent,
  type ReactNode,
  type RefObject,
} from 'react';
import { colToLetters, type Area } from '../engine/address';
import { BLANK_LABEL } from '../workbook/store';
import { AGG_NAMES, PIVOT_AGGS, type PivotAgg, type PivotItem } from '../workbook/pivot';
import { CF_KINDS, CF_STYLE_IDS, CF_STYLES, type CfKind, type CfStyleId } from '../workbook/conditional';
import { DV_KINDS, DV_OPERATORS, type DvInput, type DvKind, type DvOperator } from '../workbook/validation';

export function Dialog(props: {
  label: string;
  onClose: () => void;
  children: ReactNode;
  /** Element focused on opening (default: the first field or button). */
  focus?: string;
}) {
  const focusRef = useRef(props.focus);
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(props.onClose);
  useEffect(() => {
    onCloseRef.current = props.onClose;
  }, [props.onClose]);
  useEffect(() => {
    const el = ref.current;
    el?.querySelector<HTMLElement>(focusRef.current ?? 'input, select, button')?.focus();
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
    // On the document, so that the keys still work when the focused element disappears
    // (a deleted row): the dialog is modal.
    document.addEventListener('keydown', onKeyDown, true);
    return () => document.removeEventListener('keydown', onKeyDown, true);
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

export interface MenuItem {
  label: string;
  onSelect: () => void;
}

/** Command menu (toolbar menu button or context menu): arrows move, Enter runs, Escape closes. */
export function CommandMenu(props: {
  label: string;
  items: MenuItem[];
  onClose: () => void;
  position?: { x: number; y: number };
  /** The button that opened the menu: a click on it toggles the menu, it does not reopen it. */
  anchor?: RefObject<HTMLElement | null>;
}) {
  const ref = useRef<HTMLDivElement>(null);
  const onCloseRef = useRef(props.onClose);
  const anchorRef = useRef(props.anchor);
  useEffect(() => {
    onCloseRef.current = props.onClose;
    anchorRef.current = props.anchor;
  }, [props.onClose, props.anchor]);
  useEffect(() => {
    ref.current?.querySelector<HTMLElement>('[role="menuitem"]')?.focus();
    const away = (e: globalThis.MouseEvent) => {
      const t = e.target as Node;
      if (!ref.current?.contains(t) && !anchorRef.current?.current?.contains(t)) onCloseRef.current();
    };
    window.addEventListener('mousedown', away);
    return () => window.removeEventListener('mousedown', away);
  }, []);
  const onKeyDown = (e: KeyboardEvent) => {
    const items = [...(ref.current?.querySelectorAll<HTMLElement>('[role="menuitem"]') ?? [])];
    const i = items.indexOf(document.activeElement as HTMLElement);
    if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
      e.preventDefault();
      const d = e.key === 'ArrowDown' ? 1 : -1;
      items[(i + d + items.length) % items.length]?.focus();
    } else if (e.key === 'Home' || e.key === 'End') {
      e.preventDefault();
      items[e.key === 'Home' ? 0 : items.length - 1]?.focus();
    } else if (e.key === 'Escape' || e.key === 'Tab') {
      e.preventDefault();
      e.stopPropagation();
      props.onClose();
    }
  };
  const style = props.position
    ? { position: 'fixed' as const, left: props.position.x, top: props.position.y }
    : {};
  return (
    <div
      ref={ref}
      role="menu"
      tabIndex={-1}
      aria-label={props.label}
      className="xl-menu"
      style={style}
      onKeyDown={onKeyDown}
    >
      {props.items.map((it) => (
        <button key={it.label} type="button" role="menuitem" tabIndex={-1} onClick={it.onSelect}>
          {it.label}
        </button>
      ))}
    </div>
  );
}

/** Accueil > Format > Largeur de colonne : width in pixels. */
export function WidthDialog(props: {
  columns: string;
  width: number;
  onApply: (px: number) => void;
  onClose: () => void;
}) {
  const [text, setText] = useState(String(props.width));
  const n = Number(text);
  const valid = text.trim() !== '' && Number.isInteger(n) && n >= 0 && n <= 1000;
  return (
    <Dialog label={`Largeur de colonne : ${props.columns}`} onClose={props.onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          if (valid) props.onApply(n);
        }}
      >
        <label>
          Largeur en pixels (0 masque la colonne){' '}
          <input type="number" min={0} max={1000} value={text} onChange={(e) => setText(e.target.value)} />
        </label>
        <div className="xl-dialog-actions">
          <button type="submit" disabled={!valid}>
            OK
          </button>
          <button type="button" onClick={props.onClose}>
            Annuler
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Moves a sheet before another one, or to the end (the copy option of Excel is not offered). */
export function MoveSheetDialog(props: {
  sheet: string;
  sheets: string[];
  onMove: (index: number) => void;
  onClose: () => void;
}) {
  const others = props.sheets.filter((s) => s !== props.sheet);
  const [before, setBefore] = useState(others[0] ?? '');
  return (
    <Dialog label={`Déplacer la feuille ${props.sheet}`} onClose={props.onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          props.onMove(before === '' ? others.length : others.indexOf(before));
        }}
      >
        <label>
          Avant la feuille :{' '}
          <select value={before} onChange={(e) => setBefore(e.target.value)}>
            {others.map((s) => (
              <option key={s} value={s}>
                {s}
              </option>
            ))}
            <option value="">(en dernier)</option>
          </select>
        </label>
        <div className="xl-dialog-actions">
          <button type="submit">OK</button>
          <button type="button" onClick={props.onClose}>
            Annuler
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Formules > Gestionnaire de noms (Ctrl+F3): list, add and delete workbook-level names. */
export function NameManagerDialog(props: {
  names: { name: string; refersTo: string }[];
  selection: string;
  onAdd: (name: string, refersTo: string) => string | null;
  onDelete: (name: string) => string | null;
  onClose: () => void;
}) {
  const [name, setName] = useState('');
  const [refersTo, setRefersTo] = useState(props.selection);
  const [error, setError] = useState('');
  const [confirm, setConfirm] = useState<string | null>(null);
  const nameInput = useRef<HTMLInputElement>(null);
  const confirmButton = useRef<HTMLButtonElement>(null);
  useEffect(() => {
    if (confirm) confirmButton.current?.focus();
  }, [confirm]);
  const done = () => {
    setConfirm(null);
    nameInput.current?.focus();
  };
  return (
    <Dialog label="Gestionnaire de noms" onClose={props.onClose} focus="input">
      {props.names.length === 0 ? (
        <p>Aucun nom défini.</p>
      ) : (
        <table className="xl-names">
          <thead>
            <tr>
              <th scope="col">Nom</th>
              <th scope="col">Fait référence à</th>
              <th scope="col">Portée</th>
              <th scope="col">
                <span className="xl-visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {props.names.map((n) => (
              <tr key={n.name}>
                <td>{n.name}</td>
                <td>{n.refersTo}</td>
                <td>Classeur</td>
                <td>
                  {confirm === n.name ? (
                    <span role="group" aria-label={`Voulez-vous vraiment supprimer le nom ${n.name} ?`}>
                      Supprimer {n.name} ?{' '}
                      <button
                        ref={confirmButton}
                        type="button"
                        onClick={() => {
                          setError(props.onDelete(n.name) ?? '');
                          done();
                        }}
                      >
                        OK
                      </button>{' '}
                      <button type="button" onClick={done}>
                        Annuler
                      </button>
                    </span>
                  ) : (
                    <button
                      type="button"
                      aria-label={`Supprimer le nom ${n.name}`}
                      onClick={() => setConfirm(n.name)}
                    >
                      Supprimer
                    </button>
                  )}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <form
        className="xl-name-form"
        onSubmit={(e) => {
          e.preventDefault();
          const err = props.onAdd(name.trim(), refersTo);
          setError(err ?? '');
          if (!err) setName('');
        }}
      >
        <fieldset>
          <legend>Nouveau nom</legend>
          <label>
            Nom{' '}
            <input
              ref={nameInput}
              value={name}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'xl-names-error' : undefined}
              onChange={(e) => setName(e.target.value)}
            />
          </label>
          <label>
            Fait référence à{' '}
            <input
              value={refersTo}
              aria-invalid={error ? true : undefined}
              aria-describedby={error ? 'xl-names-error' : undefined}
              onChange={(e) => setRefersTo(e.target.value)}
            />
          </label>
          <button type="submit">Ajouter</button>
        </fieldset>
      </form>
      {error && (
        <p id="xl-names-error" role="alert" className="xl-dialog-error">
          {error}
        </p>
      )}
      <div className="xl-dialog-actions">
        <button type="button" onClick={props.onClose}>
          Fermer
        </button>
      </div>
    </Dialog>
  );
}

const CF_PROMPTS: Record<CfKind, string> = {
  greaterThan: 'Appliquer une mise en forme aux cellules qui sont SUPÉRIEURES À :',
  lessThan: 'Appliquer une mise en forme aux cellules qui sont INFÉRIEURES À :',
  between: 'Appliquer une mise en forme aux cellules qui se situent ENTRE :',
  equal: 'Appliquer une mise en forme aux cellules qui sont ÉGALES À :',
  textContains: 'Appliquer une mise en forme aux cellules qui contiennent le texte :',
  formula: 'Appliquer une mise en forme aux valeurs pour lesquelles cette formule est vraie :',
};

/** One highlight rule (Excel: Accueil > Mise en forme conditionnelle > Règles de mise en surbrillance). */
export function ConditionalRuleDialog(props: {
  kind: CfKind;
  range: string;
  onApply: (values: string[], style: CfStyleId) => string | null;
  onClose: () => void;
}) {
  const two = props.kind === 'between';
  const [values, setValues] = useState(['', '']);
  const [style, setStyle] = useState<CfStyleId>('rougeClair');
  const [error, setError] = useState('');
  const uid = useId();
  const promptId = `${uid}-prompt`;
  const errorId = `${uid}-error`;
  const title = CF_KINDS.find((k) => k.kind === props.kind)!.label.replace('…', '');
  const field = (i: number, label: string) => (
    <input
      aria-label={label}
      value={values[i]}
      spellCheck={false}
      autoComplete="off"
      aria-invalid={error ? true : undefined}
      aria-describedby={error ? `${promptId} ${errorId}` : promptId}
      onChange={(e) => setValues((v) => v.map((x, j) => (j === i ? e.target.value : x)))}
    />
  );
  return (
    <Dialog label={`${title} (${props.range})`} onClose={props.onClose}>
      <form
        onSubmit={(e) => {
          e.preventDefault();
          const err = props.onApply(two ? values : [values[0]!], style);
          setError(err ?? '');
        }}
      >
        <p id={promptId}>{CF_PROMPTS[props.kind]}</p>
        <div className="xl-cf-values">
          {field(0, two ? 'Valeur minimale' : props.kind === 'formula' ? 'Formule' : 'Valeur')}
          {two && (
            <>
              {' et '}
              {field(1, 'Valeur maximale')}
            </>
          )}
        </div>
        <label>
          avec{' '}
          <select value={style} onChange={(e) => setStyle(e.target.value as CfStyleId)}>
            {CF_STYLE_IDS.map((id) => (
              <option key={id} value={id}>
                {CF_STYLES[id].label}
              </option>
            ))}
          </select>
        </label>
        {error && (
          <p id={errorId} role="alert" className="xl-dialog-error">
            {error}
          </p>
        )}
        <div className="xl-dialog-actions">
          <button type="submit">OK</button>
          <button type="button" onClick={props.onClose}>
            Annuler
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** Rules manager of the sheet shown: priority order, delete (Excel: Gérer les règles…). */
export function ConditionalRulesDialog(props: {
  rules: { rule: string; format: string; appliesTo: string }[];
  onMove: (index: number, delta: -1 | 1) => void;
  onDelete: (index: number) => void;
  onClose: () => void;
}) {
  const n = props.rules.length;
  const closeRef = useRef<HTMLButtonElement>(null);
  const tableRef = useRef<HTMLTableElement>(null);
  const [announce, setAnnounce] = useState('');
  const move = (i: number, d: -1 | 1) => {
    props.onMove(i, d);
    const to = i + d;
    setAnnounce(`Règle déplacée en position ${to + 1} sur ${n}.`);
    // The focus follows the rule that moved: same arrow, or the other one at either end
    const same = d < 0 ? to > 0 : to < n - 1;
    const label = `${d < 0 === same ? 'Monter' : 'Descendre'} la règle ${to + 1}`;
    requestAnimationFrame(() =>
      tableRef.current?.querySelector<HTMLButtonElement>(`button[aria-label="${label}"]`)?.focus(),
    );
  };
  return (
    <Dialog label="Gestionnaire des règles de mise en forme conditionnelle" onClose={props.onClose}>
      {n === 0 ? (
        <p>Aucune règle sur cette feuille.</p>
      ) : (
        <table ref={tableRef} className="xl-names">
          <caption className="xl-visually-hidden">
            Règles, de la plus prioritaire à la moins prioritaire
          </caption>
          <thead>
            <tr>
              <th scope="col">Règle (dans l’ordre de priorité)</th>
              <th scope="col">Mise en forme</th>
              <th scope="col">S’applique à</th>
              <th scope="col">
                <span className="xl-visually-hidden">Actions</span>
              </th>
            </tr>
          </thead>
          <tbody>
            {props.rules.map((r, i) => (
              <tr key={i}>
                <td>{r.rule}</td>
                <td>{r.format}</td>
                <td>{r.appliesTo}</td>
                <td>
                  <button
                    type="button"
                    aria-label={`Monter la règle ${i + 1}`}
                    disabled={i === 0}
                    onClick={() => move(i, -1)}
                  >
                    ▲
                  </button>{' '}
                  <button
                    type="button"
                    aria-label={`Descendre la règle ${i + 1}`}
                    disabled={i === n - 1}
                    onClick={() => move(i, 1)}
                  >
                    ▼
                  </button>{' '}
                  <button
                    type="button"
                    aria-label={`Supprimer la règle ${i + 1}`}
                    onClick={() => {
                      props.onDelete(i);
                      closeRef.current?.focus();
                    }}
                  >
                    Supprimer
                  </button>
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p role="status" className="xl-visually-hidden">
        {announce}
      </p>
      <div className="xl-dialog-actions">
        <button ref={closeRef} type="button" onClick={props.onClose}>
          Fermer
        </button>
      </div>
    </Dialog>
  );
}

/** Données > Validation des données : Options, Message de saisie, Alerte d'erreur (style Arrêt). */
export function ValidationDialog(props: {
  range: string;
  initial: (DvInput & { values: string[]; source: string }) | undefined;
  /** The selection mixes cells without a rule (partial) or different rules (mixed). */
  mix?: 'none' | 'same' | 'partial' | 'mixed';
  onApply: (input: DvInput) => string | null;
  onClear: () => void;
  onClose: () => void;
}) {
  const init = props.initial;
  const [kind, setKind] = useState<DvKind | 'any'>(init?.kind ?? 'any');
  const [operator, setOperator] = useState<DvOperator>(init?.operator ?? 'between');
  const [v1, setV1] = useState(init?.values[0] ?? '');
  const [v2, setV2] = useState(init?.values[1] ?? '');
  const [source, setSource] = useState(init?.source ?? '');
  const [dropdown, setDropdown] = useState(init?.dropdown ?? true);
  const [inTitle, setInTitle] = useState(init?.input?.title ?? '');
  const [inText, setInText] = useState(init?.input?.text ?? '');
  const [errTitle, setErrTitle] = useState(init?.error?.title ?? '');
  const [errText, setErrText] = useState(init?.error?.text ?? '');
  const [error, setError] = useState('');
  const uid = useId();
  const errorId = `${uid}-error`;
  const two = DV_OPERATORS.find((o) => o.op === operator)!.operands === 2;
  const invalid = error ? { 'aria-invalid': true, 'aria-describedby': errorId } : {};
  const label = (t: string) =>
    kind === 'date'
      ? t.replace('Minimum', 'Date de début').replace('Maximum', 'Date de fin').replace('Valeur', 'Date')
      : t;
  return (
    <Dialog label={`Validation des données (${props.range})`} onClose={props.onClose}>
      <form
        className="xl-dv-form"
        onSubmit={(e) => {
          e.preventDefault();
          if (kind === 'any') {
            props.onClear();
            return;
          }
          const err = props.onApply({
            kind,
            operator,
            values: two ? [v1, v2] : [v1],
            source,
            dropdown,
            input: { title: inTitle, text: inText },
            error: { title: errTitle, text: errText },
          });
          setError(err ?? '');
        }}
      >
        {props.mix === 'mixed' && (
          <p className="xl-dialog-note">
            La sélection contient plusieurs types de validation : OK remplace les paramètres actuels.
          </p>
        )}
        {props.mix === 'partial' && (
          <p className="xl-dialog-note">
            La sélection contient des cellules sans validation : OK étend ces paramètres à toute la sélection.
          </p>
        )}
        <fieldset>
          <legend>Options</legend>
          <label>
            Autoriser{' '}
            <select value={kind} onChange={(e) => setKind(e.target.value as DvKind | 'any')}>
              <option value="any">Tout</option>
              {DV_KINDS.map((k) => (
                <option key={k.kind} value={k.kind}>
                  {k.label}
                </option>
              ))}
            </select>
          </label>
          {kind === 'list' && (
            <>
              <label>
                Source <input value={source} onChange={(e) => setSource(e.target.value)} {...invalid} />
              </label>
              <label>
                <input type="checkbox" checked={dropdown} onChange={(e) => setDropdown(e.target.checked)} />{' '}
                Liste déroulante dans la cellule
              </label>
            </>
          )}
          {kind !== 'list' && kind !== 'any' && (
            <>
              <label>
                Données{' '}
                <select value={operator} onChange={(e) => setOperator(e.target.value as DvOperator)}>
                  {DV_OPERATORS.map((o) => (
                    <option key={o.op} value={o.op}>
                      {o.label}
                    </option>
                  ))}
                </select>
              </label>
              <label>
                {label(two ? 'Minimum' : 'Valeur')}{' '}
                <input value={v1} onChange={(e) => setV1(e.target.value)} {...invalid} />
              </label>
              {two && (
                <label>
                  {label('Maximum')} <input value={v2} onChange={(e) => setV2(e.target.value)} {...invalid} />
                </label>
              )}
            </>
          )}
        </fieldset>
        {kind !== 'any' && (
          <>
            <fieldset>
              <legend>Message de saisie (quand la cellule est sélectionnée)</legend>
              <label>
                Titre <input value={inTitle} onChange={(e) => setInTitle(e.target.value)} />
              </label>
              <label>
                Message de saisie <textarea value={inText} onChange={(e) => setInText(e.target.value)} />
              </label>
            </fieldset>
            <fieldset>
              <legend>Alerte d’erreur (style : Arrêt)</legend>
              <label>
                Titre de l’alerte <input value={errTitle} onChange={(e) => setErrTitle(e.target.value)} />
              </label>
              <label>
                Message d’erreur <textarea value={errText} onChange={(e) => setErrText(e.target.value)} />
              </label>
            </fieldset>
          </>
        )}
        {error && (
          <p id={errorId} role="alert" className="xl-dialog-error">
            {error}
          </p>
        )}
        <div className="xl-dialog-actions">
          <button
            type="button"
            onClick={() => {
              // As in Excel: the fields go back to « Tout »; nothing changes before OK
              setKind('any');
              setOperator('between');
              setV1('');
              setV2('');
              setSource('');
              setDropdown(true);
              setInTitle('');
              setInText('');
              setErrTitle('');
              setErrText('');
              setError('');
            }}
          >
            Effacer tout
          </button>
          <button type="submit">OK</button>
          <button type="button" onClick={props.onClose}>
            Annuler
          </button>
        </div>
      </form>
    </Dialog>
  );
}

/** In-cell dropdown of a list validation: arrows move, Enter or a click enters, Escape closes. */
export function ListDropdown(props: {
  cell: string;
  items: string[];
  /** The cell's value as displayed: highlighted when it is in the list. */
  current?: string;
  onPick: (item: string) => void;
  onClose: () => void;
}) {
  const ref = useRef<HTMLUListElement>(null);
  const [index, setIndex] = useState(() => Math.max(0, props.items.indexOf(props.current ?? '')));
  const uid = useId();
  const last = props.items.length - 1;
  useEffect(() => {
    ref.current?.focus();
  }, []);
  return (
    <ul
      ref={ref}
      role="listbox"
      tabIndex={-1}
      aria-label={`Liste de validation de ${props.cell}`}
      aria-activedescendant={last >= 0 ? `${uid}-${index}` : undefined}
      className="xl-dv-list"
      onKeyDown={(e) => {
        if (e.key === 'ArrowDown' || e.key === 'ArrowUp') {
          e.preventDefault();
          const d = e.key === 'ArrowDown' ? 1 : -1;
          setIndex((i) => Math.max(0, Math.min(last, i + d)));
        } else if (e.key === 'Home' || e.key === 'End') {
          e.preventDefault();
          setIndex(e.key === 'Home' ? 0 : Math.max(0, last));
        } else if (e.key === 'Enter') {
          e.preventDefault();
          const item = props.items[index];
          if (item !== undefined) props.onPick(item);
        } else if (e.key === 'Escape' || e.key === 'Tab') {
          e.preventDefault();
          e.stopPropagation();
          props.onClose();
        }
      }}
      onBlur={props.onClose}
    >
      {props.items.map((item, i) => (
        <li
          key={i}
          id={`${uid}-${i}`}
          role="option"
          aria-selected={i === index}
          onMouseDown={(e) => {
            e.preventDefault();
            props.onPick(item);
          }}
        >
          {item}
        </li>
      ))}
    </ul>
  );
}

/** Insertion > Tableau (Accueil > Mettre sous forme de tableau): range and headers. */
export function TableDialog(props: {
  range: string;
  onApply: (range: string, headers: boolean) => string | null;
  onClose: () => void;
}) {
  const [range, setRange] = useState(props.range);
  const [headers, setHeaders] = useState(true);
  const [error, setError] = useState('');
  const uid = useId();
  const errorId = `${uid}-error`;
  return (
    <Dialog label="Créer un tableau" onClose={props.onClose}>
      <form
        className="xl-dv-form"
        onSubmit={(e) => {
          e.preventDefault();
          setError(props.onApply(range, headers) ?? '');
        }}
      >
        <label>
          Où se trouvent les données de votre tableau ?{' '}
          <input
            value={range}
            onChange={(e) => setRange(e.target.value)}
            {...(error ? { 'aria-invalid': true, 'aria-describedby': errorId } : {})}
          />
        </label>
        <label>
          <input type="checkbox" checked={headers} onChange={(e) => setHeaders(e.target.checked)} /> Mon
          tableau comporte des en-têtes
        </label>
        {error && (
          <p id={errorId} role="alert" className="xl-dialog-error">
            {error}
          </p>
        )}
        <div className="xl-dialog-actions">
          <button type="submit">OK</button>
          <button type="button" onClick={props.onClose}>
            Annuler
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export interface PivotValueSlot {
  field: string;
  agg: PivotAgg;
  show: '' | 'percentOfTotal';
}

export interface PivotDialogValue {
  source: string;
  dest: string;
  rows: [string, string];
  cols: string;
  filter: string;
  values: [PivotValueSlot, PivotValueSlot, PivotValueSlot];
}

export const emptyValueSlot = (): PivotValueSlot => ({ field: '', agg: 'sum', show: '' });

/**
 * « Créer un tableau croisé dynamique » and, for an existing one, its fields. The field list of
 * Excel (check boxes, areas to drag to) is reduced to lists per area: two row fields, one column
 * field, one report filter, three value fields.
 */
export function PivotDialog(props: {
  initial: PivotDialogValue;
  /** Editing an existing PivotTable: source and location are fixed. */
  existing: boolean;
  fieldsOf: (source: string) => string[];
  onApply: (v: PivotDialogValue) => string | null;
  onClose: () => void;
}) {
  const [v, setV] = useState(props.initial);
  const [error, setError] = useState('');
  const uid = useId();
  const errorId = `${uid}-error`;
  const fields = props.fieldsOf(v.source);
  const set = (patch: Partial<PivotDialogValue>) => setV((x) => ({ ...x, ...patch }));
  const options = (none: boolean) => (
    <>
      {none ? <option value="">(aucun)</option> : <option value="">Choisir un champ</option>}
      {fields.map((f) => (
        <option key={f} value={f}>
          {f}
        </option>
      ))}
    </>
  );
  const setValue = (i: number, patch: Partial<PivotValueSlot>) =>
    setV((x) => {
      const values = [...x.values] as PivotDialogValue['values'];
      values[i] = { ...values[i]!, ...patch };
      return { ...x, values };
    });
  return (
    <Dialog
      label={props.existing ? 'Champs de tableau croisé dynamique' : 'Créer un tableau croisé dynamique'}
      onClose={props.onClose}
    >
      <form
        className="xl-dv-form"
        onSubmit={(e) => {
          e.preventDefault();
          setError(props.onApply(v) ?? '');
        }}
      >
        {!props.existing && (
          <>
            <label>
              Tableau/Plage :{' '}
              <input
                value={v.source}
                onChange={(e) => set({ source: e.target.value })}
                {...(error ? { 'aria-invalid': true, 'aria-describedby': errorId } : {})}
              />
            </label>
            <label>
              Emplacement (feuille de calcul existante) :{' '}
              <input value={v.dest} onChange={(e) => set({ dest: e.target.value })} />
            </label>
          </>
        )}
        <label>
          Lignes :{' '}
          <select value={v.rows[0]} onChange={(e) => set({ rows: [e.target.value, v.rows[1]] })}>
            {options(false)}
          </select>
        </label>
        <label>
          Lignes, second champ :{' '}
          <select value={v.rows[1]} onChange={(e) => set({ rows: [v.rows[0], e.target.value] })}>
            {options(true)}
          </select>
        </label>
        <label>
          Colonnes :{' '}
          <select value={v.cols} onChange={(e) => set({ cols: e.target.value })}>
            {options(true)}
          </select>
        </label>
        <label>
          Filtres :{' '}
          <select value={v.filter} onChange={(e) => set({ filter: e.target.value })}>
            {options(true)}
          </select>
        </label>
        {v.values.map((slot, i) => (
          <fieldset key={i} className="xl-pivot-value">
            <legend>{`Valeur ${i + 1}`}</legend>
            <label>
              {i === 0 ? 'Valeurs :' : `Valeur ${i + 1} :`}{' '}
              <select value={slot.field} onChange={(e) => setValue(i, { field: e.target.value })}>
                {options(i > 0)}
              </select>
            </label>
            <label>
              {i === 0 ? 'Synthèse des valeurs par :' : `Synthèse de la valeur ${i + 1} par :`}{' '}
              <select value={slot.agg} onChange={(e) => setValue(i, { agg: e.target.value as PivotAgg })}>
                {PIVOT_AGGS.map((a) => (
                  <option key={a} value={a}>
                    {AGG_NAMES[a]}
                  </option>
                ))}
              </select>
            </label>
            <label>
              {i === 0 ? 'Afficher les valeurs :' : `Afficher la valeur ${i + 1} :`}{' '}
              <select
                value={slot.show}
                onChange={(e) => setValue(i, { show: e.target.value as PivotValueSlot['show'] })}
              >
                <option value="">Aucun calcul</option>
                <option value="percentOfTotal">% du total général</option>
              </select>
            </label>
          </fieldset>
        ))}
        {error && (
          <p id={errorId} role="alert" className="xl-dialog-error">
            {error}
          </p>
        )}
        <div className="xl-dialog-actions">
          <button type="submit">OK</button>
          <button type="button" onClick={props.onClose}>
            Annuler
          </button>
        </div>
      </form>
    </Dialog>
  );
}

export interface PivotFilterField {
  field: string;
  /** Report filter, or a row or column field (which can also be sorted). */
  area: 'filter' | 'axis';
  items: PivotItem[];
  /** The items as the grid shows them. */
  labels: string[];
}

export interface PivotFilterValue {
  /** Checked items, per field. */
  shown: Record<string, PivotItem[]>;
  /** Sort of the row and column fields: 'asc', 'desc', or 'asc:0' (by the first value field). */
  sort: Record<string, string>;
}

/**
 * The filter buttons of the PivotTable (Étiquettes de lignes, the report filter) gathered in one
 * dialog: items to show, and the order of the row and column fields.
 */
export function PivotFilterDialog(props: {
  fields: PivotFilterField[];
  /** Captions of the value fields, for « trier par ». */
  values: string[];
  initial: PivotFilterValue;
  onApply: (v: PivotFilterValue) => string | null;
  onClose: () => void;
}) {
  const [v, setV] = useState(props.initial);
  const [error, setError] = useState('');
  const errorId = `${useId()}-error`;
  const toggle = (field: string, items: PivotItem[], item: PivotItem | null, on: boolean) =>
    setV((x) => {
      const cur = x.shown[field] ?? [];
      const next =
        item === null ? (on ? [...items] : []) : on ? [...cur, item] : cur.filter((i) => i !== item);
      return { ...x, shown: { ...x.shown, [field]: items.filter((i) => next.includes(i)) } };
    });
  return (
    <Dialog label="Filtres et tri du tableau croisé dynamique" onClose={props.onClose}>
      <form
        className="xl-dv-form"
        onSubmit={(e) => {
          e.preventDefault();
          setError(props.onApply(v) ?? '');
        }}
      >
        {props.fields.map((f) => {
          const shown = v.shown[f.field] ?? [];
          return (
            <fieldset
              key={f.field}
              className="xl-pivot-filter-field"
              {...(error ? { 'aria-describedby': errorId } : {})}
            >
              <legend>{f.area === 'filter' ? `${f.field} (filtre du rapport)` : f.field}</legend>
              <label>
                <input
                  type="checkbox"
                  checked={shown.length === f.items.length}
                  ref={(el) => {
                    if (el) el.indeterminate = shown.length > 0 && shown.length < f.items.length;
                  }}
                  onChange={(e) => toggle(f.field, f.items, null, e.target.checked)}
                />{' '}
                (Sélectionner tout)
              </label>
              <div className="xl-pivot-filter-list">
                {f.items.map((it, i) => (
                  <label key={`${typeof it}:${it}`}>
                    <input
                      type="checkbox"
                      checked={shown.includes(it)}
                      onChange={(e) => toggle(f.field, f.items, it, e.target.checked)}
                    />{' '}
                    {f.labels[i]}
                  </label>
                ))}
              </div>
              {f.area === 'axis' && (
                <label>
                  Trier {f.field} :{' '}
                  <select
                    value={v.sort[f.field] ?? 'asc'}
                    onChange={(e) => setV((x) => ({ ...x, sort: { ...x.sort, [f.field]: e.target.value } }))}
                  >
                    <option value="asc">Croissant (A à Z)</option>
                    <option value="desc">Décroissant (Z à A)</option>
                    {props.values.flatMap((caption, i) => [
                      <option key={`a${i}`} value={`asc:${i}`}>
                        Croissant par {caption}
                      </option>,
                      <option key={`d${i}`} value={`desc:${i}`}>
                        Décroissant par {caption}
                      </option>,
                    ])}
                  </select>
                </label>
              )}
            </fieldset>
          );
        })}
        {error && (
          <p id={errorId} role="alert" className="xl-dialog-error">
            {error}
          </p>
        )}
        <div className="xl-dialog-actions">
          <button type="submit">OK</button>
          <button type="button" onClick={props.onClose}>
            Annuler
          </button>
        </div>
      </form>
    </Dialog>
  );
}
