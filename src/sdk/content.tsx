/** Content components for explanation steps (docs/MODULE_SDK.md §5). */
import { useEffect, useState, type ReactNode } from 'react';
import { CONVENTIONS } from '../engine/locale/locale';
import type { ErrorCode } from '../engine/values';
import { Spreadsheet } from '../simulator/Spreadsheet';
import type { FeatureFlags } from '../workbook/features';
import { boolName, dateText, errName, fnName, numText, useFormatFormula, useFunctionLanguage } from './hooks';
import { useModuleHost } from './host';
import { createSheetStore, type SheetSpec } from './sheet';

export function Step({ title, children }: { title: string; children?: ReactNode }) {
  return (
    <section className="sdk-step">
      <h2>{title}</h2>
      {children}
    </section>
  );
}

export const P = ({ children }: { children?: ReactNode }) => <p>{children}</p>;
export const Strong = ({ children }: { children?: ReactNode }) => <strong>{children}</strong>;

export function List({ items, ordered }: { items: ReactNode[]; ordered?: boolean }) {
  const Tag = ordered ? 'ol' : 'ul';
  return (
    <Tag>
      {items.map((it, i) => (
        <li key={i}>{it}</li>
      ))}
    </Tag>
  );
}

/** A canonical formula shown in the current language. */
export function Formula({ f }: { f: string }) {
  const format = useFormatFormula();
  return <code className="sdk-formula">{format(f)}</code>;
}

export function Fn({ name }: { name: string }) {
  return <code className="sdk-fn">{fnName(name, useFunctionLanguage())}</code>;
}

export function Bool({ value = false }: { value?: boolean }) {
  return <code className="sdk-bool">{boolName(value, useFunctionLanguage())}</code>;
}

export function Err({ code }: { code: ErrorCode }) {
  return <code className="sdk-err">{errName(code, useFunctionLanguage())}</code>;
}

export function Num({ value }: { value: number }) {
  return <span className="sdk-num">{numText(value, useFunctionLanguage())}</span>;
}

/** A date as the student types it in the current language: <DateValue iso="2026-03-12" />. */
export function DateValue({ iso }: { iso: string }) {
  return <span className="sdk-num">{dateText(iso, useFunctionLanguage())}</span>;
}

export function Sep() {
  return <code className="sdk-sep">{CONVENTIONS[useFunctionLanguage()].argSeparator}</code>;
}

export const Kbd = ({ children }: { children?: ReactNode }) => <kbd className="sdk-kbd">{children}</kbd>;

const CALLOUT_LABELS = { astuce: 'Astuce', attention: 'Attention', excel: 'Dans Excel' } as const;

export function Callout({ type, children }: { type: keyof typeof CALLOUT_LABELS; children?: ReactNode }) {
  return (
    <aside role="note" className={`sdk-callout sdk-callout-${type}`}>
      <strong className="sdk-callout-label">{CALLOUT_LABELS[type]}</strong> {children}
    </aside>
  );
}

/** A cell reference. When the shell supports it, clicking highlights the cell in the simulator. */
export function CellRef({ a }: { a: string }) {
  const host = useModuleHost();
  if (!host.highlightCell) return <code className="sdk-cell">{a}</code>;
  return (
    <button type="button" className="sdk-cell sdk-link" onClick={() => host.highlightCell?.(a)}>
      {a}
    </button>
  );
}

export function OpenSandbox() {
  const host = useModuleHost();
  if (!host.openSandbox) return null;
  return (
    <button type="button" className="sdk-button" onClick={host.openSandbox}>
      Essayer dans le bac à sable
    </button>
  );
}

const READ_ONLY: FeatureFlags = {
  edit: false,
  formulas: false,
  fillHandle: false,
  copyPaste: false,
  autosum: false,
  autocomplete: false,
};

/** A small embedded sheet, read-only unless `interactive`. */
export function DemoSheet({
  spec,
  interactive = false,
  highlight,
  label = 'Feuille de démonstration',
}: {
  spec: SheetSpec;
  interactive?: boolean;
  highlight?: string;
  label?: string;
}) {
  const lang = useFunctionLanguage();
  const [store] = useState(() => {
    const s = createSheetStore(spec, { language: lang, ...(interactive ? {} : { features: READ_ONLY }) });
    if (highlight) s.goTo(highlight);
    return s;
  });
  useEffect(() => store.setLanguage(lang), [store, lang]);
  return <Spreadsheet store={store} label={label} />;
}

/**
 * A function's syntax in both languages, side by side, the current language first:
 * <Syntax fr="SOMME(nombre1; [nombre2]; …)" en="SUM(number1, [number2], …)" />.
 */
export function Syntax({ fr, en }: { fr: string; en: string }) {
  const lang = useFunctionLanguage();
  const rows: [string, string][] = [
    ['Fonctions en français', fr],
    ['Fonctions en anglais', en],
  ];
  if (lang === 'en') rows.reverse();
  return (
    <dl className="sdk-syntax">
      {rows.map(([label, text]) => (
        <div key={label}>
          <dt>{label}</dt>
          <dd>
            <code>{text}</code>
          </dd>
        </div>
      ))}
    </dl>
  );
}
