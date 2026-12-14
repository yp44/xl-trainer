# SDK des modules

> Statut : **proposition, à valider**. Ce document définit le contrat entre un module pédagogique et l'application. Un module n'importe **que** `@sdk/*`.

## 1. Anatomie d'un module

```
src/modules/<module-id>/
├── manifest.ts        # Métadonnées, chargées au démarrage (catalogue)
├── index.tsx          # export default defineModule({...}), chargé à la demande
├── steps/             # Étapes d'explication (composants TSX)
│   ├── 01-intro.tsx
│   └── …
├── exercises.ts       # Exercices déclaratifs
├── data.ts            # (facultatif) jeux de données partagés
└── __tests__/
    └── exercises.test.ts   # La solution officielle de chaque exercice passe la validation
```

- `<module-id>` : kebab-case ASCII, en français, ex. `references-relatives-absolues`, `fonction-recherchex`. Doit être égal à `manifest.id`.
- Le gabarit `src/modules/_template/` est ignoré par la découverte. Pour créer un module : `npm run new-module <module-id>`, puis suivre [CREER_UN_MODULE.md](CREER_UN_MODULE.md).

## 2. Manifeste

```ts
// @sdk/manifest
import { z } from 'zod';

export const LEVELS = ['debutant', 'intermediaire'] as const;
export const PATHS = ['debutant', 'intermediaire', 'fonctions'] as const;

export const ModuleManifestSchema = z
  .object({
    id: z.string().regex(/^[a-z0-9]+(-[a-z0-9]+)*$/),
    title: z.string().min(3).max(80), // français
    description: z.string().min(10).max(300), // français, 1 à 2 phrases
    level: z.enum(LEVELS),
    path: z.enum(PATHS), // parcours d'affichage
    order: z.number().int().nonnegative(), // ordre dans le parcours
    durationMinutes: z.number().int().min(5).max(180),
    prerequisites: z.array(z.string()).default([]), // ids de modules
    tags: z.array(z.string()).default([]), // thèmes : 'formules', 'texte', 'dates'…
    functionsCovered: z.array(z.string()).default([]), // noms CANONIQUES anglais : ['SUMIF', 'SUMIFS']
    version: z.string().regex(/^\d+\.\d+\.\d+$/), // semver
  })
  .strict();

export type ModuleManifest = z.infer<typeof ModuleManifestSchema>;
export const defineManifest = (m: ModuleManifest) => m;
```

Contrôles en plus du schéma (au démarrage) : `id` = nom du dossier, unicité, prérequis existants, pas de cycle, chaque entrée de `functionsCovered` existe dans la table de correspondance FR/EN.

## 3. Définition du module

```ts
// @sdk/module
export interface ModuleDefinition {
  id: string; // doit être égal au manifeste
  steps: StepDefinition[]; // parcours linéaire : explications et exercices mélangés
  sandbox?: SheetSpec; // données préchargées dans le bac à sable du module
}

export type StepDefinition =
  | { kind: 'explanation'; id: string; title: string; Component: React.ComponentType; demo?: SheetSpec; charts?: ChartSpec[] }
  | { kind: 'exercise'; id: string; exercise: Exercise };

export const defineModule = (d: ModuleDefinition) => d;
```

Une étape d'explication est **courte** (règle éditoriale : 120 mots maximum, une idée par étape). Elle peut s'accompagner d'une feuille de démonstration affichée dans la zone du simulateur, et d'aperçus de graphiques (`charts`, voir §5) affichés au même endroit ; ces aperçus ne comptent pas dans les 120 mots.

## 4. Décrire une feuille (`SheetSpec`)

```ts
export interface SheetSpec {
  name?: string; // nom de feuille, défaut « Feuil1 »
  rows: number;
  cols: number; // taille de la grille
  cells: Record<string, CellSpec>; // clé = adresse A1
  extraSheets?: SheetSpec[]; // pour les références entre feuilles
  names?: Record<string, string>; // noms définis : { TauxTVA: 'Feuil1!$B$1' }
  columnWidths?: Record<string, number>;
  locked?: string[]; // plages non modifiables, ex. ['A1:D10']
  formats?: Record<string, NumberFormatSpec>; // format des cellules vides à remplir : { 'C6:C10': 'percent' }
  today?: string; // date ISO figée pour AUJOURDHUI()
  conditional?: ConditionalSpec[]; // règles de mise en forme conditionnelle de la feuille principale, la plus prioritaire d'abord
  validation?: ValidationSpec[]; // validations de la feuille principale (démonstrations ; pas avec une vérification validation)
  // tableaux de la feuille principale, en-têtes en première ligne ; calculated : colonnes calculées par en-tête (formule canonique)
  tables?: { range: string; name?: string; calculated?: Record<string, string> }[]; // ex. [{ range: 'A1:D7', name: 'Ventes', calculated: { Montant: '=[@Qté]*[@Prix]' } }]
  // tableaux croisés dynamiques construits à la création de la feuille. Forme courte : { source: 'A1:D13', dest: 'G1', rows: 'Région', cols?: 'Produit', value: 'Montant', agg: 'sum' | 'count' } ;
  // forme complète : { source: 'A1:D13' ou nom de tableau, dest, rows: ['Région', 'Vendeur'], cols: [], values: [{ field: 'Montant', agg: 'sum' | 'count' | 'average' | 'max' | 'min', show?: 'percentOfTotal' }],
  //   filter?: { field: 'Produit', items?: ['Stylo'] }, hidden?: [{ field: 'Région', items: ['Est'] }], sort?: [{ field: 'Région', order: 'desc', by?: 0 }] }
  pivots?: PivotSpec[];
}

export type CellSpec =
  | string
  | number
  | boolean // raccourci : '=SUM(A1:A3)' est une formule canonique
  | {
      v: string | number | boolean;
      en?: string | number | boolean; // valeur quand les fonctions sont en anglais
      format?: NumberFormatSpec;
      bold?: boolean;
      note?: string;
    };
```

**Règle d'écriture des formules** : toutes les formules des modules (feuilles, exercices, solutions, textes) sont écrites **une seule fois en syntaxe canonique anglaise** (`=SUMIF(A2:A10,">5",B2:B10)`). Le SDK les affiche dans la langue choisie par l'élève. Une formule canonique invalide fait échouer le test du module.

Les dates s'écrivent `{ v: '2026-03-12', format: 'date' }` : le SDK les convertit en numéro de série.

**Valeurs qui dépendent de la langue** : Excel reconnaît les noms de jours et de mois de sa propre langue (la recopie de « janvier » ne donne une série que dans un Excel français). `{ v: 'janvier', en: 'January' }` écrit « janvier » quand les fonctions sont en français et « January » en anglais. Les vérifications (`values`, `expected.values`, `ifValueEquals`) attendent aussi la valeur de la langue de l'élève. `en` doit avoir le même type que `v` et ne peut pas être une formule (les formules sont canoniques). Une cellule hors de la grille (`rows`, `cols`) rend la feuille invalide.

## 5. Composants de contenu

| Composant                                                         | Rôle                                                                                                                            |
| ----------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------------------------- |
| `<Step>`                                                          | Conteneur d'une étape (titre, mise en page)                                                                                     |
| `<P>`, `<Strong>`, `<List>`                                       | Typographie sobre                                                                                                               |
| `<Formula f="=SUM(A1:A3)" />`                                     | Affiche une formule dans la langue courante (police à chasse fixe, coloration des références)                                   |
| `<Fn name="SUMIF" />`                                             | Affiche un nom de fonction traduit : `SOMME.SI` ou `SUMIF`                                                                      |
| `<Bool value />`, `<Err code="VALUE" />`                          | `VRAI` / `#VALEUR!` selon la langue                                                                                             |
| `<Num value={2.5} />`                                             | Nombre au format de la langue (`2,5` / `2.5`)                                                                                   |
| `<DateValue iso="2026-03-12" />`                                  | Date telle que l'élève la tape : `12/03/2026` en français, `3/12/2026` en anglais (comme la saisie du simulateur)               |
| `<Sep />`                                                         | Le séparateur d'arguments courant (`;` / `,`)                                                                                   |
| `<Syntax fn="SUMIF" />`                                           | Bloc de syntaxe : `SOMME.SI(plage; critère; [somme_plage])`, arguments facultatifs entre crochets, noms d'arguments en français |
| `<Kbd>Ctrl</Kbd>`                                                 | Touche de clavier                                                                                                               |
| `<Callout type="astuce" \| "attention" \| "excel">`               | Encadré (« Dans Excel » sert à signaler une différence avec le simulateur)                                                      |
| `<DemoSheet spec={...} interactive?={false} highlight="B2:B5" />` | Petite feuille embarquée dans une explication, en lecture seule ou manipulable                                                  |
| `<CellRef a="B2" />`                                              | Référence cliquable qui met la cellule en surbrillance dans le simulateur                                                       |
| `<OpenSandbox />`                                                 | Bouton « Essayer dans le bac à sable »                                                                                          |

Tous ces composants réagissent au changement de langue sans rechargement.

**Aperçus de graphiques** (`@sdk/charts`) : `<ChartPreview chart={...} />` dessine un aperçu simplifié, non modifiable, d'un histogramme, de barres, de courbes, de secteurs ou d'un nuage de points. Ce n'est pas le rendu d'Excel (la légende le dit) : il sert à montrer l'allure d'un type de graphique. Quelques comportements d'Excel sont reproduits : dans un graphique en barres, la première catégorie est en bas et la première série en bas de chaque groupe ; les barres partent de zéro ; le premier secteur commence à midi et tourne dans le sens des aiguilles d'une montre. Quand le module fixe `axisMin` ou `axisMax`, le nom accessible du graphique donne les bornes de l'axe. Les nombres suivent la langue de l'élève, et un tableau masqué donne les données aux lecteurs d'écran.

```ts
interface ChartSpec {
  type: 'column' | 'bar' | 'line' | 'pie' | 'scatter';
  title: string;
  categories: string[]; // étiquettes (inutilisées pour le nuage de points)
  series: { name: string; values: number[]; x?: number[] }[]; // une seule série pour secteurs et nuage (x obligatoire)
  axisMin?: number; // bornes de l'axe des valeurs (défaut : 0 et un maximum arrondi)
  axisMax?: number;
  xTitle?: string;
  yTitle?: string;
}
```

La validation du module vérifie les aperçus : autant de valeurs que de catégories, noms de séries différents, bornes d'axe cohérentes, secteurs à total positif sans valeur négative et six au plus, pas de `yTitle` pour les barres.

## 6. Exercices

### 6.1 Type commun

```ts
interface ExerciseBase {
  id: string; // unique dans le module, stable (sert à la progression)
  title: string;
  instructions: RichText; // RichText = string avec balises {f:...} {fn:...} ou composant
  hints: RichText[]; // indices progressifs, du plus vague au plus précis
  solution: {
    explanation: RichText; // solution expliquée, affichée en dernier recours
    apply?: SolutionAction[]; // actions pour montrer la solution dans la feuille
  };
  points?: number; // défaut 1
}

type Exercise = FormulaExercise | ManipulationExercise | ChallengeExercise | QuizExercise;

type SolutionAction =
  | { set: Record<string, CellSpec> } // écrit des cellules (valeurs, formules, formats)
  | { select: string } // sélectionne une plage
  | { filter: { range: string; column: string; show: string[] } } // filtre range (en-tête compris) sur une colonne
  // sélectionne range puis lance la commande (features: { insertDelete: true })
  | { structure: 'insertRows' | 'deleteRows' | 'insertCols' | 'deleteCols' | 'hideRows' | 'unhideRows' | 'hideCols' | 'unhideCols'; range: string }
  | { columnWidth: string; px: number } // largeur de la colonne 'A' en pixels (features: { insertDelete: true })
  | { renameSheet: string; to: string } // features: { sheets: true }
  | { moveSheet: string; index: number } // position finale parmi les onglets
  | { defineName: string; refersTo: string } // ex. { defineName: 'TauxTVA', refersTo: 'Prix!$B$1' } (features: { names: true })
  | { conditional: ConditionalSpec } // ajoute une règle sur range, cellule active en haut à gauche (features: { conditional: true })
  | { moveRule: number; delta: -1 | 1 } // monte (-1) ou descend (+1) une règle de la feuille principale
  | { validation: ValidationSpec } // validation sur range, cellule active en haut à gauche (features: { validation: true })
  | { table: { range: string; name?: string } } // Mettre sous forme de tableau, en-têtes compris (features: { tables: true })
  | { renameTable: string; to: string } // renomme un tableau (features: { tables: true })
  | { pivot: PivotSpec } // crée un tableau croisé dynamique (features: { pivot: true })
  | { changePivot: { at: string; fields: PivotFieldsInput } } // change les champs du TCD qui contient la cellule at (forme courte ou complète)
  | { refreshPivot: string } // Actualiser, sur le TCD qui contient la cellule
  // saisies tapées dans l'ordre, comme l'élève (un tableau s'agrandit, une colonne calculée se remplit) ;
  // seulement du texte et des entiers : les décimaux et les formules dépendent de la langue
  | { type: Record<string, string> };

interface ConditionalSpec {
  range: string; // 'B2:B9'
  kind: 'greaterThan' | 'lessThan' | 'between' | 'equal' | 'textContains' | 'formula';
  values: string[]; // canoniques, écrites pour la cellule en haut à gauche : ['10'], ['=$B$1'], ['=$C2="En retard"']
  style: 'rougeClair' | 'jaune' | 'vert' | 'remplissageRouge' | 'texteRouge';
}

interface ValidationSpec {
  range: string; // 'B2:B9'
  kind: 'whole' | 'decimal' | 'date' | 'list';
  operator?: 'between' | 'notBetween' | 'equal' | 'notEqual' | 'greaterThan' | 'lessThan' | 'greaterOrEqual' | 'lessOrEqual';
  values?: string[]; // bornes canoniques : ['0', '20'], ['=DATE(2026,9,1)', '=$B$1']
  source?: string; // listes : 'Oui,Non' (séparateur anglais) ou '=$G$2:$G$5'
  dropdown?: boolean; // défaut true
  input?: { title: string; text: string }; // message de saisie
  error?: { title: string; text: string }; // alerte d'erreur (style Arrêt)
}
```

`RichText` accepte des balises légères interprétées dans la langue courante : `{f:=SUM(A1:A3)}` (formule), `{fn:SUMIF}` (nom de fonction), `{err:VALUE}`, `{bool:true}`, `{num:2.5}`, `{date:2026-03-12}` (date écrite comme l'élève la tape : 12/03/2026 en français, 3/12/2026 en anglais), `{kbd:F4}`, `{cell:F2}` (référence cliquable qui sélectionne la cellule dans la feuille de l'exercice). Les accolades sont comptées : `{f:=SUM({1,2})}` reste une seule balise. Une balise inconnue reste du texte. `{f:...}` accepte aussi un fragment (`{f:">100"}`) ; un texte qui ne se lit pas comme une formule est affiché tel quel.

### 6.2 Type 1 : saisie de formule vérifiée

```ts
interface FormulaExercise extends ExerciseBase {
  type: 'formula';
  sheet: SheetSpec;
  features?: FeatureFlags;
  target: string; // cellule ou plage où l'élève doit écrire, ex. 'D2' ou 'D2:D10'
  expected: ExpectedValues; // calculé à partir d'une formule de référence OU valeurs littérales
  rules?: {
    requireFunctions?: string[]; // canoniques ; vérifié dans l'AST
    requireNames?: string[]; // noms définis que chaque formule cible doit employer (casse indifférente)
    requireStructured?: boolean; // chaque formule cible emploie une référence structurée (Ventes[Montant], [@Prix]) ou un nom de tableau
    forbidFunctions?: string[];
    forbidHardcodedNumbers?: boolean | { allow: number[] }; // ex. autoriser 0 et 1
    requireFormula?: boolean; // défaut true : une constante est refusée
    requireAbsoluteRef?: string[]; // ex. ['B1'] doit apparaître en $B$1
    perturb?: Perturbation[]; // re-vérification avec données modifiées
    tolerance?: number; // défaut 0 (égalité stricte après arrondi à 15 chiffres)
  };
  diagnostics?: DiagnosticRule[]; // retours ciblés (voir 6.6), en plus des diagnostics par défaut
}

type ExpectedValues =
  | { formula: string } // ex. '=SUM(B2:B10)', évaluée dans la même feuille (et dans chaque perturbation)
  | { values: Record<string, CellSpec> };

interface Perturbation {
  set: Record<string, CellSpec>; // ex. { B3: 1234 }
  sheet?: string; // feuille modifiée (défaut : la feuille principale)
  label?: string; // pour le message : « … quand les ventes de mars changent »
}
```

Principe de validation : **on compare les valeurs calculées, pas le texte**. Toute formule équivalente est acceptée. Avec `expected.formula`, le résultat attendu est recalculé dans chaque scénario de perturbation : une formule juste « par hasard » (ex. `=150` ou une plage décalée qui donne le même total) est détectée. Un résultat qui déborde (`=UNIQUE(B2:B11)` en F2) est comparé sur toute sa plage de débordement : même taille, mêmes valeurs.

### 6.3 Type 2 : manipulation de feuille

```ts
interface ManipulationExercise extends ExerciseBase {
  type: 'manipulation';
  sheet: SheetSpec;
  features?: FeatureFlags;
  checks: SheetCheck[]; // tous doivent être vrais sur l'état final
}

type SheetCheck =
  | { kind: 'selection'; range: string } // la sélection courante est exactement cette plage
  | { kind: 'values'; cells: Record<string, CellSpec> }
  | { kind: 'formulaShape'; range: string; like: string } // ex. D2:D10 contient la recopie de '=B2*$B$1'
  | { kind: 'format'; range: string; format: NumberFormatSpec }
  | { kind: 'sorted'; range: string; by: { col: string; order: 'asc' | 'desc' }[]; header?: boolean }
  | { kind: 'filtered'; range: string; visibleRows: number[] } // lignes visibles après filtre
  | { kind: 'hidden'; rows?: number[]; cols?: string[] } // exactement ces lignes (1, 2…) et colonnes masquées à la main
  | { kind: 'sheets'; names: string[] } // les onglets, dans l'ordre
  | { kind: 'definedName'; name: string; range: string; sheet?: string } // le nom désigne cette plage (de la feuille principale par défaut)
  // les cellules de range ont l'aspect que leur donnerait like (une règle, ou plusieurs par priorité), maintenant et après chaque perturbation ;
  // sans style dans like, seul « mis en évidence ou non » est comparé
  | { kind: 'conditionalFormat'; range: string; like: ConditionalLike | ConditionalLike[]; perturb?: Perturbation[] }
  // les cellules de range acceptent et refusent les mêmes saisies que like (valeurs autour des bornes, éléments des listes),
  // maintenant et après chaque perturbation ; aucune validation hors de range ; messages exigés en option
  | { kind: 'validation'; range: string; like: Omit<ValidationSpec, 'range'>; perturb?: Perturbation[]; requireInputMessage?: boolean; requireErrorMessage?: boolean }
  // un tableau couvre exactement range (en-têtes compris) ; name optionnel, casse indifférente
  | { kind: 'table'; range: string; name?: string }
  // un TCD de la feuille principale a ces champs (casse indifférente) et montre l'état actuel de sa source (actualisé).
  // rows/cols : un champ ou la liste dans l'ordre ; valeurs : values (toutes, dans l'ordre ; field omis = n'importe quel champ compté)
  // ou la forme courte value + agg (value peut être omis avec agg 'count') ; filter : filtre du rapport (null : aucun ; omis : aucun élément masqué) ;
  // hidden : éléments décochés par champ (exact ; omis : aucun) ; sort : ordre d'un champ (by : indice d'une valeur) ;
  // at : la cellule où il doit commencer ; source : sa plage source exacte (en-têtes compris) ou le nom de son tableau
  | { kind: 'pivot'; rows: string | string[]; cols?: string | string[]; value?: string; agg?: PivotAgg;
      values?: { field?: string; agg: PivotAgg; show?: 'percentOfTotal' }[]; filter?: { field: string; items?: (string | number)[] } | null;
      hidden?: Record<string, (string | number)[]>; sort?: Record<string, { order: 'asc' | 'desc'; by?: number }>; at?: string; source?: string }
  | { kind: 'usedAction'; action: 'fillHandle' | 'f4' | 'copyPaste' | 'autosum' | 'sort' | 'filter' | 'format' | 'insertDelete' | 'hide' | 'columnWidth' | 'sheet' | 'name' | 'conditional' | 'table' | 'pivot' } // via l'historique
  | { kind: 'custom'; id: string; check: (s: SheetSnapshot, h: History) => CheckResult };
```

`formulaShape` compare les formules en notation **R1C1 relative interne** : `=B2*$B$1` en D2 et `=B3*$B$1` en D3 ont la même forme. C'est ce qui permet de vérifier une recopie et l'usage de `$`.

`custom` est une échappatoire réservée aux cas non couverts ; elle doit être testée dans le module. Le `SheetSnapshot` donne aussi `sheetNames`, `sheet`, `hiddenRows`, `hiddenCols`, `columnWidth('A')` (pixels, 110 par défaut), `conditionalRules` (les règles de la feuille principale, telles que le gestionnaire les liste) `tables` (nom et plage des tableaux de la feuille principale) et `pivots` (nom, plage et champs des tableaux croisés dynamiques).

La **feuille principale** est la première feuille de la `SheetSpec` (celle de `name`), même si l'élève l'a renommée, déplacée ou a changé d'onglet : les vérifications `values`, `formulaShape`, `expected` et les perturbations sans `sheet` y lisent leurs cellules.

Une feuille dont la solution renomme ou déplace des onglets doit nommer sa feuille principale (`name: 'Feuil1'`) : sinon son nom dépend de la langue des fonctions.

### 6.4 Type 3 : défi ou cas réel

```ts
interface ChallengeExercise extends ExerciseBase {
  type: 'challenge';
  context: RichText; // mise en situation (« Tu es assistant·e RH… »)
  sheet: SheetSpec; // jeu de données réaliste
  features?: FeatureFlags;
  tasks: ChallengeTask[]; // étapes, validées une à une, dans l'ordre
}

type ChallengeTask =
  | ({ kind: 'formula' } & Pick<FormulaExercise, 'target' | 'expected' | 'rules' | 'diagnostics'> & {
        instructions: RichText;
        hints: RichText[];
      })
  | ({ kind: 'manipulation' } & Pick<ManipulationExercise, 'checks'> & {
        instructions: RichText;
        hints: RichText[];
      })
  | ({ kind: 'answer' } & { question: RichText; answer: number | string; tolerance?: number }); // « Quel est le total ? »
```

La feuille est partagée entre les tâches : le résultat d'une tâche sert à la suivante.

### 6.5 Type 4 : QCM

```ts
interface QuizExercise extends ExerciseBase {
  type: 'quiz';
  question: RichText;
  sheet?: SheetSpec; // feuille de support facultative, en lecture seule
  chart?: ChartSpec; // aperçu de graphique affiché sous la question (§5)
  choices: { id: string; label: RichText; feedback?: RichText }[];
  correct: string[]; // plusieurs bonnes réponses possibles
  multiple?: boolean; // cases à cocher au lieu de boutons radio
  shuffle?: boolean; // défaut false : l'ordre écrit par l'auteur est gardé
}
```

Les indices s'appliquent aussi au QCM. `feedback` par choix explique pourquoi un mauvais choix est faux.

### 6.6 Diagnostics (retours ciblés)

Diagnostics **par défaut**, toujours actifs pour les formules :

| Code                          | Détection                                                                                                         | Message (exemple)                                                                                             |
| ----------------------------- | ----------------------------------------------------------------------------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `missing-equals`              | La saisie est du texte qui deviendrait une formule valide avec `=` devant                                         | « Une formule commence toujours par =. Sans lui, Excel prend ta saisie pour du texte. »                       |
| `wrong-language`              | La saisie contient des noms de fonctions ou séparateurs de l'autre langue                                         | « En mode français, la fonction s'appelle SOMME et les arguments sont séparés par ; »                         |
| `relative-should-be-absolute` | Après recopie, les cellules suivantes sont fausses et remplacer une référence par sa version absolue corrige tout | « La première cellule est juste, mais la recopie décale B1. Bloque-la avec $ (touche F4). »                   |
| `shifted-range`               | Une plage de la formule est décalée d'une ligne/colonne par rapport à la référence                                | « Ta plage commence en B3 : la première valeur (B2) est oubliée. »                                            |
| `hardcoded-value`             | Résultat juste mais formule sans référence ou contenant la valeur attendue                                        | « Le résultat est bon, mais tu as tapé le nombre. Utilise une référence pour que le calcul se mette à jour. » |
| `function-missing`            | `requireFunctions` non respecté                                                                                   | « Utilise la fonction SOMME.SI pour cet exercice. »                                                           |
| `constant-not-formula`        | Une constante à la place d'une formule                                                                            | « Tu as saisi une valeur. Écris une formule qui la calcule. »                                                 |
| `error-value`                 | La cellule contient une erreur                                                                                    | Message expliquant l'erreur obtenue (`#NOM?` : nom de fonction mal orthographié…)                             |

Les modules ajoutent des diagnostics propres :

```ts
type DiagnosticRule =
  | { kind: 'ifFormulaEquivalentTo'; formula: string; message: RichText } // erreur classique connue
  | { kind: 'ifValueEquals'; value: CellSpec; message: RichText }
  | { kind: 'custom'; id: string; detect: (ctx: DiagnosticContext) => RichText | null };
```

Exemple : pour SOMME.SI, `ifFormulaEquivalentTo: '=SUMIF(B2:B10,">5",A2:A10)'` → « Tu as inversé la plage du critère et la plage à additionner. »

### 6.7 Fonctionnalités du simulateur par exercice

```ts
interface FeatureFlags {
  edit?: boolean; // défaut true
  formulas?: boolean; // défaut true
  fillHandle?: boolean; // défaut true
  copyPaste?: boolean; // défaut true
  sort?: boolean; // défaut false
  filter?: boolean; // défaut false
  formats?: boolean; // défaut false (menu des formats de nombre)
  insertDelete?: boolean; // défaut false (insérer, supprimer, masquer des lignes/colonnes, largeur)
  sheets?: boolean; // défaut false (onglets : ajouter, renommer, déplacer)
  names?: boolean; // défaut false (créer et supprimer des noms : zone Nom, gestionnaire de noms)
  conditional?: boolean; // défaut false (mise en forme conditionnelle : règles, gestionnaire)
  validation?: boolean; // défaut false (validation des données : boîte de dialogue, Effacer tout)
  tables?: boolean; // défaut false (Mettre sous forme de tableau, nom du tableau)
  pivot?: boolean; // défaut false (tableaux croisés dynamiques : création, champs, Actualiser)
  autosum?: boolean; // défaut true
  autocomplete?: boolean; // défaut true (saisie semi-automatique des noms de fonctions)
}
```

## 7. Cycle de vie

```
Démarrage de l'app
  1. Découverte : import.meta.glob des manifest.ts (eager)
  2. Validation zod + contrôles croisés → ModuleRegistry
  3. Le catalogue affiche les modules valides

Ouverture d'un module
  4. import() dynamique de index.tsx (Suspense : « Chargement du module… »)
  5. Validation du ModuleDefinition (zod), compilation des formules canoniques
     (toutes les formules du module sont parsées : une erreur = module en erreur)
  6. Restauration : étape courante + brouillons depuis localStorage
  7. Rendu de l'étape courante dans une ErrorBoundary

Pendant le module
  8. Exercice : chaque « Vérifier » → validate() → progress.recordAttempt()
     Indice affiché → progress.recordHint() ; solution affichée → progress.recordSolutionViewed()
  9. Brouillon de la feuille sauvegardé (anti-rebond de 500 ms)

Fin
 10. « Terminer » sur la dernière étape → module « terminé » (l'élève n'est jamais bloqué ;
     chaque exercice garde son propre état réussi / à faire)
     (une étape d'explication est validée en la passant)
```

Un module n'a **pas** de hook d'initialisation libre ni d'accès au stockage : c'est le shell qui gère l'état. Cela garantit l'isolation et la reprise.

## 8. Hooks et utilitaires du SDK

| API                                            | Rôle                                                                                                          |
| ---------------------------------------------- | ------------------------------------------------------------------------------------------------------------- |
| `useFunctionLanguage(): 'fr' \| 'en'`          | Langue courante des fonctions                                                                                 |
| `useFormatFormula()`                           | `(canonical: string) => string` dans la langue courante                                                       |
| `fnName('SUMIF')`                              | Nom traduit (hors React)                                                                                      |
| `sheet.range('A2:A10')`, `sheet.col('B')`      | Petits utilitaires d'adresses                                                                                 |
| `data.salesDataset()`, `data.gradesDataset()`… | Jeux de données réalistes partagés (ventes, notes, stocks, RH, budget)                                        |
| `evaluateFormula(spec, formula)`               | Évalue une formule canonique sur une feuille, pour les tests de module                                        |
| `testExercise(exercise)`                       | Utilitaire Vitest : vérifie que la solution passe, que des erreurs classiques échouent avec le bon diagnostic |

## 9. Règles d'isolation

1. Imports autorisés : `@sdk/*`, `react`, et les fichiers **du dossier du module**. Tout le reste est interdit (ESLint `no-restricted-imports` + test de structure).
2. Pas d'accès direct à `localStorage`, `window.location`, `fetch`, ni aux variables globales.
3. Pas de CSS global : styles via les composants du SDK, ou un fichier `*.module.css` local.
4. Pas d'état partagé entre modules ; les données communes passent par `@sdk/data`.
5. Un module plante seul : ErrorBoundary par module et par étape.
6. Formules en syntaxe canonique uniquement ; textes en français ; tutoiement.

## 10. Exemple complet annoté

```ts
// src/modules/fonction-somme-si/manifest.ts
import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-somme-si',
  title: 'SOMME.SI et SOMME.SI.ENS', // titre en français ; affiché tel quel
  description: 'Additionner seulement les valeurs qui respectent une ou plusieurs conditions.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 110,
  durationMinutes: 25,
  prerequisites: ['fonctions-de-base'],
  tags: ['calculs conditionnels'],
  functionsCovered: ['SUMIF', 'SUMIFS'], // noms canoniques
  version: '1.0.0',
});
```

> Remarque : le titre contient des noms de fonctions français. Le titre étant de l'interface, il reste en français quelle que soit la langue des fonctions. **[Choix]** Pour les modules du parcours Fonctions, le catalogue affiche en plus `SUMIF / SUMIFS` en sous-titre quand la langue EN est choisie.

```tsx
// src/modules/fonction-somme-si/steps/01-principe.tsx
import { Step, P, Fn, Formula, Syntax, Callout } from '@sdk/content';

export default function Principe() {
  return (
    <Step title="Additionner sous condition">
      <P>
        <Fn name="SUMIF" /> additionne les cellules d'une plage qui respectent un critère.
      </P>
      <Syntax fn="SUMIF" />
      {/* Affiché en FR : =SOMME.SI(A2:A10;"Nord";C2:C10) ; en EN : =SUMIF(A2:A10,"Nord",C2:C10) */}
      <Formula f='=SUMIF(A2:A10,"Nord",C2:C10)' />
      <Callout type="attention">
        Le critère s'écrit entre guillemets, même pour un nombre avec un opérateur : <Formula f='">100"' />.
      </Callout>
    </Step>
  );
}
```

```ts
// src/modules/fonction-somme-si/exercises.ts
import type { Exercise } from '@sdk/exercises';
import { data } from '@sdk/data';

const sales = data.salesDataset({ rows: 9 }); // A1:D10 : Région, Vendeur, Mois, Montant

export const totalNord: Exercise = {
  type: 'formula',
  id: 'total-nord', // ne jamais renommer : sert de clé de progression
  title: 'Total de la région Nord',
  instructions: 'En {cell:F2}, calcule le total des montants de la région Nord avec {fn:SUMIF}.',
  sheet: { ...sales, cells: { ...sales.cells, F1: 'Total Nord' } },
  target: 'F2',
  expected: { formula: '=SUMIF(A2:A10,"Nord",D2:D10)' },
  rules: {
    requireFunctions: ['SUMIF'],
    forbidHardcodedNumbers: true,
    perturb: [{ set: { A3: 'Nord', D3: 999 }, label: 'quand une vente change de région' }],
  },
  diagnostics: [
    {
      kind: 'ifFormulaEquivalentTo',
      formula: '=SUMIF(D2:D10,"Nord",A2:A10)',
      message: 'Tu as inversé les plages : la première contient les régions, la dernière les montants.',
    },
  ],
  hints: [
    '{fn:SUMIF} a besoin de trois choses : où chercher, quoi chercher, quoi additionner.',
    'Les régions sont en A2:A10 et les montants en D2:D10.',
    'La formule a la forme {f:=SUMIF(A2:A10,"…",D2:D10)}.',
  ],
  solution: {
    explanation:
      '{f:=SUMIF(A2:A10,"Nord",D2:D10)} parcourt A2:A10, garde les lignes égales à « Nord » ' +
      '(sans tenir compte des majuscules) et additionne les montants correspondants de D2:D10.',
    apply: [{ set: { F2: '=SUMIF(A2:A10,"Nord",D2:D10)' } }],
  },
};

export const quizCritere: Exercise = {
  type: 'quiz',
  id: 'quiz-critere',
  title: 'Écrire un critère',
  question: 'Quel critère additionne les montants strictement supérieurs à 100 ?',
  choices: [
    { id: 'a', label: '{f:">100"}' },
    { id: 'b', label: '{f:>100}', feedback: 'Sans guillemets, Excel refuse la formule.' },
    { id: 'c', label: '{f:">=100"}', feedback: '>= inclut 100 lui-même.' },
  ],
  correct: ['a'],
  hints: ['Un critère avec un opérateur est un texte.'],
  solution: { explanation: 'Le critère est le texte {f:">100"} : opérateur puis valeur, entre guillemets.' },
};
```

```tsx
// src/modules/fonction-somme-si/index.tsx
import { defineModule } from '@sdk/module';
import Principe from './steps/01-principe';
import { totalNord, quizCritere } from './exercises';
import { data } from '@sdk/data';

export default defineModule({
  id: 'fonction-somme-si',
  steps: [
    {
      kind: 'explanation',
      id: 'principe',
      title: 'Le principe',
      Component: Principe,
      demo: data.salesDataset({ rows: 9 }),
    },
    { kind: 'exercise', id: 'total-nord', exercise: totalNord },
    { kind: 'exercise', id: 'quiz-critere', exercise: quizCritere },
  ],
  sandbox: data.salesDataset({ rows: 30 }),
});
```

```ts
// src/modules/fonction-somme-si/__tests__/exercises.test.ts
import { test } from 'vitest';
import { testExercise } from '@sdk/testing';
import { totalNord } from '../exercises';

test('total Nord', () => {
  testExercise(totalNord, {
    accepts: [
      '=SUMIF(A2:A10,"Nord",D2:D10)',
      '=SUMIF(A2:A10,"nord",D2:D10)',
      '=SUMIF($A$2:$A$10,"Nord",$D$2:$D$10)',
      { input: '=SOMME.SI(A2:A10;"Nord";D2:D10)', language: 'fr' },
    ],
    rejects: [
      { input: '=SUM(D2:D4)', diagnostic: 'function-missing' },
      { input: '=SUMIF(D2:D10,"Nord",A2:A10)', message: /inversé/ },
    ],
  });
});
```

`testExercise` vérifie d'abord que la solution officielle (`solution.apply`, ou `correct` pour un QCM) passe, puis chaque cas. Il lève une erreur qui liste tous les problèmes. Formats des réponses :

- exercice de formule ou tâche de formule d'un défi : le texte tapé dans toute la cible (comme Ctrl+Entrée), en syntaxe anglaise par défaut, ou `{ input, language: 'fr' }` ;
- QCM : la liste des ids cochés, par exemple `['b']` ;
- manipulation : une fonction `(store) => { ... }` (type `SheetAction`) qui agit sur la feuille, avec les fonctions en anglais par défaut, ou `{ input: action, language: 'fr' }` ; l'aide `area('A2:A13')` donne une plage pour `store.fill(...)` ou `store.selectArea(...)` ;
- tâche « réponse » d'un défi : le texte de la réponse (option `task` pour choisir la tâche).

Pour un exercice de formule, `testExercise` (comme l'application) refuse aussi une réponse obtenue en modifiant les données de départ, et une formule sans référence alors que la formule attendue en a (`=150`) donne le diagnostic `hardcoded-value`, même sans perturbation. Une valeur d'erreur Excel est acceptée si c'est le résultat attendu. Avec `expected.values`, chaque cellule de la cible doit avoir une valeur attendue.

Pour une tâche d'un défi, les autres tâches sont d'abord remplies avec la solution officielle (les tâches s'enchaînent). L'option `message` est comparée au texte tel que l'élève le lit avec les fonctions en français (`{err:REF}` devient `#REF!`, `{fn:SUM}` devient `SOMME`) et au texte brut. La solution officielle d'une manipulation compte comme ayant utilisé les actions demandées (`usedAction`). Avant une tâche de manipulation, les cellules des tâches précédentes sont remplies sans leurs formats : la mise en forme peut être ce que la tâche demande.

Dans une `CellSpec`, une formule peut porter un format (`{ v: '=EOMONTH(A2,0)', format: 'date' }`), et la chaîne vide `''` vide la cellule (utile dans `solution.apply`).

Une saisie refusée par le simulateur (syntaxe invalide) compte comme rejetée, sauf si un diagnostic ou un message est attendu.

## 11. Versionnement du SDK

- Le SDK suit semver interne (`SDK_VERSION`). Un module peut déclarer plus tard `sdkVersion` si le contrat évolue de manière incompatible.
- Ajouter un type d'exercice ou un composant = version mineure. Modifier un type existant = version majeure + migration des modules.
