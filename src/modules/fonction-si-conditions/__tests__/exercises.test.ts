import { describe, test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { aucuneVraie, fraisZone, mentions, ordreTests, sansDefaut, statutCommande } from '../exercises';

describe('fiche SI.CONDITIONS, SI.MULTIPLE', () => {
  test('SI.CONDITIONS', () => {
    testExercise(mentions, {
      accepts: [
        '=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien",TRUE,"Sans mention")',
        '=IFS(B2<12,"Sans mention",B2<14,"Assez bien",B2<16,"Bien",TRUE,"Très bien")',
        {
          input: '=SI.CONDITIONS(B2>=16;"Très bien";B2>=14;"Bien";B2>=12;"Assez bien";VRAI;"Sans mention")',
          language: 'fr',
        },
      ],
      rejects: [
        {
          input: '=IFS(B2>=12,"Assez bien",B2>=14,"Bien",B2>=16,"Très bien",TRUE,"Sans mention")',
          message: 'première condition vraie',
        },
        { input: '=IFS(B2>=16,"Très bien",B2>=14,"Bien",B2>=12,"Assez bien")', message: 'sinon' },
        { input: '=IF(B2>=16,"Très bien",IF(B2>=14,"Bien",IF(B2>=12,"Assez bien","Sans mention")))' },
        { input: '=IFS(B2>16,"Très bien",B2>14,"Bien",B2>12,"Assez bien",TRUE,"Sans mention")' },
      ],
    });
  });
  test('SI.MULTIPLE', () => {
    testExercise(statutCommande, {
      accepts: [
        '=SWITCH(B2,1,"En attente",2,"Expédiée",3,"Livrée","Inconnu")',
        { input: '=SI.MULTIPLE(B2;1;"En attente";2;"Expédiée";3;"Livrée";"Inconnu")', language: 'fr' },
      ],
      rejects: [
        { input: '=SWITCH(B2,1,"En attente",2,"Expédiée",3,"Livrée")', message: 'Inconnu' },
        { input: '=IFS(B2=1,"En attente",B2=2,"Expédiée",B2=3,"Livrée",TRUE,"Inconnu")' },
      ],
    });
  });
  test('QCM', () => {
    testExercise(ordreTests, { accepts: [['a']], rejects: [{ input: ['b'], message: 'première' }] });
    testExercise(aucuneVraie, { accepts: [['c']], rejects: [{ input: ['b'] }] });
    testExercise(sansDefaut, { accepts: [['b']], rejects: [{ input: ['a'] }] });
  });
  test('cas réel', () => {
    testExercise(fraisZone, {
      task: 0,
      accepts: ['=SWITCH(B2,"A",$F$2,"B",$F$3,"C",$F$4)', '=SWITCH(B2,"C",$F$4,"B",$F$3,$F$2)'],
      rejects: [{ input: '=SWITCH(B2,"A",5,"B",8.5,"C",12)' }, { input: '=SWITCH(B2,"A",F2,"B",F3,"C",F4)' }],
    });
    testExercise(fraisZone, { task: 1, accepts: ['47,5', '47.5'], rejects: [{ input: '44' }] });
  });
});
