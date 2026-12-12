import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { fauteCachee, naSeulement, panierMoyen, prixCatalogue, tauxReussite } from '../exercises';

describe('fiche SIERREUR, SI.NON.DISP', () => {
  test('SIERREUR', () => {
    testExercise(panierMoyen, {
      accepts: ['=IFERROR(B2/C2,"")', '=IF(C2=0,"",B2/C2)', { input: '=SIERREUR(B2/C2;"")', language: 'fr' }],
      rejects: [{ input: '=B2/C2' }, { input: '=IFERROR(B2/C2,0)' }, { input: '=IF(B2=0,"",B2/C2)' }],
    });
  });
  test('SI.NON.DISP', () => {
    testExercise(prixCatalogue, {
      accepts: [
        '=IFNA(XLOOKUP(A2,$E$2:$E$6,$F$2:$F$6),"Inconnue")',
        { input: '=SI.NON.DISP(RECHERCHEX(A2;$E$2:$E$6;$F$2:$F$6);"Inconnue")', language: 'fr' },
      ],
      rejects: [
        { input: '=XLOOKUP(A2,$E$2:$E$6,$F$2:$F$6)' },
        { input: '=IFERROR(XLOOKUP(A2,$E$2:$E$6,$F$2:$F$6),"Inconnue")' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(fauteCachee, { accepts: [['b']], rejects: [{ input: ['a'], message: 'toutes' }] });
    testExercise(naSeulement, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('cas réel', () => {
    testExercise(tauxReussite, {
      task: 0,
      accepts: ['=IFERROR(C2/B2,"-")'],
      rejects: [{ input: '=C2/B2' }, { input: '=IFERROR(B2/C2,"-")' }, { input: '=IF(C2=0,"-",C2/B2)' }],
    });
    testExercise(tauxReussite, { task: 1, accepts: ['75', '75,0'], rejects: [{ input: '85' }] });
  });
});
