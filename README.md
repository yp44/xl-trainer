# XL Trainer

Une application web pour apprendre Excel en pratiquant : des leçons courtes, un vrai tableur dans la page, et des exercices corrigés automatiquement avec des explications quand la réponse est fausse.

L'objectif est de se comporter exactement comme Excel 365 : une fonction ou une manipulation qui n'est pas simulée fidèlement n'est pas proposée. Les quelques comportements qui restent à confirmer dans Excel sont listés par `npm run report:unverified`.

![Le catalogue des modules](docs/images/catalogue.png)

## Ce qu'on y trouve

- **Des modules pédagogiques**, rangés par parcours (débutant, intermédiaire) : références relatives et absolues, fonctions de base, fonctions logiques, calculs conditionnels, fonctions de recherche.
- **Un tableur intégré** : saisie de formules, recopie avec la poignée, copier-coller, somme automatique, tri, filtre et formats de nombre (selon l'exercice), annuler et rétablir.
- **Quatre types d'exercices** : formule à écrire, QCM, manipulation dans la feuille, défi en plusieurs tâches.
- **Une correction qui explique** : l'application repère les erreurs fréquentes (référence à bloquer avec `$`, plage décalée, résultat tapé à la main…), surligne les cellules en cause et propose des indices progressifs.
- **Les fonctions en français ou en anglais** : un bouton FR | EN change les noms des fonctions et le séparateur d'arguments (`=SOMME(A1;A2)` ou `=SUM(A1,A2)`) dans les leçons comme dans la feuille.
- **Un bac à sable** pour essayer librement.
- **La progression enregistrée dans le navigateur**, avec export et import en fichier JSON pour changer d'ordinateur.
- **L'accessibilité** : navigation au clavier, structure compatible avec les lecteurs d'écran (vérifiée par axe-core), couleurs conformes au niveau WCAG AA.

### Un exercice corrigé

La formule de la première cellule est juste, mais la recopie décale le taux de TVA. L'application le dit et montre les cellules fausses :

![Un exercice avec son diagnostic](docs/images/exercice.png)

### Les fonctions en anglais

Avec le bouton EN, les formules des leçons et de la feuille passent en anglais (`COUNT`, `COUNTA`, et `=COUNT(B2:B7)` dans la barre de formule) ; l'interface reste en français :

![Une leçon avec les fonctions en anglais](docs/images/anglais.png)

### La progression

![La page Ma progression](docs/images/progression.png)

## Démarrer

Il faut Node.js 22.22 ou plus récent, en version LTS (22, 24…).

```bash
npm install
npm run dev
```

Puis ouvre l'adresse affichée (par défaut http://localhost:5173).

L'application est entièrement statique : `npm run build` produit le dossier `dist/`, à déposer sur n'importe quel hébergement statique (GitHub Pages, Netlify, un simple serveur web). Aucun serveur applicatif ni compte n'est nécessaire.

## Commandes

| Commande                    | Rôle                                                        |
| --------------------------- | ----------------------------------------------------------- |
| `npm run dev`               | Lance l'application en développement                        |
| `npm run build`             | Vérifie les types et construit `dist/`                      |
| `npm run preview`           | Sert le dossier `dist/` construit                           |
| `npm test`                  | Lance tous les tests (Vitest)                               |
| `npm run lint`              | Vérifie le code (ESLint)                                    |
| `npm run typecheck`         | Vérifie les types (TypeScript strict)                       |
| `npm run format`            | Met en forme le code (Prettier)                             |
| `npm run new-module <id>`   | Crée un nouveau module à partir du gabarit                  |
| `npm run report:unverified` | Liste les comportements d'Excel encore à vérifier à la main |

## Ajouter un module

Chaque module vit dans son propre dossier `src/modules/<id>/` et est découvert automatiquement : il n'y a rien à modifier ailleurs.

```bash
npm run new-module fonction-somme-si
```

La commande copie un gabarit commenté qui contient un exemple de chaque type d'exercice. Le guide pas à pas est dans [docs/CREER_UN_MODULE.md](docs/CREER_UN_MODULE.md).

## Comment c'est construit

- **React 19, TypeScript strict et Vite**, sans serveur. Tests avec Vitest et Testing Library.
- **`src/engine`** : un moteur de formules écrit pour le projet (analyse, calcul, erreurs, dates), fidèle à Excel 365, en français et en anglais.
- **`src/workbook`** : le classeur (cellules, formats, recalcul, annuler et rétablir).
- **`src/simulator`** : le composant tableur.
- **`src/sdk`** : le contrat entre les modules et l'application (manifeste, exercices, validation, composants de leçon, outils de test).
- **`src/shell`** : le catalogue, la navigation, les pages de module, le bac à sable et la progression.
- **`src/persistence`** : l'enregistrement local, versionné, avec export et import.
- **`src/modules`** : le contenu pédagogique.

## Documentation

Les documents de conception sont dans `docs/`, en français :

- [PLAN.md](docs/PLAN.md) : les phases de développement.
- [ARCHITECTURE.md](docs/ARCHITECTURE.md) : l'organisation du code et les choix techniques.
- [FONCTIONS.md](docs/FONCTIONS.md) : les fonctions Excel prises en charge et leur comportement exact.
- [MODULE_SDK.md](docs/MODULE_SDK.md) : la référence pour écrire un module.
- [CREER_UN_MODULE.md](docs/CREER_UN_MODULE.md) : le guide pas à pas.
- [CATALOGUE.md](docs/CATALOGUE.md) : les modules prévus (proposition).
- [UX.md](docs/UX.md) : l'interface et l'accessibilité.

## Licence

[Apache 2.0](LICENSE).
