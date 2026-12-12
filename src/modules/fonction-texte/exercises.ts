import type { Exercise } from '@sdk/exercises';
import { livraisons, prix, R } from './data';

const ETIQUETTE = (r: number) => `=A${r}&" : "&TEXT(B${r},"0.00")&" €"`;

export const etiquette: Exercise = {
  type: 'formula',
  id: 'etiquette',
  title: 'Une étiquette de prix',
  instructions:
    'En {cell:C2}, écris l’étiquette « Cahier : {num:12.50} € » (deux décimales affichées) : l’article, deux-points, le prix avec deux décimales, puis le symbole €. Recopie jusqu’en {cell:C6}.',
  sheet: prix(),
  target: 'C2:C6',
  expected: { formula: ETIQUETTE(2) },
  rules: { requireFunctions: ['TEXT'], perturb: [{ set: { B3: 3.456, B5: 1000 } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=A2&" : "&B2&" €"',
      message: 'Avec & seul, le prix perd ses décimales ({num:12.5}) : passe-le dans {fn:TEXT}.',
    },
  ],
  hints: [
    'Le prix doit garder deux décimales : {fn:TEXT} le convertit en texte avec un format.',
    'Avec deux zéros après la virgule décimale, le code affiche toujours deux décimales : {f:=TEXT(B2,"0.00")}.',
    '{f:=A2&" : "&TEXT(B2,"0.00")&" €"}',
  ],
  solution: {
    explanation: `{f:${ETIQUETTE(2)}}. Le code de {f:=TEXT(B2,"0.00")} arrondit à deux décimales : {num:3.456} s’affiche {num:3.46}.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, ETIQUETTE(r)])) }],
  },
};

const MESSAGE = (r: number) => `="Livraison le "&TEXT(B${r},"dd/mm/yyyy")`;

export const livraison: Exercise = {
  type: 'formula',
  id: 'livraison',
  title: 'Une date dans une phrase',
  instructions:
    'En {cell:C2}, écris « Livraison le 16/03/2026 » avec la date de {cell:B2}, au format jour/mois/année sur quatre chiffres. Recopie jusqu’en {cell:C6}.',
  sheet: livraisons(),
  target: 'C2:C6',
  expected: { formula: MESSAGE(2) },
  rules: { requireFunctions: ['TEXT'], perturb: [{ set: { B4: { v: '2027-01-05', format: 'date' } } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '="Livraison le "&B2',
      message: 'Collée avec &, la date devient son numéro de série : convertis-la avec {fn:TEXT}.',
    },
  ],
  hints: [
    'Collée avec &, une date devient un nombre : il faut {fn:TEXT}.',
    'Deux codes pour le jour, deux pour le mois, quatre pour l’année : {f:=TEXT(B2,"dd/mm/yyyy")}.',
    '{f:="Livraison le "&TEXT(B2,"dd/mm/yyyy")}',
  ],
  solution: {
    explanation: `{f:${MESSAGE(2)}}. Le code s’écrit jj/mm/aaaa dans un Excel français, dd/mm/yyyy dans un Excel anglais.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, MESSAGE(r)])) }],
  },
};

const JOUR = (r: number) => `=TEXT(B${r},"dddd")`;

export const jourSemaine: Exercise = {
  type: 'formula',
  id: 'jour-semaine',
  title: 'Le jour de la semaine',
  instructions:
    'En {cell:C2}, affiche le jour de la semaine de la livraison, en toutes lettres (« lundi »). Recopie jusqu’en {cell:C6}.',
  sheet: livraisons('Jour'),
  target: 'C2:C6',
  expected: { formula: JOUR(2) },
  rules: { requireFunctions: ['TEXT'], perturb: [{ set: { B2: { v: '2026-03-18', format: 'date' } } }] },
  hints: [
    'Un code de jour répété quatre fois donne le nom complet du jour.',
    '{f:=TEXT(B2,"dddd")} ; trois fois donne l’abréviation du jour.',
  ],
  solution: {
    explanation: `{f:${JOUR(2)}} donne « lundi » pour le {date:2026-03-16}.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, JOUR(r)])) }],
  },
};

const MOIS = (r: number) => `=TEXT(B${r},"mmmm yyyy")`;

export const moisAnnee: Exercise = {
  type: 'formula',
  id: 'mois-annee',
  title: 'Le mois et l’année',
  instructions:
    'En {cell:C2}, affiche le mois en toutes lettres suivi de l’année (« mars 2026 »). Recopie jusqu’en {cell:C6}.',
  sheet: livraisons('Mois'),
  target: 'C2:C6',
  expected: { formula: MOIS(2) },
  rules: { requireFunctions: ['TEXT'], perturb: [{ set: { B5: { v: '2027-02-10', format: 'date' } } }] },
  hints: ['Le mois complet s’écrit avec quatre m.', '{f:=TEXT(B2,"mmmm yyyy")}'],
  solution: {
    explanation: `{f:${MOIS(2)}} : quatre m pour le mois en toutes lettres, l’espace est recopié tel quel.`,
    apply: [{ set: Object.fromEntries(R.map((r) => [`C${r}`, MOIS(r)])) }],
  },
};

export const codeAnglais: Exercise = {
  type: 'quiz',
  id: 'code-anglais',
  title: 'Le code dans un Excel anglais',
  question:
    'Un collègue utilise Excel en anglais. Quelle formule doit-il écrire pour obtenir la date de {cell:B2} au format « 16/03/2026 » ?',
  choices: [
    {
      id: 'a',
      label: '=TEXT(B2,"jj/mm/aaaa")',
      feedback: 'jj et aaaa sont les codes d’un Excel français : un Excel anglais ne les reconnaît pas.',
    },
    { id: 'b', label: '=TEXT(B2,"dd/mm/yyyy")' },
    {
      id: 'c',
      label: '=TEXTE(B2;"dd/mm/yyyy")',
      feedback:
        'Dans un Excel anglais, la fonction s’appelle TEXT et les arguments sont séparés par une virgule.',
    },
  ],
  correct: ['b'],
  hints: ['En anglais : day, month, year.'],
  solution: {
    explanation:
      'En anglais, la fonction est TEXT, le séparateur est la virgule et les codes sont d (day), m (month) et y (year).',
  },
};

export const sommeTextes: Exercise = {
  type: 'quiz',
  id: 'somme-textes',
  title: 'Additionner des résultats de TEXTE',
  question:
    '{cell:C2:C4} contiennent {f:=TEXT(B2,"0.00")} et ses recopies : les prix {num:12.5}, {num:3} et {num:18.9} affichés avec deux décimales, sous forme de texte. Que donne {f:=SUM(C2:C4)} ?',
  choices: [
    {
      id: 'a',
      label: '{num:34.4}',
      feedback: 'Ces cellules contiennent des textes : SOMME ignore les textes d’une plage.',
    },
    { id: 'b', label: '{num:0}' },
    {
      id: 'c',
      label: '{err:VALUE}',
      feedback: 'SOMME ne renvoie pas d’erreur pour du texte dans une plage : elle l’ignore.',
    },
  ],
  correct: ['b'],
  hints: ['Que renvoie TEXTE : un nombre ou un texte ?'],
  solution: {
    explanation:
      'TEXTE renvoie un texte. SOMME ignore les textes d’une plage, et le total vaut {num:0}. Additionne les nombres d’origine en {cell:B2:B4}.',
  },
};
