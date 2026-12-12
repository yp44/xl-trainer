# Architecture de XL Trainer

> Statut : **proposition, à valider**. Ce document décrit le découpage de l'application, la structure des dossiers, les flux de données, la découverte des modules et la gestion des erreurs. Les choix techniques non imposés par le cahier des charges sont signalés par **[Choix]** et peuvent être discutés.

## 1. Vue d'ensemble

XL Trainer est une application **100 % front-end** (React + TypeScript strict + Vite), déployable sur n'importe quel hébergement statique. Elle se compose de cinq blocs, du plus bas niveau au plus haut :

```
┌──────────────────────────────────────────────────────────────┐
│ Modules pédagogiques  (src/modules/<id>/)                     │
│   n'importent QUE @sdk/*                                      │
├──────────────────────────────────────────────────────────────┤
│ SDK des modules       (src/sdk/)                              │
│   types, composants, validateurs, hooks : API publique stable │
├───────────────────────┬──────────────────────────────────────┤
│ Coquille (shell)      │ Simulateur de feuille                 │
│ (src/shell/)          │ (src/simulator/)                      │
│ catalogue, routage,   │ grille, barre de formule, sélection,  │
│ préférences, progrès  │ saisie, recopie, annulation, tri…     │
├───────────────────────┴──────────────────────────────────────┤
│ Modèle de classeur    (src/workbook/)                         │
│   cellules, formats, graphe de dépendances, recalcul, débord  │
├──────────────────────────────────────────────────────────────┤
│ Moteur de formules    (src/engine/)                           │
│   locale FR/EN → tokenizer → parser (AST) → évaluateur        │
│   TypeScript pur, sans React, sans DOM                        │
├──────────────────────────────────────────────────────────────┤
│ Persistance           (src/persistence/)                      │
│   localStorage versionné, migrations, export/import JSON      │
└──────────────────────────────────────────────────────────────┘
```

Principes directeurs :

1. **Le moteur est pur.** `src/engine` et `src/workbook` ne dépendent ni de React ni du DOM. Ils sont testables à 100 % en Node avec Vitest, et réutilisables (démo, simulateur, validation d'exercices).
2. **Exactitude avant couverture.** Toute fonctionnalité non implémentée renvoie un message explicite (« Cette fonctionnalité n'est pas disponible dans le simulateur ») plutôt qu'un résultat approximatif. Exemple : une fonction inconnue du moteur mais existante dans Excel n'affiche pas `#NOM?` (ce serait faux) mais un message « fonction non prise en charge ».
3. **Une seule source de vérité pour la langue.** La table de correspondance FR/EN (`src/engine/locale/`) sert au tokenizer, à l'affichage, aux messages d'aide et à la documentation. Elle est testée.
4. **Frontière stricte entre modules et application.** Les modules n'importent que `@sdk/*`. Règle vérifiée par ESLint.

## 2. Dépendances

| Dépendance                                                                                       | Rôle                                                                          | Remarque                                                                                                                                                        |
| ------------------------------------------------------------------------------------------------ | ----------------------------------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| `react`, `react-dom`                                                                             | UI                                                                            |                                                                                                                                                                 |
| (aucune) routage par le hash d'URL                                                               | Routage                                                                       | **[Choix]** petit routeur maison (`src/shell/router.ts`) sur `location.hash` : fonctionne sur tout hébergement statique sans réécriture d'URL, sans dépendance. |
| `zod`                                                                                            | Validation des manifestes, des exercices déclaratifs et des données importées |                                                                                                                                                                 |
| `vitest`, `@testing-library/react`, `@testing-library/user-event`, `jsdom`                       | Tests                                                                         |                                                                                                                                                                 |
| `eslint`, `typescript-eslint`, `eslint-plugin-react-hooks`, `eslint-plugin-jsx-a11y`, `prettier` | Qualité                                                                       | `jsx-a11y` aide à tenir l'objectif d'accessibilité.                                                                                                             |

**[Choix]** Pas de bibliothèque d'état global (Redux, Zustand…) : le classeur expose un petit _store_ maison consommé via `useSyncExternalStore`, et les préférences passent par un contexte React. Cela limite les dépendances et garde le moteur indépendant.

**[Choix]** Pas de MDX dans un premier temps : les étapes d'explication sont des composants TSX qui utilisent les composants du SDK (`<Step>`, `<Formula>`, `<DemoSheet>`…). MDX pourra être ajouté plus tard sans changer le contrat (un fichier MDX compile en composant React).

Aucune dépendance de calcul de tableur (HyperFormula, formula.js…) : le moteur est écrit à la main.

## 3. Structure des dossiers

```
xl-trainer/
├── docs/                         # Documents de conception (français)
├── scripts/
│   └── new-module.ts             # npm run new-module <id>
├── src/
│   ├── main.tsx                  # Point d'entrée Vite
│   ├── engine/                   # Moteur de formules (pur TS)
│   │   ├── locale/
│   │   │   ├── functions.ts      # Table FR/EN des fonctions (source unique)
│   │   │   ├── errors.ts         # Table FR/EN des erreurs
│   │   │   ├── locale.ts         # Conventions : séparateurs, VRAI/FAUX…
│   │   │   └── formatCodes.ts    # Codes de format (aaaa/yyyy…) pour TEXTE
│   │   ├── tokenizer.ts
│   │   ├── parser.ts             # Tokens → AST
│   │   ├── ast.ts                # Types de l'AST
│   │   ├── printer.ts            # AST/tokens → texte dans une langue
│   │   ├── values.ts             # Types de valeurs (nombre, texte, booléen, erreur, tableau, vide)
│   │   ├── coercion.ts           # Règles de conversion de type d'Excel
│   │   ├── compare.ts            # Comparaisons (insensibles à la casse, ordre des types)
│   │   ├── criteria.ts           # Critères de NB.SI & co (">5", jokers…)
│   │   ├── dates.ts              # Système de dates 1900 (dont le faux 29/02/1900)
│   │   ├── numberFormat.ts       # Formats de nombre, 15 chiffres significatifs
│   │   ├── evaluator.ts          # Évaluation d'un AST dans un contexte
│   │   ├── functions/            # Une famille de fonctions par fichier
│   │   │   ├── registry.ts
│   │   │   ├── math.ts           # SUM, ROUND…
│   │   │   ├── logical.ts        # IF, AND…
│   │   │   ├── lookup.ts         # VLOOKUP, XLOOKUP…
│   │   │   ├── text.ts
│   │   │   ├── date.ts
│   │   │   ├── statistical.ts
│   │   │   ├── conditional.ts    # COUNTIF(S), SUMIF(S)…
│   │   │   └── dynamic.ts        # FILTER, SORT, UNIQUE, SEQUENCE
│   │   └── __tests__/            # Suite de référence (entrée → résultat Excel)
│   ├── workbook/                 # Modèle de classeur (pur TS)
│   │   ├── address.ts            # A1 ↔ (ligne, colonne), plages
│   │   ├── workbook.ts           # Feuilles, cellules, noms définis
│   │   ├── dependencyGraph.ts    # Graphe de dépendances, tri topologique, cycles
│   │   ├── recalc.ts             # Recalcul incrémental
│   │   ├── spill.ts              # Débordement des tableaux dynamiques
│   │   ├── refAdjust.ts          # Ajustement des références (copie, recopie)
│   │   ├── structure.ts          # Insertion/suppression de lignes et colonnes, renommage de feuille
│   │   ├── autofill.ts           # Séries (nombres, dates, jours, mois)
│   │   ├── input.ts              # Interprétation de la saisie (« 12/03 », « 15 % »…)
│   │   ├── commands.ts           # Commandes annulables (pattern Command)
│   │   ├── history.ts            # Pile annuler/rétablir
│   │   └── store.ts              # Store observable pour React
│   ├── simulator/                # Composants React du tableur
│   │   ├── Spreadsheet.tsx       # Composant racine (grille + barres)
│   │   ├── Grid.tsx              # role="grid"
│   │   ├── FormulaBar.tsx
│   │   ├── NameBox.tsx
│   │   ├── CellEditor.tsx
│   │   ├── FillHandle.tsx
│   │   ├── keyboard.ts           # Raccourcis
│   │   ├── selection.ts
│   │   └── features.ts           # Activation des fonctionnalités par exercice
│   ├── sdk/                      # API publique pour les modules (alias @sdk)
│   │   ├── index.ts
│   │   ├── manifest.ts           # Schéma zod + type ModuleManifest
│   │   ├── module.ts             # Type ModuleDefinition
│   │   ├── content/              # Step, Formula, FunctionName, DemoSheet, Callout, Kbd…
│   │   ├── exercises/            # Types d'exercices + validateurs + diagnostics
│   │   ├── sheet.ts              # Description déclarative d'une feuille
│   │   └── hooks.ts              # useFunctionLanguage, useT…
│   ├── shell/                    # Application hôte
│   │   ├── App.tsx
│   │   ├── routes.tsx
│   │   ├── Header.tsx            # Retour catalogue + sélecteur Fonctions FR | EN
│   │   ├── catalogue/            # Liste, recherche, filtres
│   │   ├── module-page/          # Page module : explications + simulateur + exercices
│   │   ├── sandbox/              # Bac à sable
│   │   ├── settings/             # Export / import de la progression
│   │   ├── registry/             # Découverte et chargement des modules
│   │   ├── ErrorBoundary.tsx
│   │   └── i18n/fr.ts            # Textes de l'interface (français)
│   ├── persistence/
│   │   ├── storage.ts            # Accès localStorage protégé
│   │   ├── keys.ts               # Clés versionnées
│   │   ├── migrations.ts
│   │   └── exportImport.ts
│   ├── modules/
│   │   ├── _template/            # Gabarit copié par new-module (ignoré par la découverte)
│   │   ├── references-relatives-absolues/
│   │   │   ├── manifest.ts
│   │   │   ├── index.tsx         # export default defineModule({...})
│   │   │   ├── steps/
│   │   │   ├── exercises.ts
│   │   │   └── __tests__/
│   │   └── …
│   └── styles/
└── tests/e2e/                    # (optionnel, plus tard)
```

Alias TypeScript/Vite : `@sdk/*` → `src/sdk/*`. Il n'existe **pas** d'alias vers `shell`, `simulator`, `engine` ou `workbook` pour les modules : le SDK ré-exporte ce dont ils ont besoin.

## 4. Moteur de formules (`src/engine`)

### 4.1 Chaîne de traitement

```
texte saisi ──► tokenizer(locale) ──► tokens ──► parser ──► AST canonique
                                         │                     │
                                         └──► printer(locale) ◄┘  (affichage)
                                                               │
                                       evaluator(AST, contexte) ▼
                                                            Valeur
```

- **Tokenizer** paramétré par la locale (`fr` ou `en`) : séparateur d'arguments (`;` ou `,`), séparateur décimal (`,` ou `.`), noms de fonctions, booléens (`VRAI/FAUX` ou `TRUE/FALSE`), littéraux d'erreur (`#VALEUR!` ou `#VALUE!`). Il traduit immédiatement vers la forme canonique : un jeton de fonction porte le **nom anglais canonique**.
- **Parser** : descente récursive avec précédence (voir `FONCTIONS.md` §2), produit l'AST. Les nœuds : `number`, `string`, `boolean`, `error`, `cellRef`, `rangeRef`, `spillRef` (`A1#`), `name`, `unary`, `binary`, `postfix` (`%`), `call`. Chaque référence conserve ses indicateurs `$` colonne/ligne.
- **Printer** : régénère le texte dans la langue voulue. Pour une conversion **sans perte**, la cellule conserve la liste de jetons canoniques (espaces compris) et non seulement l'AST ; le printer réimprime ces jetons dans la locale cible. Ainsi `=SOMME( A1 ; 2,5 )` devient `=SUM( A1 , 2.5 )` en conservant les espaces.
- **Evaluator** : parcourt l'AST. Il reçoit un contexte qui fournit la lecture des cellules et plages (via le modèle de classeur), la date du jour (injectable pour les tests) et la feuille courante.

### 4.2 Valeurs

```ts
type Value =
  | { kind: 'number'; value: number }
  | { kind: 'string'; value: string }
  | { kind: 'boolean'; value: boolean }
  | { kind: 'error'; code: ErrorCode } // 'DIV0' | 'NA' | 'NAME' | 'VALUE' | 'REF' | 'NUM' | 'SPILL' | 'CALC' | 'NULL'
  | { kind: 'empty' } // cellule vide (≠ chaîne vide "")
  | { kind: 'array'; rows: Value[][] }; // résultat matriciel, avant débordement
```

Une **référence** est évaluée en `RangeValue` (pointeur vers des cellules) et non immédiatement en tableau : c'est indispensable pour distinguer « argument direct » et « argument plage » (SOMME ignore le texte d'une plage mais pas `SOMME("3")`). Chaque fonction déclare comment elle reçoit ses arguments (`scalar`, `range`, `any`) dans le registre.

### 4.3 Registre des fonctions

Chaque fonction est décrite une fois :

```ts
registerFunction({
  name: 'SUMIF', // nom canonique anglais
  minArgs: 2,
  maxArgs: 3,
  argKinds: ['range', 'scalar', 'range'],
  returnsArray: false,
  impl: sumif,
  source: 'https://support.microsoft.com/…', // documentation de référence
});
```

Le nom français vient de `locale/functions.ts`, jamais du registre. Un test vérifie que chaque fonction du registre possède une traduction et réciproquement.

Distinction importante :

- Fonction **inconnue d'Excel** (ex. `=SOMM(A1)`) → `#NOM?` comme dans Excel.
- Fonction **existante dans Excel mais absente du simulateur** (liste fournie dans `locale/functions.ts` avec un indicateur `supported: false`) → la saisie est refusée avec le message « La fonction X existe dans Excel mais n'est pas disponible dans ce simulateur. »

### 4.4 Nombres et précision

- Calcul en `number` JavaScript (IEEE 754 double), comme Excel.
- Affichage limité à 15 chiffres significatifs (`numberFormat.ts`).
- Les cas où Excel applique des corrections de précision non documentées sont listés dans `FONCTIONS.md` §7 et ne sont pas « inventés ».

## 5. Modèle de classeur (`src/workbook`)

### 5.1 Cellule

```ts
interface Cell {
  input: CellInput; // ce que l'élève a saisi, sous forme canonique
  value: Value; // valeur stockée/calculée
  format: NumberFormat; // Standard, Nombre, Monétaire, Pourcentage, Date, Texte
  spilledFrom?: Address; // si la cellule affiche une partie d'un débordement
}
type CellInput =
  | { kind: 'empty' }
  | { kind: 'constant'; value: Value } // nombre, texte, booléen, date (= nombre)
  | { kind: 'formula'; tokens: Token[]; ast: Ast }; // forme canonique
```

La **valeur stockée** et la **valeur affichée** sont toujours séparées : l'affichage est calculé à la volée par `numberFormat.format(value, format, locale)`.

### 5.2 Graphe de dépendances et recalcul

- À chaque modification de formule, on extrait ses références (cellules, plages, noms, références de débordement) et on met à jour le graphe _précédents ↔ dépendants_. Les plages sont indexées par intervalle pour éviter d'éclater `A1:A1048576` en un million de nœuds (les grilles du simulateur restent petites, mais la structure le permet).
- Recalcul : on marque « sales » les dépendants transitifs de la cellule modifiée, puis on les évalue dans l'ordre topologique.
- **Références circulaires** : détectées pendant le tri topologique (algorithme de Tarjan). Comportement adopté : comme Excel avec le calcul itératif désactivé, les cellules du cycle affichent `0` et un bandeau signale « Référence circulaire » avec l'adresse concernée. Voir `FONCTIONS.md` §7 pour les nuances à vérifier.
- Fonctions volatiles (`TODAY`, `NOW`) : recalculées à chaque recalcul. Dans les exercices, la date du jour est **figée** par l'exercice pour que la correction soit stable.

### 5.3 Débordement (tableaux dynamiques)

Une formule qui renvoie un tableau occupe une **plage de débordement** à partir de sa cellule. Avant d'écrire, `spill.ts` vérifie que toutes les cellules cibles sont vides (pas de saisie) et ne font pas partie d'un autre débordement. Sinon, la cellule d'ancrage vaut `#SPILL!` (`#PROPAGATION!` en français, à vérifier) et rien n'est écrit. Les cellules débordées ne sont pas modifiables (comme dans Excel, la saisie dans une cellule débordée provoque le `#SPILL!` de l'ancre). La référence `A1#` désigne la plage débordée courante.

### 5.4 Commandes et annulation

Toute modification passe par une **commande** (`SetCellInput`, `PasteRange`, `FillRange`, `SetFormat`, `SortRange`, `SetFilter`, `InsertRows`…) qui sait s'appliquer et s'inverser. `history.ts` garde les piles annuler/rétablir. Cela donne Ctrl+Z / Ctrl+Y gratuitement et permet aux exercices d'observer l'**historique** (ex. « l'élève a-t-il utilisé la poignée de recopie ? »).

### 5.5 Ajustement des références

`refAdjust.ts` décale les références relatives lors d'une copie ou d'une recopie et laisse intactes les parties précédées de `$`. Une référence qui sortirait de la feuille devient `#REF!` (comportement Excel). L'insertion et la suppression de lignes et de colonnes sont dans `structure.ts` : là, les `$` ne comptent pas, toute référence suit sa cellule (module « Lignes, colonnes et feuilles »).

## 6. Simulateur (`src/simulator`)

Composant `<Spreadsheet>` branché sur un `WorkbookStore` (`src/workbook/store.ts`) :

```tsx
const store = new WorkbookStore({ rows: 20, cols: 8, language: 'fr', features, today });
<Spreadsheet store={store} onEvent={handleEvent} />; // onEvent : sélection et actions, pour les exercices
```

- **Toute la logique est dans le store**, en TypeScript pur testé sans DOM : sélection et navigation clavier (Ctrl+flèches, Origine, Page suiv.…), saisie (y compris Ctrl+Entrée), presse-papiers (copier, couper avec suivi des références, coller en mosaïque, texte venant de l'extérieur), poignée de recopie (`autofill.ts`), Ctrl+D / Ctrl+R, somme automatique, formats, tri, filtre, onglets, annuler/rétablir par instantanés, journal des actions (`usedActions()`, pour la vérification `usedAction`). Le composant React ne fait que traduire les événements clavier et souris.
- La langue des fonctions est portée par le store (`store.setLanguage('en')`) ; les fonctionnalités par exercice aussi (`features`, voir `src/workbook/features.ts`).
- Grille rendue en DOM (pas de canvas) : les feuilles d'exercice sont petites (≈ 30 × 15), le DOM est accessible et testable avec Testing Library.
- Rôles ARIA : `grid`, `row`, `columnheader`, `rowheader`, `gridcell`, `aria-selected` ; cellule active seule focusable (tabindex itinérant).
- Édition : mode Entrer (les flèches valident, ou pointent une référence après un opérateur) et mode Modifier (F2 : les flèches déplacent le curseur) ; références colorées dans la grille ; F4 ; saisie semi-automatique des fonctions ; bulle d'erreur avec « Corriger pour moi » pour une formule écrite dans l'autre langue.
- Les fonctionnalités désactivées sont **grisées** avec une info-bulle « Désactivé pour cet exercice ».
- **Refus explicites** plutôt qu'un comportement approximatif : série à pas irrégulier (tendance), série de dates par mois, heure seule, texte avec chiffres non finaux, tri d'une plage avec formules, collage d'une forme différente, déplacement qui coupe une plage référencée, opérations sur des lignes masquées par un filtre (sauf Suppr et copier, documentés), opérations sur plusieurs cellules dont certaines sont masquées à la main, copie d'une partie de plage de débordement.
- Reporté : info-bulle de syntaxe (noms d'arguments FR à vérifier, §8.1 n° 2 de FONCTIONS.md), menu contextuel (Maj+F10) hors en-têtes et onglets, couleurs des références dans la barre de formule (elles sont affichées dans la grille).

## 7. Coquille (`src/shell`)

Routes (hash) :

| Route                   | Écran                                    |
| ----------------------- | ---------------------------------------- |
| `#/`                    | Catalogue                                |
| `#/module/:id`          | Page module (reprend à l'étape en cours) |
| `#/module/:id/etape/:n` | Étape précise                            |
| `#/module/:id/fin`      | Fin de module                            |
| `#/bac-a-sable`         | Bac à sable vide                         |
| `#/bac-a-sable/:id`     | Bac à sable avec les données du module   |
| `#/progression`         | Export / import / réinitialisation       |

Le shell fournit aux modules, via le SDK : la langue des fonctions (`FunctionLanguageProvider`), l'ouverture du bac à sable et la mise en surbrillance d'une cellule (`ModuleHostContext`), et le cadre visuel. Les progrès sont enregistrés par le shell lui-même : un module n'y a pas accès.

Implémentation (phase 3) :

- `App.tsx` : état partagé (`ShellContext` : registre, stockage, progrès, langue), en-tête, bandeau de stockage dégradé, message de changement de langue (4 s).
- `router.ts` : routes ci-dessus, lues dans `location.hash` (événement `hashchange`).
- `catalogue/` : recherche (`search.ts`, sans accents ni casse, noms de fonctions dans les deux langues), filtres, cartes, lien « Reprendre ».
- `module/` : `useModule` (import dynamique, validation, cache), `ModulePage` (étapes, barre de progression, bandeau de prérequis non bloquant), `ExerciseRunner` (Vérifier, indices, solution, recommencer, brouillon), `ModuleEnd`, `ErrorBoundary`.
- `sandbox/`, `progress/` : bac à sable (50 × 26, toutes les fonctionnalités, sauvegarde automatique) et Ma progression.

**[Choix]** « Terminer » sur la dernière étape marque le module terminé, même si des exercices restent à faire : l'élève n'est jamais bloqué. L'écran de fin affiche le nombre d'exercices réussis, et chaque exercice garde son propre état.

## 8. Découverte et chargement des modules

### 8.1 Découverte (au démarrage, synchrone)

```ts
// src/shell/registry/discover.ts
const manifestFiles = import.meta.glob<{ default: unknown }>(
  ['../../modules/*/manifest.ts', '!../../modules/_*/manifest.ts'],
  { eager: true },
);
const loaders = import.meta.glob<{ default: unknown }>([
  '../../modules/*/index.tsx',
  '!../../modules/_*/index.tsx',
]);
```

- Les **manifestes** sont chargés immédiatement (petits fichiers, nécessaires au catalogue).
- Le **contenu** (`index.tsx`) est chargé à la demande par `import()` dynamique : Vite génère un _chunk_ par module.
- Les dossiers commençant par `_` (gabarit) sont ignorés.

### 8.2 Validation

Chaque manifeste passe par le schéma zod du SDK. Contrôles supplémentaires après validation de l'ensemble :

- `id` égal au nom du dossier ;
- `id` unique ;
- prérequis existants (sinon avertissement, pas d'erreur bloquante) ;
- absence de cycle dans les prérequis.

Résultat : un `ModuleRegistry` qui contient des entrées `ok` et des entrées `invalid` (avec la liste des problèmes). Le catalogue affiche les modules valides ; les modules invalides sont exclus et leurs problèmes sont journalisés dans la console. Les avertissements (prérequis absent, cycle) sont journalisés aussi.

### 8.3 Chargement

```
clic sur une carte
   → route #/module/:id
   → <ModulePage id>
       → useModule(entry) : loaders[id]()       // import dynamique, « Chargement du module… »
       → validateModuleDefinition(def, manifest.id)
            (id = manifeste, ids d'étapes uniques, toutes les formules canoniques parsées,
             adresses et plages valides, fonctions connues, bonne réponse de QCM parmi les choix)
       → rendu de l'étape courante dans une ErrorBoundary
```

Un import qui échoue n'est pas mis en cache : une nouvelle visite réessaie. Une définition invalide met tout le module en erreur (le détail s'affiche en mode développement).

## 9. Persistance (`src/persistence`)

Clés `localStorage` versionnées :

| Clé                                          | Contenu                                                                                                   |
| -------------------------------------------- | --------------------------------------------------------------------------------------------------------- |
| `xltrainer.v1.prefs`                         | `{ functionLanguage: 'fr' \| 'en', ... }`                                                                 |
| `xltrainer.v1.progress`                      | Progrès par module : étape courante, exercices réussis, tentatives, indices utilisés, solution vue, dates |
| `xltrainer.v1.sandbox.<moduleId>`            | Contenu du bac à sable (facultatif)                                                                       |
| `xltrainer.v1.draft.<moduleId>.<exerciseId>` | Exercice en cours (état de la feuille), pour reprendre après rechargement                                 |

- Les progrès sont indexés par `moduleId` + `exerciseId` + **version majeure du module** : si un module change de version majeure, les anciens résultats sont mis de côté sous la clé `<id>@v<majeure>` (conservés, non comptés) et le module repart à zéro. Une fusion à l'import ne mélange jamais deux versions majeures.
- Un brouillon contient la version du module (`{ moduleVersion, sheet, tasks? }`) : un brouillon d'une autre version est ignoré. « Refaire les exercices » efface les brouillons du module. Les feuilles d'un brouillon sont associées par position, car le nom par défaut (`Feuil1` / `Sheet1`) dépend de la langue choisie à la création.
- Plusieurs onglets : l'événement `storage` recharge les progrès, pour qu'un onglet n'écrase pas ce qu'un autre a enregistré.
- `migrations.ts` : au démarrage, si une clé `v(N-1)` existe sans `vN`, on applique la migration puis on écrit `vN`.
- Accès protégé : `localStorage` indisponible (navigation privée stricte) ou plein → l'application fonctionne en mémoire et affiche un bandeau discret « Ta progression ne pourra pas être enregistrée ».
- **Export** : un fichier `xltrainer-progression-AAAA-MM-JJ.json` `{ format: 'xltrainer-progress', schemaVersion: 1, exportedAt, prefs, progress }`.
- **Import** : validation zod, migration si besoin, aperçu (« 12 modules, 48 exercices réussis »), puis choix **Remplacer** ou **Fusionner** (fusion : on garde, par exercice, l'état le plus avancé).

## 10. Gestion des erreurs

| Niveau                              | Mécanisme                                                          | Effet pour l'élève                                                                                                                                              |
| ----------------------------------- | ------------------------------------------------------------------ | --------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| Formule de l'élève                  | Valeurs d'erreur Excel (`#VALEUR!`…)                               | Comportement Excel normal, c'est pédagogique                                                                                                                    |
| Syntaxe invalide                    | Le parser renvoie une erreur localisée (position)                  | Message Excel-like « Il y a un problème avec cette formule », plus une aide en français (langue, `;` vs `,`, parenthèse manquante) ; la saisie reste en édition |
| Fonctionnalité non simulée          | `UnsupportedFeatureError`                                          | Message clair, rien n'est calculé de travers                                                                                                                    |
| Manifeste invalide                  | zod au démarrage                                                   | Module exclu, catalogue intact                                                                                                                                  |
| Module qui plante (import ou rendu) | `ErrorBoundary` autour de chaque module, et autour de chaque étape | « Ce module a rencontré un problème » + bouton « Retour au catalogue » ; les autres modules fonctionnent                                                        |
| Exercice déclaratif invalide        | `validateModuleDefinition` au chargement du module                 | Le module entier s'affiche en erreur (une formule canonique fausse est un bug d'auteur, détecté aussi par le test du module)                                    |
| Erreur interne du moteur            | `try/catch` dans l'évaluateur, journalisée                         | La cellule affiche un indicateur d'erreur interne (jamais une fausse valeur Excel)                                                                              |
| Stockage                            | Voir §9                                                            | Mode mémoire + bandeau                                                                                                                                          |

## 11. Flux de données d'un exercice

```
ModuleDefinition.exercises[i] (déclaratif)
   │
   ▼
ExerciseRunner (SDK)
   ├── crée un WorkbookStore à partir de exercise.sheet
   ├── rend <Spreadsheet features=exercise.features>
   ├── rend le panneau consigne / Vérifier / Indices / Solution
   │
   │  clic « Vérifier »
   ▼
validate(exercise, workbookSnapshot, history)
   ├── checks (valeurs, fonctions utilisées, valeurs codées en dur, perturbation…)
   └── diagnostics (= manquant, $ oublié, plage décalée, mauvaise langue…)
   │
   ▼
Résultat { ok, feedback[] } ──► affichage ──► progress.recordAttempt(...)
```

La **perturbation** (re-vérifier après modification des données sources) se fait sur une **copie** du classeur : l'élève ne voit pas ses données changer.

## 12. Qualité

- `npm run build`, `npm run lint`, `npm test` doivent passer.
- ESLint, règle de frontière pour `src/modules/**` :

```js
{
  files: ['src/modules/**'],
  rules: {
    'no-restricted-imports': ['error', {
      patterns: [
        { group: ['**/shell/**', '**/simulator/**', '**/engine/**', '**/workbook/**', '**/persistence/**'],
          message: 'Un module ne peut importer que @sdk/*.' },
        { group: ['../*', '!./**'], message: 'Pas d\'import hors du dossier du module.' },
      ],
    }],
  },
}
```

Un test complémentaire parcourt `src/modules/*` et vérifie qu'aucun module n'importe un autre module.

- Couverture visée : moteur ≥ 95 % des lignes ; validateurs d'exercices 100 % des types.
- Chaque règle Excel non évidente est commentée dans le code avec sa source (lien vers la documentation Microsoft).

## 13. Points ouverts à valider

1. Mode EN : conventions d'affichage **anglais (États-Unis)** (dates `m/d/yyyy`, séparateur de milliers `,`) ou **anglais (Royaume-Uni)** (`dd/mm/yyyy`) ? Proposition : États-Unis, car c'est la référence des documentations Microsoft en anglais. Le format de date suit alors la langue choisie.
2. `HashRouter` (URL avec `#`) acceptable ? L'alternative exige une configuration de l'hébergeur.
3. Pas de MDX en v1 (étapes en TSX) : acceptable ?
