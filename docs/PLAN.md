# Plan du projet XL Trainer

> Plan de réalisation par phases. Chaque phase se termine par une pull request relue et validée avant de passer à la suivante. Les détails techniques sont dans les autres documents de `docs/`.

## Vue d'ensemble

| Phase | Objet | Statut |
|---|---|---|
| 0 | Documents de conception | ✅ Livré (PR 1), **en attente de validation** |
| 1 | Moteur de formules et sa suite de tests | ○ À faire |
| 2 | Simulateur de feuille (grille, barre de formule, interactions) | ○ À faire |
| 3 | Coquille, SDK des modules, chargement et persistance | ○ À faire |
| 4 | 5 modules complets | ○ À faire |
| 5 | Gabarit de module, script `new-module`, guide de création | ○ À faire |
| Plus tard | Autres modules du catalogue, fonctionnalités coûteuses | ○ Non planifié |

Critères communs à toutes les phases à partir de la phase 1 : `npm run build`, `npm run lint` et `npm test` passent sans erreur ; chaque règle Excel non évidente est commentée avec sa source.

## Phase 0 : conception

**Livrables** (dans `docs/`) :
- `ARCHITECTURE.md` : découpage, dossiers, flux de données, découverte des modules, gestion des erreurs.
- `MODULE_SDK.md` : contrat d'un module, types d'exercices, isolation, exemple complet.
- `CATALOGUE.md` : tous les modules (débutant, intermédiaire, fonctions), ordre justifié, coût de simulation.
- `FONCTIONS.md` : table FR/EN, règles de calcul, liste des cas à vérifier dans Excel.
- `UX.md` : écrans, maquettes texte, raccourcis, accessibilité.
- `PLAN.md` : ce document.

**Décisions attendues avant la phase 1** :
1. Conventions d'affichage du mode EN : États-Unis (proposé) ou Royaume-Uni.
2. Routage avec `#` dans l'URL (proposé) pour l'hébergement statique.
3. Étapes d'explication en TSX, sans MDX en v1 (proposé).
4. Modules de la phase 4 : modules de compétences (proposé) ou fiches de fonctions.
5. Tutoiement (proposé) ou vouvoiement.

## Phase 1 : moteur de formules

**Objectif** : un moteur en TypeScript pur, sans React, exact sur toutes les fonctions enseignées.

**Contenu** :
- Initialisation du projet : Vite, React, TypeScript strict, Vitest, ESLint, Prettier, alias `@sdk`.
- `src/engine/locale/` : table FR/EN des fonctions, erreurs, booléens et séparateurs ; tests de bijection.
- Tokenizer (FR et EN), parser vers AST canonique, printer (conversion de langue sans perte).
- Valeurs, conversions de type, comparaisons, critères (`">5"`, jokers), dates (système 1900), formats de nombre (15 chiffres significatifs).
- Évaluateur et registre des fonctions : toutes les fonctions de `FONCTIONS.md` §4.
- `src/workbook/` : modèle de classeur, graphe de dépendances, recalcul, références circulaires, débordement des tableaux dynamiques, ajustement des références.
- Messages d'aide en français (mauvaise langue, séparateur, parenthèse manquante).

**Définition de terminé** :
- Suite de tests de référence : chaque fonction et chaque règle de `FONCTIONS.md`, exécutée dans les deux langues.
- Chaque ✅ de `FONCTIONS.md` relié à sa page de documentation Microsoft ; sinon basculé en 🔎.
- Les cas non vérifiés sont marqués `UNVERIFIED #n` et listés dans un rapport.
- Couverture du moteur ≥ 95 % des lignes.

## Phase 2 : simulateur de feuille

**Objectif** : un tableur React accessible qui se comporte comme Excel sur tout ce qu'il propose.

**Contenu** :
- Grille (`role="grid"`), en-têtes, taille configurable, zone Nom, barre de formule avec références colorées et info-bulle de syntaxe.
- Sélection souris et clavier (flèches, Maj, Ctrl), saisie et édition (F2, Entrée, Tab, Échap, Suppr), interprétation de la saisie.
- Copier/coller, poignée de recopie avec ajustement des références, séries simples, F4.
- Annuler/rétablir (commandes réversibles).
- Formats de nombre (Standard, Nombre, Monétaire, Pourcentage, Date, Texte), alignement par défaut.
- Tri et filtre simples.
- Activation des fonctionnalités par exercice.

**Définition de terminé** : tests Testing Library pour chaque interaction et chaque raccourci ; navigation entièrement au clavier ; contraste AA vérifié.

## Phase 3 : coquille, SDK, chargement et persistance

**Contenu** :
- SDK (`src/sdk/`) : schéma du manifeste (zod), `defineModule`, composants de contenu (`Formula`, `Fn`, `Syntax`, `DemoSheet`…), les 4 types d'exercices, validateurs, diagnostics, utilitaires de test.
- Découverte des modules (`import.meta.glob`), validation, chargement à la demande, ErrorBoundary par module et par étape.
- Règle ESLint `no-restricted-imports` et test de structure des modules.
- Écrans : catalogue (recherche, filtres, états, avertissement de prérequis), page module, bac à sable, Ma progression.
- En-tête avec sélecteur Fonctions FR | EN, conversion immédiate partout.
- Persistance `localStorage` versionnée, migrations, export et import JSON (fusion ou remplacement), mode dégradé sans stockage.

**Définition de terminé** : un module de démonstration minimal se charge ; un manifeste invalide et un module qui plante n'empêchent pas le catalogue de fonctionner ; chaque type d'exercice a ses tests de validation.

## Phase 4 : 5 modules complets

Proposition (à confirmer, voir décision 4) :

| Module | Démontre |
|---|---|
| Références relatives, absolues et mixtes | Formule, manipulation (F4, recopie), défi, QCM |
| Fonctions de base et somme automatique | Changement de langue FR/EN |
| Fonctions logiques (SI) | Formule, défi, QCM |
| Calculs conditionnels (NB.SI, SOMME.SI) | Critères, perturbation, diagnostics |
| Fonctions de recherche (RECHERCHEX) | Fonctions Microsoft 365, cas réel |

**Définition de terminé** : les 4 types d'exercices sont présents ; chaque exercice a un test qui vérifie que sa solution passe et que les erreurs classiques donnent le bon message ; textes relus (français correct, tutoiement constant).

## Phase 5 : outillage pour créer des modules

**Contenu** :
- `src/modules/_template/` : gabarit complet et commenté.
- `npm run new-module <id>` : copie le gabarit, renomme l'identifiant, vérifie le format de l'id.
- `docs/CREER_UN_MODULE.md` : guide pas à pas en français.

**Définition de terminé** : créer un module à partir du gabarit, sans toucher à la coquille, le fait apparaître dans le catalogue et passer les tests.

## Plus tard

- Les autres modules de `CATALOGUE.md` (débutant, intermédiaire, fiches de fonctions).
- Fonctionnalités coûteuses, chacune dans une phase dédiée : insertion/suppression de lignes et colonnes, plusieurs feuilles et noms définis, mise en forme conditionnelle, validation des données, fonction TEXTE complète, tableaux structurés, graphiques, tableaux croisés dynamiques.
- Vérification manuelle dans Excel des cas listés dans `FONCTIONS.md` §8, et correction du moteur si besoin.
