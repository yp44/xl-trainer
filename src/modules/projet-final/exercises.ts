import type { Exercise } from '@sdk/exercises';
import { suivi } from './data';

const R = [2, 3, 4, 5, 6, 7, 8, 9];
const col = (c: string, f: (r: number) => string) => Object.fromEntries(R.map((r) => [`${c}${r}`, f(r)]));

export const regionManquante: Exercise = {
  type: 'quiz',
  id: 'region-manquante',
  title: 'Une région absente du barème',
  question:
    'Le barème H2:I5 n’a pas de ligne pour la région Centre. Que renvoie {f:=XLOOKUP("Centre",H2:H5,I2:I5)} ?',
  sheet: suivi(),
  choices: [
    {
      id: 'a',
      label: '{num:0}',
      feedback: '{fn:XLOOKUP} ne renvoie 0 que si tu le lui demandes, avec son 4e argument.',
    },
    { id: 'b', label: '{err:NA}' },
    {
      id: 'c',
      label: '{err:REF}',
      feedback: 'Les plages existent : c’est la valeur cherchée qui est introuvable.',
    },
  ],
  correct: ['b'],
  hints: ['Quelle erreur signale une valeur introuvable ?'],
  solution: {
    explanation:
      'Une valeur introuvable donne {err:NA}. Le 4e argument de {fn:XLOOKUP} donne une valeur de secours : {f:=XLOOKUP("Centre",H2:H5,I2:I5,0)}.',
  },
};

export const suiviCommercial: Exercise = {
  type: 'challenge',
  id: 'suivi-commercial',
  title: 'Défi : le suivi commercial',
  context:
    'Une commission est versée aux vendeurs dont le CA atteint 10 000 € : CA × taux de leur région. Une région absente du barème a un taux de 0.',
  sheet: suivi(),
  features: { formats: true },
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:D2:D9}, écris le nom du vendeur proprement : « Camille Laurent ».',
      target: 'D2:D9',
      expected: { formula: '=PROPER(TRIM(A2))' },
      hints: ['{f:=PROPER(TRIM(A2))}'],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:E2:E9}, cherche le taux de la région dans le barème {cell:H2:I5}. Une région absente doit donner 0, pas une erreur.',
      target: 'E2:E9',
      expected: { formula: '=XLOOKUP(B2,$H$2:$H$5,$I$2:$I$5,0)' },
      rules: { requireFunctions: ['XLOOKUP'] },
      hints: [
        'Le barème ne doit pas bouger quand tu recopies.',
        'Le 4e argument de {fn:XLOOKUP} est la valeur si rien n’est trouvé.',
      ],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:F2:F9}, calcule la commission : CA × taux si le CA atteint 10 000, sinon 0.',
      target: 'F2:F9',
      expected: { formula: '=IF(C2>=10000,C2*E2,0)' },
      rules: {
        requireFunctions: ['IF'],
        forbidHardcodedNumbers: { allow: [10000, 0] },
        perturb: [{ set: { C3: 10000 } }],
      },
      diagnostics: [
        {
          kind: 'ifFormulaEquivalentTo',
          formula: '=IF(C2>10000,C2*E2,0)',
          message: 'Nathan a 10 000 € tout juste : « atteint » veut dire supérieur ou égal (>=).',
        },
      ],
      hints: ['{f:=IF(C2>=10000,C2*E2,0)}'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:K2}, liste les régions des ventes sans doublon, triées de A à Z.',
      target: 'K2',
      expected: { formula: '=SORT(UNIQUE(B2:B9))' },
      rules: { requireFunctions: ['UNIQUE'] },
      hints: ['{f:=SORT(UNIQUE(B2:B9))}'],
    },
    {
      kind: 'formula',
      instructions:
        'En {cell:L2}, calcule le CA total de chaque région de la liste K2#, en une seule formule.',
      target: 'L2',
      expected: { formula: '=SUMIFS(C2:C9,B2:B9,K2#)' },
      hints: ['Le critère est la liste entière : {f:K2#}.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:N2}, liste les noms propres des vendeurs qui touchent une commission.',
      target: 'N2',
      expected: { formula: '=FILTER(D2:D9,F2:F9>0)' },
      rules: { requireFunctions: ['FILTER'] },
      hints: ['Filtre la colonne D sur la condition {f:F2:F9>0}.'],
    },
    {
      kind: 'manipulation',
      instructions:
        'Affiche les taux de {cell:E2:E9} au format Pourcentage et les commissions de {cell:F2:F9} au format Monétaire.',
      checks: [
        { kind: 'format', range: 'E2:E9', format: 'percent' },
        { kind: 'format', range: 'F2:F9', format: 'currency' },
      ],
      hints: ['Sélectionne chaque plage, puis choisis le format.'],
    },
    {
      kind: 'answer',
      question: 'Quel est le montant total des commissions, en euros ?',
      answer: 2465.5,
      hints: ['Additionne la colonne F.'],
    },
  ],
  hints: ['Avance colonne par colonne : chaque tâche utilise les précédentes.'],
  solution: {
    explanation:
      'D : {f:=PROPER(TRIM(A2))}. E : {f:=XLOOKUP(B2,$H$2:$H$5,$I$2:$I$5,0)}. F : {f:=IF(C2>=10000,C2*E2,0)}. K2 : {f:=SORT(UNIQUE(B2:B9))}. L2 : {f:=SUMIFS(C2:C9,B2:B9,K2#)}. N2 : {f:=FILTER(D2:D9,F2:F9>0)}. Total des commissions : {num:2465.5} €.',
    apply: [
      {
        set: {
          ...col('D', (r) => `=PROPER(TRIM(A${r}))`),
          ...Object.fromEntries(
            R.map((r) => [
              `E${r}`,
              { v: `=XLOOKUP(B${r},$H$2:$H$5,$I$2:$I$5,0)`, format: 'percent' as const },
            ]),
          ),
          ...Object.fromEntries(
            R.map((r) => [`F${r}`, { v: `=IF(C${r}>=10000,C${r}*E${r},0)`, format: 'currency' as const }]),
          ),
          K2: '=SORT(UNIQUE(B2:B9))',
          L2: '=SUMIFS(C2:C9,B2:B9,K2#)',
          N2: '=FILTER(D2:D9,F2:F9>0)',
        },
      },
    ],
  },
};
