import type { Exercise } from '@sdk/exercises';
import type { CellSpec, SheetSpec } from '@sdk/sheet';

const h = (v: string): CellSpec => ({ v, bold: true });
const R = (n: number) => Array.from({ length: n }, (_, i) => i + 2);

function liste(headers: string[], columns: CellSpec[][], width = 150): SheetSpec {
  const L = 'ABCDEF';
  const cells: Record<string, CellSpec> = {};
  headers.forEach((t, j) => (cells[`${L[j]}1`] = h(t)));
  columns.forEach((col, j) => col.forEach((v, i) => (cells[`${L[j]}${i + 2}`] = v)));
  const n = columns[0]!.length;
  return {
    rows: n + 3,
    cols: headers.length + 1,
    cells,
    columnWidths: Object.fromEntries(headers.map((_, j) => [L[j]!, width])),
    locked: [`A1:${L[headers.length - 1]}1`, `A2:${L[columns.length - 1]}${n + 1}`],
  };
}

const formulas = (c: string, n: number, f: (r: number) => string) =>
  Object.fromEntries(R(n).map((r) => [`${c}${r}`, f(r)]));

export const codePostal: Exercise = {
  type: 'formula',
  id: 'code-postal',
  title: 'Extraire le code postal',
  instructions:
    'La colonne A contient le code postal suivi de la ville. En {cell:B2}, extrais les 5 chiffres du code postal, puis recopie jusqu’en {cell:B6}.',
  sheet: liste(
    ['Commune', 'Code postal'],
    [['44000 Nantes', '69003 Lyon', '13001 Marseille', '33000 Bordeaux', '59000 Lille']],
  ),
  target: 'B2:B6',
  expected: { formula: '=LEFT(A2,5)' },
  rules: { forbidHardcodedNumbers: { allow: [1, 5] }, perturb: [{ set: { A3: '75011 Paris' } }] },
  hints: ['Le code postal est au début du texte.', 'La formule est {f:=LEFT(A2,5)}.'],
  solution: {
    explanation: '{f:=LEFT(A2,5)} prend les 5 premiers caractères. Le résultat est un texte : « 44000 ».',
    apply: [{ set: formulas('B', 5, (r) => `=LEFT(A${r},5)`) }],
  },
};

export const longueur: Exercise = {
  type: 'quiz',
  id: 'longueur',
  title: 'Compter les caractères',
  question: 'Que renvoie {f:=LEN(" abc ")} ?',
  choices: [
    { id: 'a', label: '{num:3}', feedback: '{fn:LEN} compte aussi les espaces.' },
    { id: 'b', label: '{num:5}' },
    { id: 'c', label: '{num:4}', feedback: 'Il y a un espace avant et un espace après.' },
  ],
  correct: ['b'],
  hints: ['Compte chaque caractère entre les guillemets.'],
  solution: {
    explanation:
      'Un espace, a, b, c, un espace : {num:5} caractères. {f:=LEN(TRIM(" abc "))} donnerait {num:3}.',
  },
};

const NOMS = ['  jean DUPONT', 'marie   curie ', 'LÉO martin', ' sarah   ben ali', 'paul durand  '];

export const nettoyerNoms: Exercise = {
  type: 'formula',
  id: 'nettoyer-noms',
  title: 'Nettoyer des noms',
  instructions:
    'Les noms de la colonne A ont été mal saisis : espaces en trop, majuscules au hasard. En {cell:B2}, écris le nom propre, comme « Jean Dupont », puis recopie jusqu’en {cell:B6}.',
  sheet: liste(['Saisie', 'Nom propre'], [NOMS]),
  target: 'B2:B6',
  expected: { formula: '=PROPER(TRIM(A2))' },
  rules: { perturb: [{ set: { A3: '   anne   SOPHIE  roy ' } }] },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=PROPER(A2)',
      message: 'La casse est bonne, mais il reste des espaces en trop : ajoute {fn:TRIM}.',
    },
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=TRIM(A2)',
      message:
        'Les espaces sont nettoyés. Il reste à mettre une majuscule au début de chaque mot avec {fn:PROPER}.',
    },
  ],
  hints: [
    'Deux problèmes : les espaces et la casse.',
    'Combine {fn:TRIM} et {fn:PROPER} : {f:=PROPER(TRIM(A2))}.',
  ],
  solution: {
    explanation:
      '{f:=PROPER(TRIM(A2))} : {fn:TRIM} retire les espaces en trop, {fn:PROPER} met une majuscule à chaque mot.',
    apply: [{ set: formulas('B', 5, (r) => `=PROPER(TRIM(A${r}))`) }],
  },
};

export const domaine: Exercise = {
  type: 'formula',
  id: 'domaine',
  title: 'Le domaine d’une adresse',
  instructions:
    'En {cell:B2}, extrais ce qui suit le @ de l’adresse e-mail (le domaine), puis recopie jusqu’en {cell:B6}.',
  sheet: liste(
    ['E-mail', 'Domaine'],
    [
      [
        'lea@exemple.fr',
        'hugo.martin@societe.com',
        'contact@mairie-valmont.fr',
        'ines@exemple.fr',
        'n.roy@ecole.org',
      ],
    ],
    190,
  ),
  target: 'B2:B6',
  expected: { formula: '=RIGHT(A2,LEN(A2)-FIND("@",A2))' },
  rules: { perturb: [{ set: { A3: 'x@y.eu' } }] },
  hints: [
    '{f:=FIND("@",A2)} donne la position du @.',
    'Le domaine compte {f:LEN(A2)-FIND("@",A2)} caractères, à prendre à droite.',
  ],
  solution: {
    explanation:
      '{f:=RIGHT(A2,LEN(A2)-FIND("@",A2))} : pour « lea@exemple.fr », le @ est en position 4 sur 14 caractères, il reste 10 caractères à droite. {f:=MID(A2,FIND("@",A2)+1,100)} marche aussi.',
    apply: [{ set: formulas('B', 5, (r) => `=RIGHT(A${r},LEN(A${r})-FIND("@",A${r}))`) }],
  },
};

export const identifiant: Exercise = {
  type: 'formula',
  id: 'identifiant',
  title: 'Créer un identifiant',
  instructions:
    'L’identifiant d’un salarié est formé des 3 premières lettres de son nom, en majuscules, suivies de son année d’entrée : DUP2019. Écris-le en {cell:C2}, puis recopie jusqu’en {cell:C6}.',
  sheet: liste(
    ['Nom', 'Entrée', 'Identifiant'],
    [
      ['Dupont', 'Curie', 'Martin', 'Ben Ali', 'Durand'],
      [2019, 2021, 2024, 2016, 2022],
    ],
    110,
  ),
  target: 'C2:C6',
  expected: { formula: '=UPPER(LEFT(A2,3))&B2' },
  rules: { forbidHardcodedNumbers: { allow: [3] }, perturb: [{ set: { A4: 'Roy', B4: 2025 } }] },
  hints: [
    '{f:LEFT(A2,3)} donne « Dup ».',
    'Mets-le en majuscules avec {fn:UPPER}, puis ajoute l’année avec &.',
  ],
  solution: {
    explanation:
      '{f:=UPPER(LEFT(A2,3))&B2} donne « DUP2019 ». {fn:CONCAT} marche aussi : {f:=CONCAT(UPPER(LEFT(A2,3)),B2)}.',
    apply: [{ set: formulas('C', 5, (r) => `=UPPER(LEFT(A${r},3))&B${r}`) }],
  },
};

const COMPLETS = ['Camille Laurent', 'Hugo Petit', 'Inès Moreau', 'Nathan Leroy', 'Léa Garnier'];

export const separer: Exercise = {
  type: 'challenge',
  id: 'separer-prenom-nom',
  title: 'Défi : séparer prénom et nom',
  context: 'Un export a mis le prénom et le nom dans la même colonne, séparés par une espace.',
  sheet: liste(['Nom complet', 'Prénom', 'Nom', 'Liste'], [COMPLETS], 130),
  tasks: [
    {
      kind: 'formula',
      instructions: 'En {cell:B2:B6}, extrais le prénom : tout ce qui précède l’espace.',
      target: 'B2:B6',
      expected: { formula: '=LEFT(A2,FIND(" ",A2)-1)' },
      rules: { perturb: [{ set: { A3: 'Jean-Baptiste Roux' } }] },
      hints: ['{f:FIND(" ",A2)} donne la position de l’espace. Le prénom s’arrête juste avant.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:C2:C6}, extrais le nom : tout ce qui suit l’espace.',
      target: 'C2:C6',
      expected: { formula: '=MID(A2,FIND(" ",A2)+1,LEN(A2))' },
      rules: { perturb: [{ set: { A3: 'Jean-Baptiste Roux' } }] },
      hints: ['Le nom commence juste après l’espace : {f:FIND(" ",A2)+1}.'],
    },
    {
      kind: 'formula',
      instructions: 'En {cell:D2}, écris la liste des noms de C2:C6, séparés par une virgule et une espace.',
      target: 'D2',
      expected: { formula: '=TEXTJOIN(", ",TRUE,C2:C6)' },
      hints: ['{fn:TEXTJOIN} prend le séparateur, {bool:true} pour ignorer les vides, puis la plage.'],
    },
  ],
  hints: ['Tout repose sur la position de l’espace.'],
  solution: {
    explanation:
      'Prénom : {f:=LEFT(A2,FIND(" ",A2)-1)}. Nom : {f:=MID(A2,FIND(" ",A2)+1,LEN(A2))}. Liste : {f:=TEXTJOIN(", ",TRUE,C2:C6)}.',
    apply: [
      {
        set: {
          ...formulas('B', 5, (r) => `=LEFT(A${r},FIND(" ",A${r})-1)`),
          ...formulas('C', 5, (r) => `=MID(A${r},FIND(" ",A${r})+1,LEN(A${r}))`),
          D2: '=TEXTJOIN(", ",TRUE,C2:C6)',
        },
      },
    ],
  },
};
