import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import {
  comparaison,
  factureSimple,
  moinsPuissance,
  montantCommande,
  moyenneDeuxNotes,
  nomComplet,
  priorite,
} from '../exercises';

describe('premières formules', () => {
  test('montant d’une commande', () => {
    testExercise(montantCommande, {
      accepts: ['=B1*B2', '=B2*B1', { input: '=B1*B2', language: 'fr' }],
      rejects: [
        { input: '72', diagnostic: 'constant-not-formula' },
        { input: '=3*24', diagnostic: 'hardcoded-value' },
        { input: '=B1+B2', diagnostic: 'custom', message: '*' },
        { input: 'B1*B2', diagnostic: 'missing-equals' },
      ],
    });
  });
  test('moyenne de deux notes', () => {
    testExercise(moyenneDeuxNotes, {
      accepts: ['=(A2+B2)/2', '=(B2+A2)/2', '=A2/2+B2/2', '=(A2+B2)*0.5'],
      rejects: [
        { input: '=A2+B2/2', diagnostic: 'custom', message: 'parenthèses' },
        { input: '=AVERAGE(A2:B2)', diagnostic: 'rule' },
        { input: '=(A2+B2)/3' },
      ],
    });
  });
  test('QCM priorité', () => {
    testExercise(priorite, { accepts: [['b']], rejects: [{ input: ['a'], message: 'multiplication' }] });
  });
  test('QCM moins et puissance', () => {
    testExercise(moinsPuissance, { accepts: [['a']], rejects: [{ input: ['b'], message: 'avant' }] });
  });
  test('nom complet', () => {
    testExercise(nomComplet, {
      accepts: ['=A2&" "&B2', { input: '=A2&" "&B2', language: 'fr' }, '=CONCAT(A2," ",B2)'],
      rejects: [{ input: '=A2&B2', diagnostic: 'custom', message: 'espace' }, { input: '="Marie Curie"' }],
    });
  });
  test('comparaison', () => {
    testExercise(comparaison, {
      accepts: ['=B2>B1', '=B1<B2'],
      rejects: [
        { input: '=B2>=B1' },
        { input: '=B2-B1' },
        { input: { input: 'VRAI', language: 'fr' }, diagnostic: 'constant-not-formula' },
      ],
    });
  });
  test('défi : facture simple', () => {
    testExercise(factureSimple, { task: 0, accepts: ['=B2*C2'], rejects: [{ input: '=B2+C2' }] });
    testExercise(factureSimple, { task: 1, accepts: ['=D2*B4', '=B4*D2'], rejects: [{ input: '=D2*20%' }] });
    testExercise(factureSimple, { task: 2, accepts: ['=D2+D3', '=D3+D2'], rejects: [{ input: '=D2' }] });
    testExercise(factureSimple, {
      task: 3,
      accepts: ['88,2', '88.2', '88,20 €'],
      rejects: [{ input: '73,5' }],
    });
  });
});
