/**
 * Rich text with light tags interpreted in the current function language (docs/MODULE_SDK.md
 * §6.1): {f:=SUM(A1:A3)} {fn:SUMIF} {err:VALUE} {bool:true} {kbd:F4} {cell:F2} {num:2.5}
 * {date:2026-03-12}.
 */
import { Fragment } from 'react';
import { Bool, CellRef, DateValue, Err, Fn, Formula, Kbd, Num } from './content';
import type { ErrorCode } from '../engine/values';

export type RichPart = {
  kind: 'text' | 'f' | 'fn' | 'err' | 'bool' | 'kbd' | 'cell' | 'num' | 'date';
  value: string;
};

const TAGS = new Set(['f', 'fn', 'err', 'bool', 'kbd', 'cell', 'num', 'date']);

/** Splits rich text into parts. Braces are counted so {f:=SUM({1,2})} stays one tag. */
export function parseRichText(text: string): RichPart[] {
  const parts: RichPart[] = [];
  let buf = '';
  const flush = () => {
    if (buf) parts.push({ kind: 'text', value: buf });
    buf = '';
  };
  let i = 0;
  while (i < text.length) {
    const m = text[i] === '{' ? /^\{([a-z]+):/.exec(text.slice(i)) : null;
    if (m && TAGS.has(m[1]!)) {
      let depth = 1;
      let j = i + m[0].length;
      let inString = false;
      for (; j < text.length; j++) {
        const ch = text[j];
        if (ch === '"') inString = !inString;
        else if (!inString && ch === '{') depth++;
        else if (!inString && ch === '}' && --depth === 0) break;
      }
      if (depth === 0) {
        flush();
        parts.push({ kind: m[1] as RichPart['kind'], value: text.slice(i + m[0].length, j) });
        i = j + 1;
        continue;
      }
    }
    buf += text[i];
    i++;
  }
  flush();
  return parts;
}

export function RichText({ text }: { text: string }) {
  return (
    <>
      {parseRichText(text).map((p, i) => (
        <Fragment key={i}>{renderPart(p)}</Fragment>
      ))}
    </>
  );
}

function renderPart(p: RichPart) {
  switch (p.kind) {
    case 'text':
      return p.value;
    case 'f':
      return <Formula f={p.value} />;
    case 'fn':
      return <Fn name={p.value} />;
    case 'err':
      return <Err code={p.value.toUpperCase() as ErrorCode} />;
    case 'bool':
      return <Bool value={p.value.toLowerCase() === 'true'} />;
    case 'kbd':
      return <Kbd>{p.value}</Kbd>;
    case 'cell':
      return <CellRef a={p.value} />;
    case 'num':
      return <Num value={Number(p.value)} />;
    case 'date':
      return <DateValue iso={p.value} />;
  }
}
