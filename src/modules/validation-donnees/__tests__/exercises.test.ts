import { describe, expect, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import type { ValidationSpec } from '@sdk/exercises';

type DvInput = Omit<ValidationSpec, 'range'>;
import { collerRemplace, dateRendu, notesSur20, ouiNon, statutListe, valeurExistante } from '../exercises';

const rule = (range: string, input: DvInput) => (s: SheetStore) => {
  s.goTo(range);
  expect(s.setValidation(input).ok).toBe(true);
};
const err = { title: '', text: 'Entre 0 et 20' };

describe('validation des données', () => {
  test('oui ou non', () => {
    testExercise(ouiNon, {
      accepts: [
        rule('C2:C9', { kind: 'list', source: 'Oui,Non' }),
        rule('C2:C9', { kind: 'list', source: 'Non, Oui' }),
        // Case does not matter, as in Excel
        rule('C2:C9', { kind: 'list', source: 'OUI,non' }),
      ],
      rejects: [
        { input: () => undefined, message: 'Ajoute une validation' },
        { input: rule('C2:C9', { kind: 'list', source: 'Oui,Non,Peut-être' }), message: 'Peut-être' },
        { input: rule('C2:C9', { kind: 'list', source: 'Oui' }), message: 'Non' },
        { input: rule('C2:C8', { kind: 'list', source: 'Oui,Non' }), message: 'C9' },
        { input: rule('C2:C9', { kind: 'list', source: 'Oui,Non', dropdown: false }), message: 'déroulante' },
        { input: rule('C2:D9', { kind: 'list', source: 'Oui,Non' }), message: 'déborde' },
      ],
    });
  });

  test('notes sur 20', () => {
    testExercise(notesSur20, {
      accepts: [
        rule('B2:B9', { kind: 'decimal', operator: 'between', values: ['0', '20'], error: err }),
        rule('B2:B9', { kind: 'decimal', operator: 'between', values: ['=0', '=20'], error: err }),
      ],
      rejects: [
        {
          input: rule('B2:B9', { kind: 'decimal', operator: 'between', values: ['0', '20'] }),
          message: 'Alerte',
        },
        // 12,5 refused
        { input: rule('B2:B9', { kind: 'whole', operator: 'between', values: ['0', '20'], error: err }) },
        { input: rule('B2:B9', { kind: 'decimal', operator: 'lessOrEqual', values: ['20'], error: err }) },
        { input: rule('B2:B9', { kind: 'decimal', operator: 'between', values: ['1', '20'], error: err }) },
        { input: rule('B2:B9', { kind: 'decimal', operator: 'lessThan', values: ['20'], error: err }) },
      ],
    });
  });

  test('statuts lus dans la plage', () => {
    testExercise(statutListe, {
      accepts: [rule('D2:D9', { kind: 'list', source: '=$G$2:$G$5' })],
      rejects: [
        {
          input: rule('D2:D9', { kind: 'list', source: 'Présent,Absent,Excusé,En retard' }),
          message: 'quand la liste des statuts change',
        },
        // Relative: D3 reads G3:G6
        { input: rule('D2:D9', { kind: 'list', source: '=G2:G5' }) },
        { input: rule('D2:D9', { kind: 'list', source: '=$G$2:$G$4' }), message: 'En retard' },
      ],
    });
  });

  test('date de rendu', () => {
    const msg = { title: '', text: 'Entre le 01/09 et le 18/12' };
    testExercise(dateRendu, {
      accepts: [
        rule('E2:E9', { kind: 'date', operator: 'between', values: ['9/1/2026', '12/18/2026'], input: msg }),
        rule('E2:E9', {
          kind: 'date',
          operator: 'between',
          values: ['=DATE(2026,9,1)', '=DATE(2026,12,18)'],
          input: msg,
        }),
      ],
      rejects: [
        {
          input: rule('E2:E9', { kind: 'date', operator: 'between', values: ['9/1/2026', '12/18/2026'] }),
          message: 'message de saisie',
        },
        // A day off
        {
          input: rule('E2:E9', {
            kind: 'date',
            operator: 'between',
            values: ['9/2/2026', '12/18/2026'],
            input: msg,
          }),
        },
        {
          input: rule('E2:E9', {
            kind: 'date',
            operator: 'between',
            values: ['9/1/2026', '12/17/2026'],
            input: msg,
          }),
        },
      ],
    });
  });

  test('quiz', () => {
    testExercise(valeurExistante, { accepts: [['a']], rejects: [{ input: ['b'] }, { input: ['c'] }] });
    testExercise(collerRemplace, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
  });
});
