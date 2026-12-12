# Expérience utilisateur

> Statut : **proposition, à valider**. Écrans, parcours, maquettes texte et raccourcis clavier. Conception *desktop-first* (≥ 1280 px), utilisable sur tablette (≥ 768 px, paysage et portrait).

## 1. Principes

1. **Rassurer** : vocabulaire simple, une seule action principale par écran, aucune erreur culpabilisante (« Pas encore… » plutôt que « Faux »).
2. **Petites étapes** : une idée par étape d'explication (120 mots maximum), progression toujours visible.
3. **Faire plutôt que lire** : le simulateur est visible en permanence à côté des explications.
4. **Fidélité visuelle raisonnable** : le simulateur ressemble à Excel (grille, zone Nom, barre de formule, en-têtes gris, cellule active encadrée de vert) sans copier son interface ni ses icônes.
5. **Tutoiement** partout dans les textes destinés à l'élève.
6. **Accessibilité** : tout est utilisable au clavier, contraste WCAG AA (4,5:1 pour le texte, 3:1 pour les éléments d'interface), focus toujours visible, pas d'information transmise par la seule couleur (icône + texte pour réussi/échoué).

## 2. Carte des écrans

```
                ┌───────────────┐
                │   Catalogue   │◄──────────────────────────┐
                └──────┬────────┘                           │
        clic carte     │          lien en-tête              │
                ┌──────▼────────┐  « Bac à sable »  ┌───────┴──────┐
                │  Page module  │──────────────────►│ Bac à sable  │
                │  étape 1..N   │◄──────────────────│ (données du  │
                └──────┬────────┘   « Revenir »     │  module)     │
                       │ fin                         └──────────────┘
                ┌──────▼────────┐
                │ Module terminé│──► module suivant suggéré / catalogue
                └───────────────┘

En-tête (partout) : [← Catalogue]  XL Trainer   …   [Bac à sable] [Ma progression] [Fonctions : FR | EN]
```

## 3. En-tête persistant

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ ← Catalogue   ▦ XL Trainer                  Bac à sable   Ma progression   Fonctions : [FR] EN │
└────────────────────────────────────────────────────────────────────────────────────┘
```

- « Fonctions : FR | EN » est un **groupe de deux boutons bascule** (`role="radiogroup"`), libellé accessible « Langue des fonctions Excel ».
- Au changement : toutes les formules affichées (explications, feuilles, formule en cours d'édition, consignes, indices, solutions) sont converties immédiatement. Un message discret apparaît 4 s : « Fonctions affichées en anglais : SUM, IF… séparateur , ».
- Si l'élève est **en train d'éditer** une cellule, la formule en cours est convertie si elle est valide ; si elle est incomplète, on convertit les jetons reconnus et on garde le reste tel quel 🔎 (règle à affiner en phase 2).
- Le logo et « ← Catalogue » ramènent au catalogue ; sur la page catalogue, « ← Catalogue » est masqué.

## 4. Catalogue

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ ← Catalogue   ▦ XL Trainer                  Bac à sable   Ma progression   Fonctions : [FR] EN │
├────────────────────────────────────────────────────────────────────────────────────┤
│                                                                                    │
│  Bonjour ! Que veux-tu apprendre aujourd'hui ?                                     │
│  ┌──────────────────────────────────────────────┐   Reprendre :                    │
│  │ 🔍 Rechercher un module ou une fonction…      │   ▶ Références relatives (3/8)   │
│  └──────────────────────────────────────────────┘                                  │
│  Niveau : (Tous) (Débutant) (Intermédiaire)    Thème : [Tous ▾]   Fonction : [Toutes ▾] │
│  État : (Tous) (Non commencé) (En cours) (Terminé)                                  │
│                                                                                    │
│  ── Parcours Débutant ───────────────────────────────────────────  4/12 terminés ──│
│  ┌────────────────────┐ ┌────────────────────┐ ┌────────────────────┐              │
│  │ Débutant · 15 min  │ │ Débutant · 25 min  │ │ Débutant · 20 min  │              │
│  │ Découvrir          │ │ Saisir et modifier │ │ Sélectionner et    │              │
│  │ l'interface        │ │ des données        │ │ se déplacer        │              │
│  │                    │ │ Prérequis :        │ │ Prérequis :        │              │
│  │                    │ │ Découvrir l'int…   │ │ Découvrir l'int…   │              │
│  │ ✔ Terminé          │ │ ◐ En cours 2/6     │ │ ○ Non commencé     │              │
│  └────────────────────┘ └────────────────────┘ └────────────────────┘    →         │
│                                                                                    │
│  ── Parcours Intermédiaire ──────────────────────────────────────  0/14 terminés ──│
│  ┌────────────────────┐ ┌────────────────────┐ …                                   │
│  │ Intermédiaire·40min│ │ Intermédiaire·45min│                                     │
│  │ Fonctions logiques │ │ Calculs            │                                     │
│  │ SI · ET · OU …     │ │ conditionnels      │                                     │
│  │ ⚠ Prérequis non    │ │ NB.SI · SOMME.SI … │                                     │
│  │   terminés         │ │                    │                                     │
│  │ ○ Non commencé     │ │ ○ Non commencé     │                                     │
│  └────────────────────┘ └────────────────────┘                                     │
│                                                                                    │
│  ── Fonctions ───────────────────────────────────────────────────  2/27 terminés ──│
│  [SOMME] [MOYENNE] [NB / NBVAL] [MIN / MAX] [SI] [ET / OU] [SIERREUR] …  (cartes compactes) │
└────────────────────────────────────────────────────────────────────────────────────┘
```

Comportement :
- Cartes groupées par parcours, triées par `order`. Chaque carte : niveau, durée, titre, fonctions couvertes (traduites selon la langue), prérequis, état. La carte entière est un lien.
- Recherche instantanée sur titre, description, tags et noms de fonctions **dans les deux langues** (taper « sumif » ou « somme.si » trouve le même module). Insensible aux accents et à la casse.
- Filtres combinables ; un compteur « 8 modules » et un bouton « Effacer les filtres ».
- **Prérequis non terminés** : la carte reste cliquable, avec la mention « ⚠ Prérequis non terminés » ; à l'ouverture, un bandeau non bloquant : « Ce module suppose que tu connais : Fonctions de base. [Voir ce module] [Continuer quand même] ».
- « Reprendre » montre le dernier module en cours.
- Les modules marqués « Phase ultérieure » ne sont pas affichés (ou affichés « Bientôt » si validé).
- Tablette : 2 cartes par ligne, filtres repliés dans un bouton « Filtres ».

## 5. Page module

### 5.1 Étape d'explication

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ ← Catalogue   ▦ XL Trainer                  Bac à sable   Ma progression   Fonctions : [FR] EN │
├────────────────────────────────────────────────────────────────────────────────────┤
│ Références relatives, absolues et mixtes                   Étape 2 sur 8  ■■□□□□□□ │
├──────────────────────────────────┬─────────────────────────────────────────────────┤
│ Pourquoi la recopie « casse »    │ B2  ▾│ fx │ =A2*B1                              │
│                                  ├──────┴────┴───────────────────────────────────── │
│ Quand tu recopies =A2*B1 vers le │    │   A      │   B      │   C      │   D       │
│ bas, Excel décale **toutes** les │  1 │ Taux TVA │  20 %    │          │           │
│ références d'une ligne :         │  2 │ 100,00 € │▐120,00 €▌│          │           │
│                                  │  3 │ 250,00 € │    0,00 €│ ← B2 est devenu B2 !  │
│   =A3*B2                         │  4 │  80,00 € │ #VALEUR! │          │           │
│                                  │  5 │          │          │          │           │
│ Or le taux est toujours en B1.   │                                                 │
│ Il faut **bloquer** B1.          │  (feuille de démonstration en lecture seule)    │
│                                  │                                                 │
│ 💡 Clique sur B3 et B4 pour voir │                                                 │
│    leurs formules.               │                                                 │
│                                  │                     [Essayer dans le bac à sable]│
├──────────────────────────────────┴─────────────────────────────────────────────────┤
│ [← Précédent]                                                         [Suivant →]  │
└────────────────────────────────────────────────────────────────────────────────────┘
```

> Note : l'exemple ci-dessus est illustratif ; le contenu exact sera rédigé avec le module.

### 5.2 Étape d'exercice (formule ou manipulation)

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ Références relatives, absolues et mixtes                   Étape 4 sur 8  ■■■■□□□□ │
├──────────────────────────────────┬─────────────────────────────────────────────────┤
│ ✏ Exercice : prix TTC            │ C2  ▾│ fx │ =B2*(1+$B$1)                        │
│                                  ├──────┴────┴───────────────────────────────────── │
│ En C2, calcule le prix TTC à     │    │   A       │   B      │   C        │         │
│ partir du prix HT et du taux en  │  1 │ Taux TVA  │   20 %   │            │         │
│ B1, puis recopie ta formule      │  2 │ Clavier   │  25,00 € │▐  30,00 € ▌│         │
│ jusqu'en C6.                     │  3 │ Souris    │  15,00 € │    18,00 € │         │
│                                  │  4 │ Écran     │ 180,00 € │   216,00 € │         │
│ [ Vérifier ]                     │  5 │ Câble     │   8,00 € │     9,60 € │         │
│                                  │  6 │ Casque    │  45,00 € │    54,00 € │         │
│ ┌──────────────────────────────┐ │                                                 │
│ │ ✔ Bravo ! Ta formule donne   │ │  Outils : [Σ Somme auto]  Formats ▾ (désactivé) │
│ │ le bon résultat, même quand  │ │                                                 │
│ │ le taux change.              │ │                                                 │
│ └──────────────────────────────┘ │                                                 │
│ Indices utilisés : 1/3           │                                                 │
│ [💡 Un indice]  [Voir la solution]│                                                │
├──────────────────────────────────┴─────────────────────────────────────────────────┤
│ [← Précédent]                     [↺ Recommencer l'exercice]          [Suivant →]  │
└────────────────────────────────────────────────────────────────────────────────────┘
```

Règles :
- « Vérifier » est le bouton principal. Le résultat s'affiche dans une zone `aria-live="polite"`.
- **Indices progressifs** : « 💡 Un indice » révèle l'indice suivant (les précédents restent visibles). Le compteur est enregistré.
- « Voir la solution » n'apparaît qu'après **au moins une tentative ou tous les indices**. Une confirmation douce : « Tu veux vraiment voir la solution ? Tu pourras refaire l'exercice ensuite. » La solution explique le raisonnement et propose « Appliquer dans la feuille ».
- Retours en cas d'échec : un message ciblé (diagnostic) en priorité, sinon un message générique « Pas encore. Le résultat attendu en C4 est différent. ». Les cellules fautives sont entourées en orange (avec un motif, pas seulement la couleur).
- « Suivant » est toujours actif (l'élève n'est jamais bloqué), mais l'étape non réussie reste marquée « à faire ».
- « Recommencer l'exercice » restaure la feuille initiale (avec confirmation).

### 5.3 Défi (plusieurs tâches)

```
├──────────────────────────────────┬─────────────────────────────────────────────────┤
│ 🏆 Défi : tableau de bord ventes │  (simulateur, jeu de données réaliste 30 lignes)│
│ Tu es assistant·e commercial·e…  │                                                 │
│                                  │                                                 │
│ ✔ 1. Total des ventes en G2      │                                                 │
│ ▶ 2. Nombre de ventes du Nord    │                                                 │
│      en G3                       │                                                 │
│ ○ 3. Total du Nord en mars en G4 │                                                 │
│ ○ 4. Quelle région a le plus     │                                                 │
│      vendu ? [_______] (réponse) │                                                 │
│                                  │                                                 │
│ [ Vérifier la tâche 2 ]          │                                                 │
```

### 5.4 QCM

```
├──────────────────────────────────┬─────────────────────────────────────────────────┤
│ ❓ Question                       │  (feuille de support facultative, lecture seule)│
│ Que vaut =-2^2 ?                 │                                                 │
│                                  │                                                 │
│ ( ) -4                           │                                                 │
│ (•) 4                            │                                                 │
│ ( ) #VALEUR!                     │                                                 │
│                                  │                                                 │
│ [ Vérifier ]                     │                                                 │
│ ✔ Exact : dans Excel, le signe   │                                                 │
│ moins s'applique avant la        │                                                 │
│ puissance : (-2)² = 4.           │                                                 │
```

Choix au clavier : flèches dans le groupe, Espace pour cocher, Entrée sur « Vérifier ».

### 5.5 Fin de module

```
┌───────────────────────────────────────────────┐
│  🎉 Module terminé !                          │
│  Références relatives, absolues et mixtes     │
│  6 exercices réussis · 2 indices utilisés     │
│                                               │
│  Ce que tu sais faire maintenant :            │
│  ✔ Bloquer une référence avec $               │
│  ✔ Utiliser F4                                │
│  ✔ Construire une table avec des références   │
│    mixtes                                     │
│                                               │
│  Et maintenant ?                              │
│  [Fonctions de base →]   [Retour au catalogue]│
│  [Refaire les exercices]                      │
└───────────────────────────────────────────────┘
```

### 5.6 Tablette

Sous 1024 px, la page module passe en **deux onglets** « Explications » / « Feuille » avec un bouton flottant pour basculer ; la consigne reste visible en résumé au-dessus de la feuille. Les cellules font au moins 44 px de haut pour le toucher. La poignée de recopie est agrandie.

## 6. Bac à sable

```
┌────────────────────────────────────────────────────────────────────────────────────┐
│ ← Catalogue   ▦ XL Trainer                  Bac à sable   Ma progression   Fonctions : [FR] EN │
├────────────────────────────────────────────────────────────────────────────────────┤
│ Bac à sable · données : « Calculs conditionnels »   [↺ Réinitialiser] [← Revenir au module] │
├────────────────────────────────────────────────────────────────────────────────────┤
│ A1  ▾│ fx │                                                                        │
│ ─────┴────┴──────────────────────────────────────────────────────────────────────  │
│    │  A   │  B   │  C   │  D   │  E   │  F   │  G   │  H   │  I   │  J   │ …         │
│  1 │      │      │      │      │      │      │      │      │      │      │           │
│ …  (50 lignes × 26 colonnes, toutes les fonctionnalités activées)                  │
│ ─────────────────────────────────────────────────────────────────────────────────  │
│ Outils : [Σ] [Formats ▾] [Trier ▾] [Filtrer] [Annuler] [Rétablir]                   │
└────────────────────────────────────────────────────────────────────────────────────┘
```

- Accessible depuis l'en-tête (feuille vide) et depuis chaque module (données du module préchargées).
- Contenu sauvegardé automatiquement par module ; « Réinitialiser » avec confirmation.
- Ouvert dans le même onglet ; « Revenir au module » ramène à l'étape quittée.

## 7. Ma progression

```
┌─────────────────────────────────────────────────────────────┐
│ Ma progression                                              │
│ Débutant 4/12 · Intermédiaire 0/14 · Fonctions 2/27         │
│                                                             │
│ Ta progression est enregistrée dans ce navigateur.          │
│ Pour la retrouver sur un autre ordinateur, exporte-la.      │
│                                                             │
│ [⬇ Exporter ma progression]   [⬆ Importer une progression]  │
│                                                             │
│ Import : aperçu « 12 modules, 48 exercices réussis »        │
│   (•) Fusionner avec ma progression actuelle                │
│   ( ) Remplacer ma progression actuelle                     │
│   [Importer]  [Annuler]                                     │
│                                                             │
│ Zone sensible : [Tout effacer…]                             │
└─────────────────────────────────────────────────────────────┘
```

## 8. Le simulateur

### 8.1 Anatomie

```
┌───────┬──┬───────────────────────────────────────────────┐
│ C2  ▾ │fx│ =B2*(1+$B$1)                                  │  ← zone Nom | barre de formule
├───┬───┴──┴───┬──────────┬──────────┬─────────────────────┤
│   │    A     │    B     │    C     │    D                │  ← en-têtes de colonnes
├───┼──────────┼──────────┼──────────┼─────────────────────┤
│ 1 │ Taux TVA │    20 %  │          │                     │
│ 2 │ Clavier  │  25,00 € │▐ 30,00 €▌│                     │  ← cellule active (cadre épais)
│ 3 │ Souris   │  15,00 € │          │                     │
│   │          │          │        ■ │ ← poignée de recopie │
└───┴──────────┴──────────┴──────────┴─────────────────────┘
 Feuil1 │ Feuil2 │ +            (onglets si l'exercice l'autorise)
```

- **Zone Nom** : affiche l'adresse de la cellule active, comme Excel, même quand une plage est sélectionnée (l'indication « 5L x 3C » pendant un glisser n'est pas simulée) ; saisir une adresse puis Entrée y déplace la sélection ; saisir un nom défini sélectionne sa plage.
- **Barre de formule** : contenu brut de la cellule (formule dans la langue choisie, ou valeur saisie), éditable. Pendant l'édition, les références sont **colorées** et les plages correspondantes encadrées de la même couleur dans la grille (couleurs choisies pour rester distinguables en daltonisme, et numérotées dans l'infobulle).
- **Info-bulle de syntaxe** pendant la saisie d'une fonction : `SOMME.SI(plage; critère; [somme_plage])`, l'argument courant en gras.
- **Saisie semi-automatique** des noms de fonctions (liste filtrée dans la langue choisie, Tab pour accepter) : comme Excel 365. Désactivable par exercice.
- Valeur affichée ≠ valeur stockée : la cellule montre la valeur formatée, la barre de formule la valeur stockée.
- Erreurs : un petit triangle dans le coin et une infobulle au survol/focus expliquant l'erreur en français (« #DIV/0! : tu divises par zéro ou par une cellule vide »).
- Plage de débordement : contour bleu pointillé autour de la zone débordée quand l'ancre est sélectionnée ; les cellules débordées affichent la formule de l'ancre en gris dans la barre de formule.
- Fonctionnalité désactivée : bouton grisé + infobulle « Désactivé pour cet exercice ».

### 8.2 Message d'erreur de saisie

```
┌──────────────────────────────────────────────────────┐
│ ⚠ Il y a un problème avec cette formule.             │
│ En mode français, la fonction s'appelle SOMME et les │
│ arguments sont séparés par ;                         │
│                         [Corriger pour moi] [OK]     │
└──────────────────────────────────────────────────────┘
```

Non modal (bulle ancrée sous la barre de formule), la saisie reste ouverte pour corriger. « Corriger pour moi » n'apparaît que pour la conversion de langue.

## 9. Raccourcis clavier

### 9.1 Dans la feuille (comme Excel pour Windows)

| Raccourci | Action |
|---|---|
| Flèches | Déplacer la cellule active |
| Maj + flèches | Étendre la sélection |
| Ctrl + flèches | Aller au bord de la zone de données |
| Ctrl + Maj + flèches | Étendre la sélection jusqu'au bord |
| Ctrl + Origine / Ctrl + Fin | Aller en A1 / à la dernière cellule utilisée |
| Origine | Aller en colonne A |
| Page préc. / Page suiv. | Défiler d'un écran |
| Ctrl + Espace / Maj + Espace | Sélectionner la colonne / la ligne |
| Ctrl + A | Sélectionner la zone de données, puis toute la feuille |
| Entrée / Maj + Entrée | Valider et descendre / monter |
| Tab / Maj + Tab | Valider et aller à droite / gauche |
| F2 | Éditer la cellule active |
| Échap | Annuler la saisie en cours |
| Suppr / Retour arrière | Effacer le contenu (Retour arrière : effacer et éditer) |
| F4 (en édition) | Changer le type de référence (`A1 → $A$1 → A$1 → $A1`) |
| Ctrl + C / Ctrl + X / Ctrl + V | Copier / couper / coller |
| Ctrl + D / Ctrl + R | Recopier vers le bas / vers la droite |
| Ctrl + Z / Ctrl + Y | Annuler / rétablir |
| Alt + = | Somme automatique |
| Ctrl + Entrée | Valider dans toute la sélection |
| Ctrl + ; | Insérer la date du jour (date figée de l'exercice) 🔎 raccourci exact en FR |
| Ctrl + Maj + L | Activer/désactiver le filtre (si autorisé) |
| Maj + F10 / touche Menu | Menu contextuel (copier, coller, formats…) |

Sur macOS, Ctrl est remplacé par ⌘ pour copier/coller/annuler ; F4 a pour équivalent ⌘ + T dans Excel Mac (les deux seront acceptés).

### 9.2 Dans l'application

| Raccourci | Action |
|---|---|
| Ctrl + Entrée (hors édition de cellule) ou Alt + V | Vérifier l'exercice |
| Alt + I | Afficher l'indice suivant |
| Alt + → / Alt + ← | Étape suivante / précédente |
| Alt + L | Basculer la langue des fonctions FR ↔ EN |
| Alt + B | Ouvrir le bac à sable |
| F6 | Passer d'une zone à l'autre : en-tête → explications → feuille → exercice |
| ? | Afficher l'aide des raccourcis (hors feuille) |

**Gestion du focus** : quand la feuille a le focus, elle capture les flèches, Tab et Entrée (comme Excel). Pour en sortir au clavier : **Échap** (hors édition) puis Tab, ou F6. Ce comportement est annoncé aux lecteurs d'écran via la description de la grille (« Utilise les flèches pour te déplacer. Appuie sur Échap puis Tab pour quitter la feuille. »). 🔎 Les raccourcis Alt + lettre peuvent entrer en conflit avec certains navigateurs ou lecteurs d'écran : à tester en phase 3.

## 10. Accessibilité de la grille

- `role="grid"` avec `aria-rowcount`/`aria-colcount`, `role="row"`, `role="columnheader"` (A, B…), `role="rowheader"` (1, 2…), `role="gridcell"`.
- Navigation par **cellule active unique** focusable (`tabindex` itinérant) ; la grille est une seule étape de tabulation.
- Libellé de chaque cellule : « B2, 120,00 €, formule =A2*(1+$B$1) » ; erreurs lues avec leur explication.
- `aria-selected` sur les cellules sélectionnées ; la zone Nom annonce la cellule active.
- Les messages de vérification sont dans une région `aria-live`.
- Contrastes vérifiés avec un outil automatique (axe) dans les tests.
- Respect de `prefers-reduced-motion` (pas d'animation de confettis, transitions coupées).

## 11. Identité visuelle (proposition)

- Fond clair, typographie sans empattement lisible (système : Segoe UI / Inter), taille de base 16 px.
- Couleur principale verte (rappel du tableur) avec contraste AA sur blanc, couleur d'accent bleue pour les liens et le focus.
- États : réussi (vert + ✔), à revoir (orange + motif + ⚠), information (bleu + ℹ). Jamais de rouge vif pour un échec d'élève.
- La grille utilise une police à chiffres tabulaires pour l'alignement des nombres.

## 12. Ton des textes

- Tutoiement, phrases courtes, verbes d'action : « Clique sur B2 », « Recopie la formule ».
- Erreurs formulées comme une piste : « Presque ! La première ligne est juste, mais… ».
- Termes Excel en français tels qu'affichés dans Excel FR : « poignée de recopie », « zone Nom », « barre de formule », « mise en forme conditionnelle ».
