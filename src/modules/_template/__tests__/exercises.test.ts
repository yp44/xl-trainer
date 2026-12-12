// Tests des exercices : testExercise vérifie d'abord que la solution officielle est acceptée,
// puis chaque réponse de `accepts` (doit réussir) et de `rejects` (doit échouer).
// Ajoute les bonnes réponses alternatives et les erreurs fréquentes des élèves.
// Formats des réponses : docs/MODULE_SDK.md §10.
import { describe, test } from 'vitest';
import { testExercise, type SheetStore } from '@sdk/testing';
import { premierMontant, quizReference, recopierMontants, totalCourses } from '../exercises';

describe('mon-module', () => {
  test('premier montant', () => {
    testExercise(premierMontant, {
      // Une formule en anglais par défaut, ou { input, language: 'fr' } pour la saisie française.
      accepts: ['=B2*C2', '=C2*B2', { input: '=B2*C2', language: 'fr' }],
      rejects: [
        { input: '=B2+C2', diagnostic: 'custom', message: 'produit' },
        { input: '2.4', diagnostic: 'constant-not-formula' },
        { input: '=2*1.2' },
      ],
    });
  });

  test('QCM', () => {
    // Un QCM se teste avec la liste des choix cochés.
    testExercise(quizReference, { accepts: [['b']], rejects: [{ input: ['a'] }, { input: ['c'] }] });
  });

  test('recopie', () => {
    // Une manipulation se teste avec une fonction qui agit sur la feuille, comme l'élève.
    const recopie = (s: SheetStore) => {
      s.goTo('D2');
      s.fill({ top: 1, left: 3, bottom: 5, right: 3 });
    };
    // Double-clic sur la poignée : Excel recopie jusqu'à la fin des données de la colonne voisine.
    const doubleClic = (s: SheetStore) => {
      s.goTo('D2');
      s.fillDoubleClick();
    };
    testExercise(recopierMontants, {
      accepts: [recopie, doubleClic],
      rejects: [
        // Les bons montants tapés à la main, sans la poignée de recopie.
        {
          input: (s) => {
            for (const r of [3, 4, 5, 6]) {
              s.goTo(`D${r}`);
              s.commit(`=B${r}*C${r}`);
            }
          },
        },
        // La poignée utilisée, mais seulement jusqu'en D4.
        {
          input: (s) => {
            s.goTo('D2');
            s.fill({ top: 1, left: 3, bottom: 3, right: 3 });
          },
          message: 'pas encore tous',
        },
      ],
    });
  });

  test('défi', () => {
    // L'option `task` choisit la tâche testée ; les autres sont remplies par la solution officielle.
    testExercise(totalCourses, { task: 0, accepts: ['=B2*C2'], rejects: [{ input: '=B2+C2' }] });
    testExercise(totalCourses, {
      task: 1,
      accepts: ['=SUM(D2:D6)', '=SUM(D6:D2)'],
      rejects: [{ input: '=D2+D3+D4+D5+D6', diagnostic: 'function-missing' }],
    });
    testExercise(totalCourses, {
      task: 2,
      accepts: ['19,75', '19.75', '19,75 €'],
      rejects: [{ input: '20' }],
    });
  });
});
