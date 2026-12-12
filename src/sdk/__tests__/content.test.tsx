// @vitest-environment jsdom
/** Content components and rich text follow the function language (docs/MODULE_SDK.md §5). */
import { describe, expect, test } from 'vitest';
import { render, screen } from '@testing-library/react';
import { FunctionLanguageProvider } from '../i18n';
import { parseRichText, RichText } from '../richText';
import { Bool, Callout, Err, Fn, Formula, Kbd, Num, Sep, Step } from '../content';
import { fnName } from '../hooks';
import type { ReactNode } from 'react';

const inLang = (lang: 'fr' | 'en', node: ReactNode) =>
  render(<FunctionLanguageProvider language={lang}>{node}</FunctionLanguageProvider>);

describe('parseRichText', () => {
  test('tags and plain text', () => {
    expect(parseRichText('En {cell:F2}, utilise {fn:SUMIF} : {f:=SUMIF(A1:A3,">5")}.')).toEqual([
      { kind: 'text', value: 'En ' },
      { kind: 'cell', value: 'F2' },
      { kind: 'text', value: ', utilise ' },
      { kind: 'fn', value: 'SUMIF' },
      { kind: 'text', value: ' : ' },
      { kind: 'f', value: '=SUMIF(A1:A3,">5")' },
      { kind: 'text', value: '.' },
    ]);
  });
  test('braces inside a formula', () => {
    expect(parseRichText('{f:=SUM({1,2})}')).toEqual([{ kind: 'f', value: '=SUM({1,2})' }]);
  });
  test('unknown tags stay text', () => {
    expect(parseRichText('{x:1}')).toEqual([{ kind: 'text', value: '{x:1}' }]);
  });
});

describe('components', () => {
  test('Formula, Fn, Bool, Err, Num, Sep in French', () => {
    inLang(
      'fr',
      <p>
        <Formula f='=SUMIF(A1:A3,">5",B1:B3)' /> <Fn name="VLOOKUP" /> <Bool value /> <Err code="VALUE" />{' '}
        <Num value={2.5} /> <Sep />
      </p>,
    );
    expect(screen.getByText('=SOMME.SI(A1:A3;">5";B1:B3)')).toBeInTheDocument();
    expect(screen.getByText('RECHERCHEV')).toBeInTheDocument();
    expect(screen.getByText('VRAI')).toBeInTheDocument();
    expect(screen.getByText('#VALEUR!')).toBeInTheDocument();
    expect(screen.getByText('2,5')).toBeInTheDocument();
    expect(screen.getByText(';')).toBeInTheDocument();
  });
  test('the same in English', () => {
    inLang('en', <RichText text="{f:=SUM(A1:A3)} {fn:SUMIF} {bool:false} {err:NA} {num:2.5} {kbd:F4}" />);
    expect(screen.getByText('=SUM(A1:A3)')).toBeInTheDocument();
    expect(screen.getByText('SUMIF')).toBeInTheDocument();
    expect(screen.getByText('FALSE')).toBeInTheDocument();
    expect(screen.getByText('#N/A')).toBeInTheDocument();
    expect(screen.getByText('2.5')).toBeInTheDocument();
    expect(screen.getByText('F4').tagName).toBe('KBD');
  });
  test('Step, Callout, Kbd', () => {
    inLang(
      'fr',
      <Step title="Le principe">
        <Callout type="astuce">
          Appuie sur <Kbd>F4</Kbd>
        </Callout>
      </Step>,
    );
    expect(screen.getByRole('heading', { name: 'Le principe' })).toBeInTheDocument();
    expect(screen.getByRole('note')).toHaveTextContent('Astuce');
  });
  test('fnName outside React', () => {
    expect(fnName('SUMIF', 'fr')).toBe('SOMME.SI');
    expect(fnName('SUMIF', 'en')).toBe('SUMIF');
  });
});
