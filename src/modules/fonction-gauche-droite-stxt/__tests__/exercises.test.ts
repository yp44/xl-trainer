import { describe, expect, test } from 'vitest';
import { evaluateFormula, testExercise } from '@sdk/testing';
import { anneeNombre, codePostal, codesSites, sansNombre, texteOuNombre, villeFacture } from '../exercises';

describe('fiche GAUCHE, DROITE, STXT', () => {
  test('GAUCHE', () => {
    testExercise(codePostal, {
      accepts: ['=LEFT(A2,5)', { input: '=GAUCHE(A2;5)', language: 'fr' }],
      rejects: [{ input: '=LEFT(A2,6)' }, { input: '=VALUE(LEFT(A2,5))' }, { input: '=MID(A2,1,5)' }],
    });
  });
  test('DROITE, STXT', () => {
    testExercise(villeFacture, {
      accepts: [
        (store) => {
          for (const r of [2, 3, 4, 5, 6]) {
            store.goTo(`B${r}`);
            store.commit(`=RIGHT(A${r},3)`);
            store.goTo(`C${r}`);
            store.commit(`=MID(A${r},5,4)`);
          }
        },
      ],
      rejects: [
        {
          input: (store) => {
            for (const r of [2, 3, 4, 5, 6]) {
              store.goTo(`B${r}`);
              store.commit(`=RIGHT(A${r},3)`);
              store.goTo(`C${r}`);
              store.commit(`=MID(A${r},4,4)`);
            }
          },
        },
      ],
    });
  });
  test('texte et nombre', () => {
    testExercise(anneeNombre, {
      accepts: [
        '=VALUE(MID(A2,5,4))',
        '=MID(A2,5,4)+0',
        '=--MID(A2,5,4)',
        { input: '=CNUM(STXT(A2;5;4))', language: 'fr' },
      ],
      rejects: [{ input: '=MID(A2,5,4)', message: 'VALUE' }, { input: '=2026' }],
    });
  });
  test('QCM', () => {
    testExercise(sansNombre, { accepts: [['b']], rejects: [{ input: ['a'] }] });
    testExercise(texteOuNombre, { accepts: [['b']], rejects: [{ input: ['a'], message: 'texte' }] });
  });
  test('the quiz facts match the engine', () => {
    const s = { rows: 1, cols: 1, cells: { A1: '2026-A' } };
    expect(evaluateFormula(s, '=LEFT(A1,4)=2026')).toBe(false);
    expect(evaluateFormula(s, '=VALUE(LEFT(A1,4))=2026')).toBe(true);
    expect(evaluateFormula(s, '=RIGHT(A1)')).toBe('A');
    expect(evaluateFormula(s, '=MID(A1,20,2)')).toBe('');
  });
  test('cas réel', () => {
    testExercise(codesSites, {
      task: 0,
      accepts: ['=MID(A2,4,3)'],
      rejects: [{ input: '=MID(A2,3,3)' }, { input: '=LEFT(A2,6)' }],
    });
    testExercise(codesSites, {
      task: 1,
      accepts: ['=VALUE(RIGHT(A2,4))', '=RIGHT(A2,4)*1'],
      rejects: [{ input: '=RIGHT(A2,4)' }],
    });
    testExercise(codesSites, { task: 2, accepts: ['1862'], rejects: [{ input: '1863' }] });
  });
});
