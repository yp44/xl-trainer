import { describe, expect, test } from 'vitest';
import { formatFormula } from '@sdk/hooks';
import { parseRichText } from '@sdk/richText';
import { createSheetStore } from '@sdk/sheet';
import { livraisons } from '../data';
import { testExercise } from '@sdk/testing';
import { codeAnglais, etiquette, jourSemaine, livraison, moisAnnee, sommeTextes } from '../exercises';

describe('fonction TEXTE', () => {
  test('étiquette de prix', () => {
    testExercise(etiquette, {
      accepts: [
        '=A2&" : "&TEXT(B2,"0.00")&" €"',
        '=CONCAT(A2," : ",TEXT(B2,"#0.00")," €")',
        '=A2&" : "&TEXT(B2,"0.00 €")',
        { input: '=A2&" : "&TEXTE(B2;"0,00")&" €"', language: 'fr' },
        { input: '=A2&" : "&TEXTE(B2;"0,00 €")', language: 'fr' },
      ],
      rejects: [
        { input: '=A2&" : "&B2&" €"', message: 'décimales' },
        { input: '=A2&" : "&TEXT(B2,"0.0")&" €"' },
        // FIXED is not TEXT (requireFunctions), and adds a thousands separator to 1000
        { input: '=A2&" : "&FIXED(B2,2)&" €"' },
        { input: '=A2&": "&TEXT(B2,"0.00")&" €"' },
      ],
    });
  });

  test('livraison', () => {
    testExercise(livraison, {
      accepts: [
        '="Livraison le "&TEXT(B2,"dd/mm/yyyy")',
        '=CONCAT("Livraison le ",TEXT(B2,"dd/mm/yyyy"))',
        { input: '="Livraison le "&TEXTE(B2;"jj/mm/aaaa")', language: 'fr' },
      ],
      rejects: [
        // French codes in an English Excel
        { input: '="Livraison le "&TEXT(B2,"jj/mm/aaaa")' },
        { input: '="Livraison le "&B2', message: 'numéro de série' },
        { input: '="Livraison le "&TEXT(B2,"d/m/yyyy")' },
        { input: '="Livraison le "&TEXT(B2,"dd/mm/yy")' },
        { input: '="Livraison le "&TEXT(B2,"mm/dd/yyyy")' },
      ],
    });
  });

  test('jour et mois', () => {
    testExercise(jourSemaine, {
      accepts: ['=TEXT(B2,"dddd")', { input: '=TEXTE(B2;"jjjj")', language: 'fr' }],
      rejects: [{ input: '=TEXT(B2,"ddd")' }, { input: '=TEXT(B2,"dd")' }],
    });
    testExercise(moisAnnee, {
      accepts: [
        '=TEXT(B2,"mmmm yyyy")',
        '=TEXT(B2,"mmmm")&" "&TEXT(B2,"yyyy")',
        { input: '=TEXTE(B2;"mmmm aaaa")', language: 'fr' },
      ],
      rejects: [{ input: '=TEXT(B2,"mmm yyyy")' }, { input: '=TEXT(B2,"mm yyyy")' }],
    });
  });

  test('quiz', () => {
    testExercise(codeAnglais, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
    testExercise(sommeTextes, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
  });

  test('hints show the French codes in French', () => {
    const hints = [etiquette, livraison].flatMap((e) => (e.type === 'quiz' ? [] : e.hints));
    const fr = hints
      .flatMap((h) => parseRichText(h).filter((p) => p.kind === 'f'))
      .map((p) => formatFormula(p.value, 'fr'))
      .join(' ');
    expect(fr).toContain('TEXTE(B2;"0,00")');
    expect(fr).toContain('TEXTE(B2;"jj/mm/aaaa")');
    expect(fr).not.toMatch(/dd\/mm|0\.00/);
  });

  test('English codes typed in French are refused with an explanation', () => {
    const s = createSheetStore(livraisons(), { language: 'fr' });
    s.goTo('C2');
    for (const f of ['=TEXTE(B2;"dd/mm/yyyy")', '=TEXTE(B2;"0.00")', '=TEXTE(B2;"jjjj d")']) {
      const r = s.commit(f);
      expect(r.ok, f).toBe(false);
      expect(r.ok ? '' : r.message).toMatch(/jj\/mm\/aaaa/);
    }
    expect(s.commit('=TEXTE(B2;"jjjj j mmmm")').ok).toBe(true);
    expect(s.wb.getValue(s.sheet, 'C2')).toBe('lundi 16 mars');
  });
});
