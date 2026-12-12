# Créer un module

Ce guide explique, pas à pas, comment ajouter un module pédagogique à l'application. Un module vit entièrement dans son dossier `src/modules/<identifiant>/` : tu n'as rien à modifier dans la coquille (catalogue, navigation, progression), il est découvert automatiquement.

La référence complète des types et des options est dans [MODULE_SDK.md](MODULE_SDK.md). Ce guide suit l'ordre dans lequel on écrit un module.

## 1. Avant de commencer

- Vérifie dans [CATALOGUE.md](CATALOGUE.md) que le module n'existe pas déjà et repère ses prérequis.
- Choisis un identifiant en kebab-case : minuscules sans accent, chiffres et tirets, par exemple `fonction-somme-si`. Il sert de nom de dossier et de clé de progression : **il ne change plus** une fois le module publié.
- Règle d'or du projet : tout ce que l'application simule doit se comporter exactement comme Excel 365. En cas de doute sur un résultat, vérifie-le dans Excel. Mieux vaut un exercice en moins qu'un exercice faux.

## 2. Créer le dossier

```bash
npm run new-module fonction-somme-si
```

La commande :

1. vérifie le format de l'identifiant et refuse un dossier qui existe déjà ;
2. copie le gabarit `src/modules/_template/` dans `src/modules/fonction-somme-si/` ;
3. remplace l'identifiant du gabarit (`mon-module`) dans tous les fichiers.

Le nouveau module est aussitôt valide : il apparaît dans le catalogue (`npm run dev`) et passe les tests (`npm test`). Il contient un exemple complet (une liste de courses) que tu vas remplacer par ton contenu. **Attention** : rien n'empêche de publier l'exemple tel quel, avec le titre « Mon module : … ». Remplace-le avant de proposer ton module.

```
src/modules/fonction-somme-si/
├── manifest.ts        # Métadonnées pour le catalogue
├── index.tsx          # La suite des étapes
├── data.ts            # Les feuilles de données
├── exercises.ts       # Les exercices (un exemple de chaque type)
├── steps/             # Les explications
│   ├── 01-introduction.tsx
│   └── 02-total.tsx
└── __tests__/
    └── exercises.test.ts
```

Chaque fichier est commenté : lis les commentaires du gabarit en même temps que ce guide.

## 3. Remplir le manifeste

Dans `manifest.ts`, renseigne :

- `title` et `description`, en français ;
- `level` (`debutant` ou `intermediaire`) et `path` (`debutant`, `intermediaire` ou `fonctions`) ;
- `order`, la position dans le parcours ;
- `durationMinutes`, `tags` et `prerequisites` (identifiants de modules qui existent déjà ; un test le vérifie) ;
- `functionsCovered`, en noms anglais canoniques (`SUMIF`), pour la recherche du catalogue. Un nom que le moteur ne connaît pas rend le module invalide : il n'apparaît pas dans le catalogue ;
- `version` : laisse `1.0.0` pour la première version.

## 4. Préparer les données

Dans `data.ts`, décris les feuilles avec un `SheetSpec` ([MODULE_SDK.md §4](MODULE_SDK.md#4-décrire-une-feuille-sheetspec)) :

- `cells` : les valeurs de départ, par adresse (`A1: { v: 'Article', bold: true }`) ;
- `locked` : les plages que l'élève ne peut pas modifier (les données) ;
- `formats` : le format des cellules vides que l'élève remplira (`{ 'D2:D7': 'currency' }`).

Les jeux de données du SDK (`data.salesDataset`, `data.gradesDataset` de `@sdk/data`) sont réutilisables. Des données réalistes et en français aident l'élève.

## 5. Écrire les explications

Une étape d'explication est un composant dans `steps/`. Il n'utilise que les composants de `@sdk/content` : `Step`, `P`, `Formula`, `Fn`, `Callout`, `Kbd`, `List`…

- Une idée par étape, **120 mots au plus** (un test le vérifie).
- Écris les formules en syntaxe anglaise : `<Formula f="=SUM(D2:D6)" />` s'affiche `=SOMME(D2:D6)` quand l'élève choisit les fonctions en français.
- Tutoie l'élève.

Déclare chaque étape dans `index.tsx`, avec une feuille de démonstration (`demo`) si elle aide.

## 6. Écrire les exercices

Dans `exercises.ts`, choisis le type qui correspond à ce que tu veux faire pratiquer ([MODULE_SDK.md §6](MODULE_SDK.md#6-exercices)) :

| Type           | L'élève…                                         | Validé par                                                        |
| -------------- | ------------------------------------------------ | ----------------------------------------------------------------- |
| `formula`      | écrit une formule dans une ou plusieurs cellules | la valeur, comparée à celle de la formule attendue, et des règles |
| `quiz`         | coche une ou plusieurs réponses                  | la liste des bonnes réponses                                      |
| `manipulation` | agit sur la feuille (recopie, tri, filtre…)      | des vérifications (`values`, `sorted`, `usedAction`…)             |
| `challenge`    | enchaîne plusieurs tâches sur un cas concret     | chaque tâche, dans l'ordre                                        |

Conseils :

- Écris les formules attendues en syntaxe anglaise canonique, une seule fois.
- Ajoute des `perturb` : la formule de l'élève est rejouée avec d'autres données, ce qui refuse un résultat tapé à la main ou une formule qui ne marche que par hasard.
- Ajoute des `diagnostics` pour les erreurs fréquentes, avec un message qui explique l'erreur sans donner la réponse.
- Donne des indices progressifs, du plus général au plus précis ; le dernier peut donner la formule.
- L'`id` d'un exercice ne change jamais après publication.
- Ne demande une fonction précise (`requireFunctions`) que si l'énoncé la nomme.

## 7. Tester

Dans `__tests__/exercises.test.ts`, appelle `testExercise` pour chaque exercice. Il vérifie que la solution officielle est acceptée, puis chaque réponse :

- `accepts` : les bonnes réponses, y compris les variantes (ordre des opérandes, saisie en français) ;
- `rejects` : les erreurs fréquentes, avec le diagnostic ou le message attendu.

Lance :

```bash
npm test          # tous les tests, dont les vérifications communes à tous les modules
npm run lint
npm run typecheck
```

Les tests communs (`src/modules/__tests__/modules.test.tsx`) vérifient aussi ton module : définition valide, prérequis existants, indices et solutions présents, explications affichables en français et en anglais et courtes.

## 8. Vérifier dans le navigateur

```bash
npm run dev
```

Ouvre le catalogue, trouve ton module, fais chaque exercice en te trompant exprès, et vérifie les messages. Essaie le bouton FR | EN.

## 9. Faire évoluer un module publié

- Correction de texte ou nouvel exercice : augmente la version mineure (`1.1.0`). La progression est conservée, mais les exercices en cours (brouillons non validés) sont effacés à tout changement de version.
- Exercice modifié de façon incompatible ou supprimé : augmente la version majeure (`2.0.0`). L'ancienne progression est archivée et l'élève repart de zéro sur ce module ([ARCHITECTURE.md §9](ARCHITECTURE.md#9-persistance-srcpersistence)).
- Ne renomme jamais l'identifiant du module ni celui d'un exercice.

## Récapitulatif

1. `npm run new-module <identifiant>`
2. `manifest.ts`
3. `data.ts`
4. `steps/` et `index.tsx`
5. `exercises.ts`
6. `__tests__/exercises.test.ts`, puis `npm test`
7. `npm run dev` pour vérifier dans le navigateur
