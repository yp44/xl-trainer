# Catalogue des modules

> Statut : **proposition, à valider**. Liste analysée, complétée et ordonnée de tous les modules, du niveau débutant au niveau intermédiaire.

## 1. Organisation

Trois parcours :

| Parcours | Rôle | Nombre de modules |
|---|---|---|
| **Débutant** | Comprendre le tableur, saisir, calculer, mettre en forme, trier | 12 |
| **Intermédiaire** | Logique, calculs conditionnels, recherche, dates, texte, tableaux dynamiques | 14 |
| **Fonctions** | Une fiche approfondie par fonction ou petite famille, consultable à la demande | 27 |

Les parcours Débutant et Intermédiaire **enseignent des compétences** dans un ordre progressif. Le parcours Fonctions est une **référence pratique** : syntaxe dans les deux langues, chaque argument, exemples, pièges, exercices. Un module de compétence renvoie vers les fiches de fonctions concernées et inversement. Les deux peuvent se recouper : c'est voulu (l'un apprend à raisonner, l'autre à maîtriser une fonction).

**Légende du coût de simulation** : 🟢 faible (déjà couvert par le socle) · 🟡 moyen (fonctionnalité dédiée) · 🔴 élevé (chantier à part entière).

**Socle du simulateur** (requis par presque tous les modules, construit en phases 1 et 2) : grille, zone Nom, barre de formule, sélection souris/clavier, saisie/édition, moteur de formules, formats de nombre de base, annuler/rétablir, copier/coller, poignée de recopie, F4.

### 1.1 Justification de l'ordre pédagogique

1. **Voir avant d'agir** : interface, adresses, puis saisie. L'élève doit savoir ce qu'est une cellule et la différence valeur stockée / valeur affichée avant d'écrire une formule, sinon les arrondis d'affichage et les dates le déroutent.
2. **Naviguer avant de calculer** : sélectionner des plages est un prérequis pour écrire `A1:A10` et pour la recopie.
3. **Formules, puis recopie, puis références** : on ne comprend `$` qu'après avoir vu une recopie « casser » une formule. L'ordre formule → recopie → `$` crée ce besoin.
4. **Fonctions de base après les références** : SOMME(A1:A10) réutilise les plages ; la somme automatique est un raccourci qu'on explique mieux quand on sait ce qu'elle écrit.
5. **Mise en forme, structure, tri ensuite** : ce sont des manipulations, moins conceptuelles, qui s'appuient sur la sélection.
6. **Erreurs à la fin du parcours débutant** : l'élève en a rencontré plusieurs ; le module les rassemble et apprend à les corriger.
7. **Intermédiaire : logique d'abord** (SI), car les calculs conditionnels (NB.SI…) et la gestion d'erreur (SIERREUR) s'y rattachent. Les recherches viennent après car elles combinent plages, références absolues et gestion de `#N/A`. Les tableaux dynamiques arrivent en fin de parcours car ils demandent de bien maîtriser critères et plages.

### 1.2 Synthèse des fonctionnalités coûteuses

| Fonctionnalité | Coût | Modules concernés | Recommandation |
|---|---|---|---|
| Tri et filtre sur une plage | 🟡 | D10, cas réels | Phase 2 (simple : tri multi-colonnes, filtre par valeurs) |
| Insertion/suppression de lignes et colonnes, masquer, redimensionner | 🟡 | D9 | Après les 5 premiers modules ; ajustement des références délicat mais bien spécifié |
| Plusieurs feuilles et références `Feuil2!A1` | ✅ | I7 | Livré (D9, I7) |
| Noms définis | ✅ | I7 | Livré : portée Classeur seulement |
| Fonction TEXTE (codes de format, différents en FR et EN) | 🟡 | I3, F19 | Livré (F19) : sous-ensemble documenté de codes ; le reste refusé explicitement |
| Mise en forme conditionnelle | ✅ | I8 | Livré : règles de surbrillance et formule ; pas de barres de données ni d'icônes |
| Validation des données (listes déroulantes) | ✅ | I9 | Livré : listes, nombres entiers et décimaux, dates ; style Arrêt seul |
| Tableaux structurés et références structurées (`Tableau1[Montant]`) | 🟡 | I10 | Sous-ensemble : pas de ligne de total ni de filtres de tableau (voir §19) |
| Graphiques | 🟡 | I13 | Livré sans éditeur : choix du type, sélection des données, lecture (voir §20) |
| Tableaux croisés dynamiques | 🟡 | I14, I15 | TCD minimal (§21), puis étendu : deux champs en lignes, plusieurs valeurs, Moyenne/Max/Min, % du total, filtres, tri, source dans un tableau (§22) |
| Formats personnalisés libres | 🔴 | — | Hors périmètre ; seuls les formats prédéfinis sont proposés |

## 2. Parcours Débutant

### D1. Découvrir l'interface
- **id** `decouvrir-interface` · **durée** 15 min · **prérequis** aucun
- **Objectifs** : nommer les éléments de l'écran ; lire et donner l'adresse d'une cellule ; utiliser la zone Nom pour aller à une cellule ; lire le contenu d'une cellule dans la barre de formule.
- **Notions** : classeur, feuille, onglet, colonne (lettres), ligne (numéros), cellule, adresse A1, cellule active, zone Nom, barre de formule, limites d'une feuille (16 384 colonnes jusqu'à XFD, 1 048 576 lignes).
- **Exercices** : QCM « où est la zone Nom ? » sur capture du simulateur ; manipulation « clique sur la cellule C4 » (sélection) ; manipulation « tape B7 dans la zone Nom » ; QCM « quelle est l'adresse de la cellule surlignée ? ».
- **Simulateur** : 🟢 socle ; zone Nom avec navigation par saisie d'adresse.

### D2. Saisir et modifier des données
- **id** `saisir-donnees` · **durée** 25 min · **prérequis** D1
- **Objectifs** : saisir texte, nombres et dates ; modifier une cellule (F2, double-clic, barre de formule) ; annuler une saisie (Échap) ; effacer (Suppr) ; distinguer valeur stockée et valeur affichée ; reconnaître le type d'une saisie à son alignement par défaut.
- **Notions** : types de données, alignement par défaut (texte à gauche, nombres et dates à droite), virgule décimale en français, date = nombre, apostrophe pour forcer du texte, `####` quand la colonne est trop étroite, Entrée/Tab, annuler/rétablir.
- **Exercices** : manipulation « saisis ces 5 valeurs » (valeurs attendues et types vérifiés) ; QCM « 12/03/2026 est-il un texte ou un nombre ? » ; manipulation « corrige la faute en B3 sans retaper » (usage de F2 vérifié par l'historique) ; QCM sur une cellule affichant 3,1 mais contenant 3,14159.
- **Simulateur** : 🟢 socle ; interprétation de la saisie (`input.ts`) : nombres, pourcentages, dates au format de la langue, apostrophe.

### D3. Sélectionner et se déplacer
- **id** `selectionner-naviguer` · **durée** 20 min · **prérequis** D1
- **Objectifs** : sélectionner une cellule, une plage, une ligne, une colonne ; étendre une sélection (Maj+flèches) ; sauter au bord des données (Ctrl+flèches) ; écrire et lire une plage `A1:C5`.
- **Notions** : plage, notation `:`, bord d'une zone de données, Ctrl+Origine, Maj+clic.
- **Exercices** : manipulations « sélectionne B2:D6 » (souris, puis clavier imposé via l'historique) ; manipulation « va à la dernière ligne remplie avec Ctrl+↓ » ; QCM « combien de cellules dans B2:D6 ? ».
- **Simulateur** : 🟢 socle (Ctrl+flèches doit reproduire exactement la règle d'Excel : saut jusqu'à la prochaine transition vide / non vide).

### D4. Premières formules
- **id** `premieres-formules` · **durée** 30 min · **prérequis** D2, D3
- **Objectifs** : écrire une formule avec `=` ; utiliser les opérateurs `+ - * / ^ %` et `&` ; appliquer l'ordre de priorité et les parenthèses ; utiliser des références plutôt que des valeurs ; comprendre le recalcul automatique.
- **Notions** : `=`, références dans une formule, priorité des opérateurs (dont le piège `=-2^2` qui vaut 4), `%` postfixé, concaténation `&`, comparaisons (`=A1>10` renvoie VRAI/FAUX), recalcul.
- **Exercices** : formule « calcule le prix TTC » (perturbation des données) ; formule « calcule la moyenne de deux notes sans fonction » (diagnostic : oubli des parenthèses `=A1+B1/2`) ; QCM « que vaut =2+3*4 ? » ; QCM « que vaut =-2^2 ? » ; formule « assemble prénom et nom avec & ».
- **Simulateur** : 🟢 socle.

### D5. Recopier des formules et créer des séries
- **id** `recopie-series` · **durée** 25 min · **prérequis** D4
- **Objectifs** : utiliser la poignée de recopie (vers le bas, vers la droite) ; comprendre que les références relatives se décalent ; créer des séries de nombres, de dates, de jours, de mois ; copier/coller une formule.
- **Notions** : poignée de recopie, recopie d'une formule, série à pas constant (1, 2 → 3, 4…), série de dates, jours (lundi, mardi…), mois (janvier…), texte avec nombre (« Semaine 1 » → « Semaine 2 »), copie d'une valeur seule.
- **Exercices** : manipulation « recopie la formule de D2 jusqu'à D10 » (`formulaShape` + `usedAction: fillHandle`) ; manipulation « crée les mois de janvier à décembre en A2:A13 » ; manipulation « crée une série 5, 10, 15… » ; QCM « quelle formule obtiens-tu en D5 ? ».
- **Simulateur** : 🟢 socle ; `autofill.ts` (voir `FONCTIONS.md` §6 pour les règles de séries retenues et celles à vérifier).

### D6. Références relatives, absolues et mixtes
- **id** `references-relatives-absolues` · **durée** 35 min · **prérequis** D5 · **⭐ module livré en phase 4**
- **Objectifs** : expliquer pourquoi une recopie peut donner un résultat faux ; bloquer une référence avec `$` ; utiliser F4 pour changer de type ; choisir entre `$A$1`, `A$1`, `$A1` ; construire une table de multiplication avec des références mixtes.
- **Notions** : référence relative, absolue, mixte ; cycle F4 `A1 → $A$1 → A$1 → $A1 → A1` ; cas typique du taux unique (TVA, remise, change).
- **Exercices** : formule « calcule le montant TTC en recopiant, avec le taux en B1 » (diagnostic `relative-should-be-absolute`) ; manipulation « ajoute les $ avec F4 » (`usedAction: f4`) ; formule défi « table de multiplication 10 × 10 avec une seule formule recopiée » (références mixtes, `formulaShape`) ; QCM « quelle partie de A$1 reste fixe ? » ; cas réel « conversion de prix en devises ».
- **Simulateur** : 🟢 socle (F4, recopie).

### D7. Fonctions de base et somme automatique
- **id** `fonctions-de-base` · **durée** 35 min · **prérequis** D4 · **⭐ module livré en phase 4**
- **Objectifs** : écrire une fonction (nom, parenthèses, arguments, séparateur) ; utiliser SOMME, MOYENNE, MIN, MAX, NB, NBVAL ; utiliser le bouton Somme automatique ; savoir ce que ces fonctions ignorent (cellules vides, texte).
- **Notions** : syntaxe d'une fonction ; séparateur `;` (FR) et `,` (EN) ; plage en argument ; plusieurs plages ; cellules vides et texte ignorés dans une plage ; NB vs NBVAL ; somme automatique (proposition de plage).
- **Exercices** : formule « total des ventes » (`requireFunctions: SUM`) ; formule « moyenne des notes » avec une cellule « absent » dans la plage (montre que le texte est ignoré) ; formule « nombre d'élèves notés » (NB) vs « nombre d'élèves » (NBVAL) ; manipulation « utilise la somme automatique » ; QCM « =MOYENNE(A1:A4) avec une cellule vide » ; démonstration du changement de langue des fonctions.
- **Simulateur** : 🟢 socle ; bouton Somme automatique : 🟡 (règle de détection de plage d'Excel à reproduire ; cas non sûrs listés dans `FONCTIONS.md` §7).

### D8. Formats de nombre et mise en forme
- **id** `formats-nombre` · **durée** 25 min · **prérequis** D2
- **Objectifs** : appliquer les formats Standard, Nombre, Monétaire, Pourcentage, Date, Texte ; comprendre qu'un format ne change pas la valeur ; régler le nombre de décimales ; éviter le piège « saisir 20 dans une cellule au format % ».
- **Notions** : valeur stockée vs affichée ; arrondi d'affichage vs ARRONDI ; format Texte appliqué avant saisie ; dates et numéros de série.
- **Exercices** : manipulation « affiche les prix en euros avec 2 décimales » (`format`) ; QCM « une cellule affiche 13 %, que contient-elle ? » ; manipulation « affiche ce nombre en date » ; QCM sur `=A1*3` quand A1 affiche 0,3 mais contient 0,333333.
- **Simulateur** : 🟢 formats prédéfinis ; mise en forme visuelle (gras, couleurs, bordures) : 🟡 limitée au gras et à l'alignement en v1.

### D9. Lignes, colonnes et feuilles
- **id** `lignes-colonnes-feuilles` · **durée** 25 min · **prérequis** D6
- **Objectifs** : insérer, supprimer, masquer, afficher et redimensionner lignes et colonnes ; voir comment les formules s'adaptent ; ajouter, renommer et ordonner des feuilles.
- **Notions** : ajustement automatique des références à l'insertion ; `#REF!` à la suppression d'une cellule référencée ; plage qui s'étend quand on insère au milieu ; colonnes masquées toujours prises en compte par SOMME.
- **Exercices** : manipulation « insère une ligne pour un nouveau produit » puis vérification que le total l'inclut ; QCM « que devient =B5 si on supprime la ligne 5 ? » ; manipulation « masque la colonne C » ; manipulation « renomme la feuille en Janvier ».
- **Simulateur** : 🟡 insertion/suppression avec ajustement des références, masquage, largeur ; onglets.

### D10. Trier et filtrer
- **id** `trier-filtrer` · **durée** 25 min · **prérequis** D3
- **Objectifs** : trier une plage sur une ou plusieurs colonnes ; inclure les en-têtes correctement ; filtrer par valeurs ; effacer un filtre ; comprendre qu'un filtre masque sans supprimer.
- **Notions** : ordre de tri d'Excel (nombres < texte < booléens, cellules vides toujours à la fin), tri qui garde les lignes entières ensemble, piège du tri d'une seule colonne.
- **Exercices** : manipulation « trie par montant décroissant » (`sorted`) ; manipulation « trie par région puis par vendeur » ; manipulation « n'affiche que la région Sud » (`filtered`) ; QCM « que se passe-t-il si tu ne sélectionnes que la colonne B avant de trier ? ».
- **Simulateur** : 🟡 tri et filtre simples (pas de tri par couleur, pas de filtres numériques avancés en v1).

### D11. Comprendre et corriger les erreurs
- **id** `messages-erreur` · **durée** 30 min · **prérequis** D7
- **Objectifs** : reconnaître `#DIV/0!`, `#N/A`, `#NOM?`, `#VALEUR!`, `#REF!`, `#NOMBRE!`, `#PROPAGATION!`, `####` et la référence circulaire ; trouver la cause et corriger ; comprendre la propagation d'une erreur.
- **Notions** : chaque erreur et sa cause typique ; erreur en cascade (une cellule en erreur contamine celles qui en dépendent) ; `####` n'est pas une erreur mais un problème d'affichage.
- **Exercices** : série de formules « répare la cellule » (une par erreur) ; QCM « quelle erreur obtient-on avec =SOMM(A1:A3) ? » ; défi « une feuille de budget avec 5 erreurs à corriger ».
- **Simulateur** : 🟢 socle ; référence circulaire : 🟢 (détection dans le graphe).

### D12. Projet débutant : budget personnel
- **id** `projet-debutant` · **durée** 40 min · **prérequis** D6, D7, D8, D10
- **Objectifs** : réinvestir saisie, formules, recopie, références absolues, fonctions de base et formats dans un cas complet.
- **Exercices** : défi en plusieurs tâches : saisir les dépenses, calculer les totaux mensuels, part de chaque poste en % (référence absolue au total), mise au format monétaire, tri des postes.
- **Simulateur** : 🟢 + tri 🟡. *Ajouté à la liste initiale pour clore le parcours débutant par une mise en pratique.*

## 3. Parcours Intermédiaire

### I1. Fonctions logiques
- **id** `fonctions-logiques` · **durée** 40 min · **prérequis** D7, D11 · **⭐ module livré en phase 4 (« La fonction SI »)**
- **Objectifs** : écrire un test logique ; utiliser SI ; combiner avec ET, OU, NON ; imbriquer des SI ; utiliser SI.CONDITIONS ; gérer les erreurs avec SIERREUR.
- **Notions** : VRAI/FAUX (traduits selon la langue), comparaisons insensibles à la casse, texte entre guillemets, SI sans troisième argument (renvoie FAUX), ordre des tests dans un SI imbriqué, SI.CONDITIONS et `#N/A` si aucune condition n'est vraie, SIERREUR qui masque toutes les erreurs (prudence).
- **Exercices** : formule « admis si moyenne ≥ 10 » ; formule « prime si CA > 10 000 ET ancienneté ≥ 2 » ; formule « mention avec SI imbriqués » puis la même avec SI.CONDITIONS ; formule « remplace #DIV/0! par un texte » ; QCM « =SI(A1="oui";1;2) avec A1 = OUI » ; cas réel « calcul des commissions des vendeurs ».
- **Simulateur** : 🟢.

### I2. Calculs conditionnels
- **id** `calculs-conditionnels` · **durée** 45 min · **prérequis** I1 · **⭐ module livré en phase 4 (« NB.SI / SOMME.SI »)**
- **Objectifs** : compter et additionner sous condition (NB.SI, SOMME.SI, MOYENNE.SI) ; écrire des critères (`">5"`, `"<>"&A1`, jokers `*` `?` `~`) ; passer à plusieurs conditions (versions .ENS) ; MAX.SI.ENS et MIN.SI.ENS.
- **Notions** : syntaxe des critères ; critère issu d'une cellule ; ordre des arguments différent entre SOMME.SI et SOMME.SI.ENS ; plages de même taille obligatoires pour les .ENS (`#VALEUR!` sinon) ; critère vide.
- **Exercices** : formules « nombre de ventes du Nord », « total des ventes > 1 000 », « total des ventes du Nord en mars » ; formule « nombre de clients dont le nom commence par M » (joker) ; QCM « quel critère pour différent de vide ? » ; cas réel « tableau de bord des ventes ».
- **Simulateur** : 🟢.

### I3. Travailler avec du texte
- **id** `travailler-texte` · **durée** 40 min · **prérequis** D7
- **Objectifs** : extraire (GAUCHE, DROITE, STXT), mesurer (NBCAR), nettoyer (SUPPRESPACE, MAJUSCULE, MINUSCULE, NOMPROPRE), chercher (TROUVE, CHERCHE), remplacer (SUBSTITUE), assembler (`&`, CONCAT, JOINDRE.TEXTE) ; convertir un nombre en texte formaté (TEXTE).
- **Notions** : position et longueur ; combinaison STXT + CHERCHE ; nombres stockés en texte ; TEXTE et ses codes de format différents selon la langue d'Excel.
- **Exercices** : formule « extraire le code postal » ; formule « nettoyer des noms mal saisis » ; formule « créer un identifiant à partir du nom et de l'année » ; défi « séparer prénom et nom » ; QCM « que renvoie =NBCAR(" abc ") ? ».
- **Simulateur** : 🟢 sauf TEXTE 🔴 (sous-ensemble de codes).

### I4. Dates et heures
- **id** `dates-heures` · **durée** 45 min · **prérequis** D8
- **Objectifs** : comprendre les numéros de série ; construire une date (DATE) ; extraire année, mois, jour ; calculer une durée en jours, en mois, en années (DATEDIF) ; compter les jours ouvrés (NB.JOURS.OUVRES) ; décaler une date (MOIS.DECALER, FIN.MOIS, SERIE.JOUR.OUVRE) ; heures = fractions de jour.
- **Notions** : système 1900, 1 = 01/01/1900, faux 29/02/1900 (anecdote utile pour comprendre), AUJOURDHUI volatile, soustraction de dates, heures et minutes, piège de l'affichage `[h]:mm` (non simulé en v1).
- **Exercices** : formule « âge en années » (DATEDIF "Y") ; formule « nombre de jours avant l'échéance » (date du jour figée par l'exercice) ; formule « jours ouvrés d'un projet avec jours fériés » ; formule « date de fin de mois » ; QCM « que contient une cellule qui affiche 01/01/2027 ? ».
- **Simulateur** : 🟢 ; format horaire 🟡.

### I5. Fonctions de recherche
- **id** `fonctions-recherche` · **durée** 50 min · **prérequis** I1, D6 · **⭐ module livré en phase 4 (« RECHERCHEX »)**
- **Objectifs** : chercher une valeur dans une table avec RECHERCHEX ; connaître RECHERCHEV (encore omniprésente) et son piège de la correspondance approximative ; combiner INDEX + EQUIV ; gérer l'absence de résultat ; recherche approximative pour des barèmes.
- **Notions** : valeur cherchée, plage de recherche, plage de retour ; correspondance exacte vs approximative ; `#N/A` ; argument `si_non_trouvé` de RECHERCHEX ; RECHERCHEV : numéro de colonne, 4e argument VRAI par défaut ; recherche vers la gauche impossible avec RECHERCHEV.
- **Exercices** : formule « prix d'un produit à partir de sa référence » (RECHERCHEX) ; même chose avec RECHERCHEV (diagnostic si 4e argument oublié sur des données non triées) ; formule « taux de remise selon un barème » (approximative) ; formule INDEX + EQUIV « recherche à gauche » ; QCM « pourquoi RECHERCHEV renvoie un mauvais prix sans erreur ? » ; cas réel « facture avec catalogue ».
- **Simulateur** : 🟢.

### I6. Arrondir
- **id** `arrondir` · **durée** 25 min · **prérequis** D8
- **Objectifs** : distinguer arrondi affiché et arrondi calculé ; utiliser ARRONDI, ARRONDI.SUP, ARRONDI.INF, ENT, ARRONDI.AU.MULTIPLE ; arrondir aux dizaines (nombre de chiffres négatif).
- **Notions** : arrondi « au plus loin de zéro » pour 0,5 ; arguments négatifs ; écarts de centimes dans une facture si on n'arrondit pas.
- **Exercices** : formule « prix arrondi au centime » ; QCM « =ARRONDI(-2,5;0) » ; défi « facture dont le total affiché ne correspond pas à la somme des lignes affichées » ; formule « arrondir au multiple de 5 ».
- **Simulateur** : 🟢.

### I7. Références entre feuilles et plages nommées
- **id** `feuilles-et-noms` · **durée** 30 min · **prérequis** D6, D9
- **Objectifs** : faire référence à une autre feuille (`Feuil2!A1`, `'Ventes 2026'!B3`) ; nommer une cellule ou une plage ; utiliser un nom dans une formule ; comprendre la portée d'un nom.
- **Notions** : guillemets simples quand le nom de feuille contient un espace ; noms absolus par défaut ; gestionnaire de noms ; synthèse trimestrielle à partir de feuilles mensuelles.
- **Exercices** : formule « total annuel à partir de 3 feuilles » ; manipulation « nomme B1 TauxTVA » ; formule « prix TTC avec le nom TauxTVA » ; QCM « pourquoi le nom de feuille est entre apostrophes ? ».
- **Simulateur** : 🟡 onglets multiples, noms définis. *Les références 3D (`Feuil1:Feuil3!A1`) sont exclues.*

### I8. Mise en forme conditionnelle
- **id** `mise-en-forme-conditionnelle` · **durée** 30 min · **prérequis** I1
- **Objectifs** : mettre en évidence des cellules selon leur valeur ; utiliser une règle basée sur une formule ; gérer l'ordre et la suppression des règles.
- **Notions** : règles « supérieur à », « entre », « égal à », « texte qui contient », doublons ; formule relative à la cellule active de la plage (piège du `$`).
- **Exercices** : manipulation « colore en rouge les notes < 10 » ; manipulation « colore toute la ligne si le statut est En retard » (formule avec `$`) ; QCM sur la référence à utiliser dans une règle.
- **Simulateur** : 🟡 sous-ensemble de règles, remplissage et couleur de police uniquement.

### I9. Validation des données
- **id** `validation-donnees` · **durée** 25 min · **prérequis** D7
- **Objectifs** : créer une liste déroulante ; limiter la saisie à des nombres ou des dates dans un intervalle ; rédiger un message d'erreur.
- **Notions** : source de liste (valeurs séparées par `;` en français ou plage) ; message de saisie et d'alerte ; la validation n'agit pas sur les valeurs déjà présentes.
- **Exercices** : manipulation « crée une liste Oui/Non en C2:C20 » ; manipulation « n'accepte que des notes entre 0 et 20 » ; QCM « la validation bloque-t-elle un copier-coller ? » (réponse Excel : non, le collage remplace la validation, à vérifier, voir `FONCTIONS.md` §7).
- **Simulateur** : 🟡.

### I10. Tableaux structurés
- **id** `tableaux-structures` · **durée** 35 min · **prérequis** I2, D10
- **Objectifs** : transformer une plage en tableau ; utiliser les références structurées ; profiter de l'extension automatique ; ligne de total.
- **Notions** : `Tableau1[Montant]`, `[@Montant]`, colonne calculée, nom du tableau, filtres intégrés.
- **Exercices** : manipulation « mets ces données sous forme de tableau » ; formule « total avec Tableau1[Montant] » ; formule de colonne calculée ; QCM sur `[@Prix]`.
- **Simulateur** : 🟡 livré sans ligne de total ni filtres de tableau (voir §19).

### I11. Tableaux dynamiques
- **id** `tableaux-dynamiques` · **durée** 45 min · **prérequis** I2, I5
- **Objectifs** : comprendre le débordement ; utiliser FILTRE, TRIER, UNIQUE, SEQUENCE ; référencer une plage débordée avec `#` ; comprendre et corriger `#PROPAGATION!` ; combiner les fonctions (`=TRIER(UNIQUE(...))`).
- **Notions** : une formule, plusieurs cellules ; cellule d'ancrage ; plage de débordement non modifiable ; `#CALC!` quand FILTRE ne trouve rien (sauf si l'argument `si_vide` est fourni) ; critères multiples dans FILTRE avec `*` (ET) et `+` (OU).
- **Exercices** : formule « liste des régions sans doublon » ; formule « ventes du Nord » (FILTRE) ; formule « classement des vendeurs » (TRIER) ; manipulation « débloque le #PROPAGATION! » (vider la cellule gênante) ; formule « total par région à partir de UNIQUE avec A2# » ; QCM sur le `#`.
- **Simulateur** : 🟢 (débordement prévu dans le socle).

### I12. Projet intermédiaire : suivi commercial
- **id** `projet-final` · **durée** 60 min · **prérequis** I1, I2, I5, I11
- **Objectifs** : mener un cas complet sur un jeu de ventes réaliste.
- **Exercices** : défi en 6 à 8 tâches : nettoyage de noms (texte), calcul de commissions (SI), totaux par région (SOMME.SI.ENS), recherche de taux (RECHERCHEX), liste des meilleurs vendeurs (TRIER/FILTRE), gestion des erreurs, mise en forme.
- **Simulateur** : 🟢 (+ tri/filtre 🟡).

### I13. Graphiques
- **id** `graphiques` · **durée** 40 min · **prérequis** D10
- **Objectifs envisagés** : choisir le bon type (histogramme, courbe, secteurs, barres, nuage), créer un graphique à partir d'une plage, lire et critiquer un graphique.
- **Analyse** 🔴 : un vrai éditeur de graphiques (séries, axes, mise en forme) est un projet à part entière. **Proposition intermédiaire** réaliste : un module centré sur le **choix du type** (QCM et appariement avec rendu SVG statique) et la **sélection de la bonne plage** (manipulation vérifiée), avec un aperçu simplifié non éditable. On n'imite pas l'interface de création d'Excel pour ne pas en simuler un comportement inexact.
- **Livré** 🟡 selon cette proposition, sans création réelle de graphique (voir §20).

### I14. Tableaux croisés dynamiques
- **id** `tableaux-croises` · **durée** 50 min · **prérequis** I2, D10
- **Objectifs envisagés** : résumer des données par catégories, choisir lignes, colonnes, valeurs et filtres, changer l'agrégation.
- **Analyse** 🔴 : le moteur d'agrégation est simple, mais l'interface (liste de champs, glisser-déposer, mises en page, tri, regroupement de dates, actualisation) est coûteuse et ses comportements par défaut sont nombreux. **Proposition** : en attendant, enseigner la même compétence avec UNIQUE + SOMME.SI.ENS (module I11), puis construire un TCD minimal (une dimension en ligne, une en colonne, somme/nombre) dans une phase dédiée.
- **Livré** 🟡 : TCD minimal (voir §21).

### I15. Tableaux croisés dynamiques avancés
- **id** `tableaux-croises-avances` · **durée** 60 min · **prérequis** I14, I10
- **Objectifs** : détailler un champ par un second champ en lignes ; combiner plusieurs calculs (Somme, Moyenne, Max, Min) ; lire une part du total ; classer par valeurs ; filtrer le rapport et décocher des éléments ; partir d'un tableau pour que l'actualisation lise les nouvelles lignes.
- **Livré** 🟡 : TCD étendu, sans regroupement de dates ni segments (voir §22).

## 4. Parcours Fonctions

Chaque fiche suit le même plan : **à quoi ça sert** → **syntaxe FR et EN** côte à côte → **chaque argument** → **3 exemples gradués** → **pièges fréquents** → **exercices** (au moins 1 formule, 1 QCM, 1 cas réel court) → bouton bac à sable. Durée type 15 à 25 min. Les prérequis renvoient au parcours de compétences.

| # | id | FR | EN | Prérequis | Durée | Pièges principaux traités | Coût |
|---|---|---|---|---|---|---|---|
| F1 | `fonction-somme` | SOMME | SUM | D4 | 15 | texte ignoré dans une plage mais pas en argument direct ; nombres stockés en texte | 🟢 |
| F2 | `fonction-moyenne` | MOYENNE | AVERAGE | D4 | 15 | cellules vides ignorées mais zéros comptés ; `#DIV/0!` si aucune valeur | 🟢 |
| F3 | `fonction-nb-nbval` | NB, NBVAL, NB.VIDE | COUNT, COUNTA, COUNTBLANK | D4 | 15 | NBVAL compte `""` renvoyé par une formule ; NB.VIDE aussi | 🟢 |
| F4 | `fonction-min-max` | MIN, MAX, GRANDE.VALEUR, PETITE.VALEUR | MIN, MAX, LARGE, SMALL | D4 | 15 | MIN d'une plage sans nombre = 0 | 🟢 |
| F5 | `fonction-si` | SI | IF | D4 | 20 | texte sans guillemets (`#NOM?`) ; 3e argument omis | 🟢 |
| F6 | `fonction-et-ou` | ET, OU, NON, OUX | AND, OR, NOT, XOR | F5 | 15 | `=SI(A1>5 ET A1<10;…)` n'existe pas ; écrire `10<A1<20` ne fait pas ce qu'on croit | 🟢 |
| F7 | `fonction-sierreur` | SIERREUR, SI.NON.DISP | IFERROR, IFNA | F5 | 15 | SIERREUR cache aussi les vraies erreurs ; préférer SI.NON.DISP pour les recherches | 🟢 |
| F8 | `fonction-si-conditions` | SI.CONDITIONS, SI.MULTIPLE | IFS, SWITCH | F5 | 20 | `#N/A` si aucune condition vraie ; `VRAI` comme dernière condition « sinon » | 🟢 |
| F9 | `fonction-nb-si` | NB.SI, NB.SI.ENS | COUNTIF, COUNTIFS | F5 | 20 | critère avec opérateur entre guillemets ; `"<>"&A1` ; jokers et `~` | 🟢 |
| F10 | `fonction-somme-si` | SOMME.SI, SOMME.SI.ENS | SUMIF, SUMIFS | F9 | 20 | ordre des arguments inversé entre les deux | 🟢 |
| F11 | `fonction-moyenne-si` | MOYENNE.SI, MOYENNE.SI.ENS, MAX.SI.ENS, MIN.SI.ENS | AVERAGEIF, AVERAGEIFS, MAXIFS, MINIFS | F10 | 20 | `#DIV/0!` si aucune ligne ne correspond | 🟢 |
| F12 | `fonction-recherchev` | RECHERCHEV, RECHERCHEH | VLOOKUP, HLOOKUP | F5 | 25 | 4e argument VRAI par défaut ; colonne codée en dur qui casse à l'insertion | 🟢 |
| F13 | `fonction-recherchex` | RECHERCHEX | XLOOKUP | F5 | 25 | plages de tailles différentes (`#VALEUR!`) ; modes de correspondance | 🟢 |
| F14 | `fonction-index-equiv` | INDEX, EQUIV, EQUIVX | INDEX, MATCH, XMATCH | F12 | 25 | EQUIV : 3e argument 1 par défaut (approximatif, données triées) | 🟢 |
| F15 | `fonction-arrondi` | ARRONDI, ARRONDI.SUP, ARRONDI.INF, ENT, ARRONDI.AU.MULTIPLE | ROUND, ROUNDUP, ROUNDDOWN, INT, MROUND | D8 | 20 | ENT des négatifs (`ENT(-2,5)` = -3) ; arrondi d'affichage | 🟢 |
| F16 | `fonction-concat` | CONCAT, JOINDRE.TEXTE, `&` (CONCATENER cité) | CONCAT, TEXTJOIN, `&` (CONCATENATE) | D4 | 20 | les nombres perdent leur format en texte ; ignorer les vides avec JOINDRE.TEXTE | 🟢 |
| F17 | `fonction-gauche-droite-stxt` | GAUCHE, DROITE, STXT | LEFT, RIGHT, MID | D4 | 20 | le résultat est du texte, même s'il ressemble à un nombre | 🟢 |
| F18 | `fonction-nbcar-supprespace` | NBCAR, SUPPRESPACE | LEN, TRIM | F17 | 15 | SUPPRESPACE réduit les espaces internes multiples ; l'espace insécable n'est pas supprimé | 🟢 |
| F19 | `fonction-texte` | TEXTE | TEXT | D8 | 25 | codes de format traduits (`jj/mm/aaaa` en FR, `dd/mm/yyyy` en EN) | 🟡 livré |
| F20 | `fonction-dates-base` | AUJOURDHUI, MAINTENANT, DATE, ANNEE, MOIS, JOUR, JOURSEM | TODAY, NOW, DATE, YEAR, MONTH, DAY, WEEKDAY | D8 | 20 | DATE accepte des mois > 12 (`DATE(2026;14;1)` = 01/02/2027) ; volatilité | 🟢 |
| F21 | `fonction-datedif-jours-ouvres` | DATEDIF, NB.JOURS.OUVRES, NB.JOURS.OUVRES.INTL | DATEDIF, NETWORKDAYS, NETWORKDAYS.INTL | F20 | 25 | DATEDIF absent de l'assistant de fonctions ; unité "MD" déconseillée par Microsoft ; bornes incluses | 🟢 |
| F22 | `fonction-sommeprod` | SOMMEPROD | SUMPRODUCT | F10 | 20 | plages de tailles différentes → `#VALEUR!` ; conditions multipliées `(A2:A9="Nord")*(B2:B9)` | 🟢 |
| F23 | `fonction-filtre-trier-unique` | FILTRE, TRIER, TRIERPAR, UNIQUE | FILTER, SORT, SORTBY, UNIQUE | I11 | 30 | `#PROPAGATION!` ; `#CALC!` pour un résultat vide | 🟢 |
| F24 | `fonction-trouve-cherche-substitue` | TROUVE, CHERCHE, SUBSTITUE, REMPLACER | FIND, SEARCH, SUBSTITUTE, REPLACE | F17 | 20 | TROUVE respecte la casse, CHERCHE non et accepte les jokers ; `#VALEUR!` si non trouvé | 🟢 |
| F25 | `fonction-majuscule-minuscule` | MAJUSCULE, MINUSCULE, NOMPROPRE | UPPER, LOWER, PROPER | D4 | 15 | NOMPROPRE met une majuscule après une apostrophe (« L'Arbre ») | 🟢 |
| F26 | `fonction-decaler-dates` | MOIS.DECALER, FIN.MOIS, SERIE.JOUR.OUVRE | EDATE, EOMONTH, WORKDAY | F20 | 20 | résultat affiché comme un nombre si la cellule n'est pas au format date | 🟢 |
| F27 | `fonction-est` | ESTVIDE, ESTNUM, ESTTEXTE, ESTERREUR, ESTNA | ISBLANK, ISNUMBER, ISTEXT, ISERROR, ISNA | F5 | 15 | ESTVIDE renvoie FAUX pour une cellule contenant `""` | 🟢 |

Ajouts par rapport à la liste initiale : F24 à F27 (fonctions très utilisées à ce niveau), et les compléments de famille (NB.VIDE, GRANDE.VALEUR, SI.NON.DISP, SI.MULTIPLE, MAX.SI.ENS, RECHERCHEH, EQUIVX, ENT, ARRONDI.AU.MULTIPLE, TRIERPAR…). Tous les noms français sont à confirmer avec la table de `FONCTIONS.md`.

## 5. Modules livrés en phase 4

Proposition, conforme à la suggestion du cahier des charges, qui couvre les 4 types d'exercice et le changement de langue :

| Module | Formule vérifiée | Manipulation | Défi / cas réel | QCM | Point fort pour la démonstration |
|---|---|---|---|---|---|
| D6 Références relatives et absolues | ✓ | ✓ (F4, recopie) | ✓ (conversion de devises) | ✓ | Diagnostic `relative-should-be-absolute`, `formulaShape` |
| D7 Fonctions de base | ✓ | ✓ (somme automatique) | — | ✓ | **Changement de langue** FR/EN montré explicitement |
| I1 La fonction SI (module Fonctions logiques) | ✓ | — | ✓ (commissions) | ✓ | VRAI/FAUX traduits, `requireFunctions` |
| I2 NB.SI / SOMME.SI (Calculs conditionnels) | ✓ | — | ✓ (tableau de bord) | ✓ | Critères, perturbation, diagnostic d'arguments inversés |
| I5 RECHERCHEX (Fonctions de recherche) | ✓ | ✓ (tri pour la recherche approximative) | ✓ (facture) | ✓ | Fonctions Microsoft 365 |

**Choix appliqué en phase 4** : ce sont les **modules de compétences** D6, D7, I1, I2 et I5 qui sont livrés, dans une version centrée sur leurs fonctions principales. I1 ne couvre pas encore SI.NON.DISP, et I2 ne couvre pas MAX.SI.ENS et MIN.SI.ENS (fiches de fonctions à venir). Les prérequis des modules livrés ne citent que des modules livrés ; les autres seront ajoutés avec leurs modules.

## 6. Deuxième lot

Les modules **D1 à D5** (`decouvrir-interface`, `saisir-donnees`, `selectionner-naviguer`, `premieres-formules`, `recopie-series`) sont livrés ensuite, avec les exercices prévus ci-dessus, sauf ce que le simulateur ne sait pas vérifier :

- l'usage d'une touche précise (F2, Ctrl+flèche, zone Nom) n'est pas enregistré : l'exercice vérifie le résultat (la cellule corrigée, la cellule sélectionnée) et l'énoncé indique la méthode ;
- l'affichage `####` d'une colonne trop étroite n'est pas simulé : il n'est pas enseigné ;
- les noms de jours et de mois suivent la langue choisie (lundi ou Monday), comme dans un Excel français ou anglais.

D6 a désormais D5 pour prérequis, et D7 a D4.

## 7. Troisième lot

Les modules **D8, D10, D11, D12 et I6** (`formats-nombre`, `trier-filtrer`, `messages-erreur`, `projet-debutant`, `arrondir`) sont livrés ensuite. Le parcours débutant est complet, sauf D9 (insertion et suppression de lignes et de colonnes, pas encore simulées).

Changements du simulateur, pour coller à Excel :

- une saisie dans une cellule au format Texte reste du texte, même une formule (`=A1*2` reste affiché tel quel) ;
- saisie automatique des pourcentages : dans une cellule déjà au format Pourcentage, taper 20 enregistre 0,2 et affiche 20 % (cas des nombres négatifs à vérifier, `FONCTIONS.md` §8 n° 56) ;
- la boîte de dialogue Trier propose « Ajouter un niveau » pour trier sur plusieurs colonnes.

Limites, signalées dans les modules :

- les boutons pour ajouter ou retirer des décimales n'existent pas encore : D8 n'enseigne pas le réglage du nombre de décimales ;
- le tri d'une plage qui contient des formules, et le tri d'un tableau filtré, ne sont pas disponibles : D10 et D12 demandent de trier avant d'écrire les formules ou de filtrer ;
- l'affichage `####` n'est pas simulé : D11 l'explique sans exercice ;
- `#N/A` est présenté dans D11 mais pratiqué dans I5, qui introduit les fonctions de recherche.

I1 a désormais D7 et D11 pour prérequis, comme prévu au §3.

## 8. Quatrième lot

Les modules **I3, I4, I11 et I12** (`travailler-texte`, `dates-heures`, `tableaux-dynamiques`, `projet-final`) sont livrés ensuite. Le parcours intermédiaire est complet, sauf I7 à I10 (feuilles et noms, mise en forme conditionnelle, validation des données, tableaux structurés ; I7 est livré ensuite, voir §15), qui demandent de nouvelles fonctions du simulateur.

Limites, signalées dans les modules :

- I3 n'enseigne pas TEXTE : la fonction n'est que partiellement simulée (fiche F19 plus tard) ;
- Excel change parfois le format d'une cellule Standard quand une formule utilise une date (`=A1+30` s'affiche en date). Le simulateur ne reproduit pas cette règle : les cellules résultat des exercices de I4 ont un format fixé (nombre entier, date), qu'Excel ne modifie pas ;
- le format `[h]:mm` (durées de plus de 24 heures) n'est pas disponible : I4 le mentionne sans exercice.

Le validateur compare maintenant un résultat qui déborde sur toute sa plage, pas seulement sur sa cellule d'ancrage.
- une seule formule qui déborde sur toute la cible (`=GAUCHE(A2:A6;5)` en B2 pour B2:B6) est juste dans Excel 365 mais refusée par le validateur des exercices de recopie (« B3 est vide ») : à prendre en charge plus tard ;
- TEXTE.APRES et TEXTE.AVANT (Excel 365) ne sont pas encore dans le moteur : I3 enseigne TROUVE avec GAUCHE, DROITE et STXT.

## 9. Fiches fonctions, premier lot

Les fiches **F1 à F6** (`fonction-somme`, `fonction-moyenne`, `fonction-nb-nbval`, `fonction-min-max`, `fonction-si`, `fonction-et-ou`) suivent le plan du §4 : à quoi ça sert et syntaxe dans les deux langues (composant `<Syntax>` du SDK), exemples, pièges, au moins une formule, un QCM et un cas réel court. Les prérequis « D4 » renvoient à `premieres-formules`.

## 10. Fiches fonctions, deuxième lot

Les fiches **F7 à F11** (`fonction-sierreur`, `fonction-si-conditions`, `fonction-nb-si`, `fonction-somme-si`, `fonction-moyenne-si`) suivent le même plan que le premier lot. Choix et limites :

- Quand la consigne nomme une fonction (« avec SOMME.SI »), l’exercice l’exige ; une formule équivalente avec une autre fonction est refusée avec un message qui le dit. Quand la consigne ne nomme pas de fonction, toute formule qui donne les bons résultats est acceptée.
- Une formule qui renvoie une erreur reçoit d’abord le message sur l’erreur : le diagnostic « plages inversées » de MOYENNE.SI (qui donne `#DIV/0!`) est donc donné comme indice plutôt que comme diagnostic.
- Les réponses en pourcentage se tapent sans le signe % (la zone de réponse lit « 75 % » comme 0,75).
- Faits vérifiés sur le moteur : NB.SI ignore la casse ; NB.SI.ENS et SOMME.SI.ENS avec des plages de tailles différentes renvoient `#VALEUR!` ; SOMME.SI sans ligne correspondante renvoie 0, MOYENNE.SI `#DIV/0!`, MAX.SI.ENS et MIN.SI.ENS 0 ; SI.CONDITIONS sans condition vraie et SI.MULTIPLE sans défaut renvoient `#N/A`.

## 11. Fiches fonctions, troisième lot

Les fiches **F12 à F16** (`fonction-recherchev`, `fonction-recherchex`, `fonction-index-equiv`, `fonction-arrondi`, `fonction-concat`). Choix et limites :

- RECHERCHEV : l’oubli du 4e argument sur un catalogue non trié fait l’objet d’un QCM et d’un indice, pas d’un diagnostic (le résultat contient souvent `#N/A`, dont le message passe en premier). Le cas réel montre l’usage légitime de la recherche approchée (barème trié).
- ARRONDI : les données évitent les valeurs exactement à mi-chemin (x,xx5), dont l’arrondi dépend des corrections décimales d’Excel non vérifiées (FONCTIONS.md, question 19). PLAFOND et PLANCHER ne sont pas disponibles : les variantes équivalentes avec ces fonctions ne sont pas proposées.
- CONCAT : la fonction TEXTE n’étant pas disponible (F19), la fiche signale seulement qu’un nombre collé à du texte perd son format.

## 12. Fiches fonctions, quatrième lot

Les fiches **F17, F18, F20, F21 et F22** (`fonction-gauche-droite-stxt`, `fonction-nbcar-supprespace`, `fonction-dates-base`, `fonction-datedif-jours-ouvres`, `fonction-sommeprod`). F19 (TEXTE) reste hors catalogue tant que la fonction n’est pas simulée ; son numéro d’ordre (19) est laissé libre. Choix et limites :

- SUPPRESPACE : l’espace insécable est seulement signalé, car la fonction CAR n’est pas disponible pour en fabriquer un dans un exercice.
- DATEDIF : l’unité « MD » n’est pas disponible (voir FONCTIONS.md) ; les données évitent les fins de mois, dont le calcul en « M » et « YD » reste à vérifier.
- AUJOURDHUI : les exercices fixent la date du jour au 15 mars 2026 pour que les résultats soient stables.
- SOMMEPROD : le piège des booléens non convertis (`SOMMEPROD((A2:A9="Nord"))` = 0) fait l’objet d’un QCM vérifié sur le moteur.

## 13. Fiches fonctions, cinquième lot

Les fiches **F23 à F27** (`fonction-filtre-trier-unique`, `fonction-trouve-cherche-substitue`, `fonction-majuscule-minuscule`, `fonction-decaler-dates`, `fonction-est`). Avec ce lot, toutes les fiches du catalogue sont livrées, sauf F19 (TEXTE). Choix et limites :

- FILTRE, TRIER, UNIQUE : la fiche complète le module I11 sans le répéter (conditions multipliées ou additionnées, `si_vide`, TRIERPAR, `exactement_une_fois`, imbrication). Les données évitent les doublons qui ne diffèrent que par la casse, dont le comportement d’UNIQUE reste à vérifier.
- SERIE.JOUR.OUVRE.INTL, ESTERR et ESTLOGIQUE ne sont pas disponibles dans le simulateur : la fiche ne les cite pas.
- NOMPROPRE : le QCM utilise l’apostrophe droite ('), celle que produit le clavier dans une formule.
- Une cellule au format Texte garde une formule comme texte, comme dans Excel : les résultats de SUBSTITUE ne sont donc pas pré-formatés en Texte.

## 14. Lignes, colonnes et feuilles (D9)

Le module **D9** (`lignes-colonnes-feuilles`) complète le parcours débutant. Le simulateur sait maintenant insérer et supprimer des lignes et des colonnes (références ajustées comme dans Excel, voir FONCTIONS.md §7.6), les masquer et les afficher, régler la largeur des colonnes, et renommer ou déplacer les onglets. Choix et limites :

- Les commandes sont dans le menu « Lignes et colonnes » de la barre d'outils (libellés du ruban d'Excel) et dans le clic droit sur les en-têtes (libellés courts du menu contextuel : « Insérer », « Supprimer », « Masquer », « Afficher ») ; la largeur se règle en faisant glisser le bord d'un en-tête ou avec « Largeur de colonne… », en pixels (Excel compte en caractères, ce que la leçon signale).
- L'extension automatique d'une plage à un nombre saisi juste après sa fin n'est pas simulée : le simulateur affiche une note à la place, et la leçon la mentionne sans l'exercer.
- Les opérations sur plusieurs cellules (copier, couper, coller, effacer, mettre en forme, recopier, trier, Ctrl+Entrée) sont refusées quand la sélection contient des cellules masquées à la main, car Excel agit aussi sur elles. Masquer des lignes d'un tableau filtré, ou filtrer un tableau qui en contient, est aussi refusé.
- La suppression d'une feuille n'est pas proposée (les formules qui lisent la feuille supprimée deviennent `#REF!` d'une façon que le modèle de formule ne représente pas encore à l'identique). Elle n'est pas dans les objectifs du module.
- Les brouillons gardent les lignes et colonnes masquées, les largeurs, les noms définis, et le nom et l'ordre des feuilles (chaque feuille de l'exercice est retrouvée par sa position d'origine).
- Les largeurs `columnWidths` des feuilles des modules sont maintenant appliquées (elles étaient ignorées jusqu'ici).

## 15. Références entre feuilles et plages nommées (I7)

Le module **I7** (`feuilles-et-noms`) entre dans le parcours intermédiaire après I6 (ordre 7). Le simulateur sait maintenant définir des noms. Choix et limites :

- On crée un nom en le tapant dans la zone Nom (sélection puis Entrée) ou dans le gestionnaire de noms (bouton « Noms… », Ctrl+F3), qui liste aussi les noms et permet de les supprimer. La zone Nom affiche le nom quand la sélection lui correspond exactement, comme Excel.
- Sous-ensemble des règles de nom d'Excel : commence par une lettre, `_` ou `\`, puis lettres, chiffres, `_` et `.`, sans espace, 255 caractères au plus, ne ressemble ni à une référence A1 ou L1C1, ni à VRAI/FAUX ; unique sans tenir compte de la casse. Un nom refusé affiche un message.
- Seule la portée « Classeur » existe ; la portée limitée à une feuille n'est pas proposée (la leçon le dit). Les noms ne peuvent désigner qu'une plage absolue de la grille, pas une constante, une formule ni une référence relative.
- Créer ou supprimer un nom n'est pas annulable et vide l'historique d'annulation (supposé, voir FONCTIONS.md n° 57).
- Désigner une cellule d'une autre feuille en cliquant pendant la saisie d'une formule n'est pas simulé : l'élève tape la référence (la leçon le signale). Les références 3D (`Feuil1:Feuil3!A1`) restent exclues.
- Exercices : défi « bilan du trimestre » (trois feuilles mensuelles), QCM sur les apostrophes, manipulation « nomme B1 TauxTVA », formule « prix TTC avec le nom », QCM sur la recopie d'un nom et sur la suppression d'un nom utilisé.

## 16. Mise en forme conditionnelle (I8)

Le module **I8** (`mise-en-forme-conditionnelle`) suit I7 dans le parcours intermédiaire (ordre 8, prérequis I1). Choix et limites (détail dans FONCTIONS.md §7.10) :

- Menu « Mise en forme conditionnelle » : Supérieur à…, Inférieur à…, Entre…, Égal à…, Texte qui contient…, Nouvelle règle : utiliser une formule…, Gérer les règles… (ordre, suppression), Effacer les règles de la feuille entière.
- Cinq préréglages de mise en forme d'Excel (remplissage et couleur de texte). Les doublons, annoncés dans les notions, ne sont pas simulés : le traitement exact d'Excel (casse, nombres et textes, cellules vides) n'est pas documenté de façon sûre.
- Les cellules qui ont des règles ne peuvent pas être copiées, collées, recopiées ni triées, et on ne peut pas insérer ou supprimer de lignes ou colonnes sur leur feuille : Excel déplacerait les règles, ce que le simulateur ne sait pas encore faire.
- La vérification compare l'effet des règles de l'élève à celui de la règle attendue, sur les données de l'exercice puis sur des données modifiées choisies autour des seuils : toute règle équivalente est acceptée, une règle juste seulement sur les données de départ est refusée. Une règle qui colore des cellules hors de la plage demandée est refusée aussi.
- Couper-coller est refusé sur une feuille qui a des règles (Excel mettrait à jour leurs références).
- Exercices : notes sous la moyenne en rouge, QCM sur la cellule vide, « Texte qui contient », ligne entière avec `=$C2="En retard"`, QCM sur la référence dans la règle, remise en ordre de deux règles.

## 17. Validation des données (I9)

Le module **I9** (`validation-donnees`) suit I8 dans le parcours intermédiaire (ordre 9, prérequis D7). Choix et limites (détail dans FONCTIONS.md §7.11) :

- Bouton « Validation des données… » : Autoriser (Tout, Nombre entier, Décimal, Liste, Date), condition, bornes ou source, liste déroulante dans la cellule, message de saisie, alerte d'erreur (style Arrêt seul), Effacer tout.
- La liste déroulante s'ouvre par la flèche de la cellule ou Alt+Bas ; le message de saisie s'affiche sous la cellule active et est lu par les lecteurs d'écran.
- La vérification compare les saisies acceptées et refusées par la règle de l'élève et par la règle attendue, sur des valeurs choisies autour des bornes et dans les listes, puis après les perturbations : toute règle équivalente est acceptée. Une source tapée à la main au lieu d'une plage est refusée grâce à une perturbation de la plage.
- Comme pour I8, copier, coller, recopier, trier, couper-coller et insérer ou supprimer des lignes et colonnes sont refusés autour des cellules validées.
- Exercices : liste Oui/Non, liste lue dans une plage avec `$`, notes décimales de 0 à 20 avec message d'erreur, QCM sur une valeur déjà saisie, date de rendu avec message de saisie, QCM sur le copier-coller qui remplace la validation.

## 18. Fiche TEXTE (F19)

La fiche **F19** (`fonction-texte`) occupe l'ordre 19 du parcours Fonctions (prérequis D8). Choix et limites (détail dans FONCTIONS.md, TEXT / TEXTE) :

- Codes enseignés : `0`, `#`, la virgule décimale, `%`, et les codes de date `j`, `jj`, `jjj`, `jjjj`, `mmmm`, `aaaa` (`d`, `dd`, `ddd`, `dddd`, `mmmm`, `yyyy` en anglais). Les codes anglais tapés dans une formule française sont refusés avec un message. Le séparateur de milliers n'est pas enseigné : son caractère dépend des réglages du système en français.
- Le simulateur traduit un code écrit dans la formule quand on change la langue des fonctions ; Excel ne le fait pas pour un classeur ouvert dans une autre langue. Une leçon le signale.
- Exercices : étiquette de prix avec deux décimales, QCM sur SOMME de résultats de TEXTE, date dans une phrase, jour de la semaine, mois et année, QCM sur les codes d'un Excel anglais.

## 19. Tableaux structurés (I10)

Le module **I10** (`tableaux-structures`) suit I9 dans le parcours intermédiaire (ordre 10, prérequis I2 et D10). Choix et limites (détail dans FONCTIONS.md §7.12) :

- Bouton « Mettre sous forme de tableau… » (plage proposée, « Mon tableau comporte des en-têtes ») et zone « Nom du tableau : » quand la cellule active est dans un tableau. Les en-têtes sont en gras sur fond coloré, les lignes alternées.
- Références structurées : `Ventes[Montant]`, `[@Prix]`, `Ventes[@Prix]`, `[@[Prix HT]]` et le nom seul. Cliquer une cellule du tableau pendant la saisie écrit `[@Col]`.
- Colonnes calculées et extension automatique (ligne sous le tableau, colonne à droite).
- La ligne de total n'est pas enseignée : elle repose sur SOUS.TOTAL, que le simulateur ne calcule pas. Les boutons de filtre du tableau ne sont pas proposés. Copier, coller, recopier, trier, filtrer et insérer ou supprimer autour d'un tableau sont refusés avec un message.
- Exercices : créer le tableau, le renommer Ventes, colonne calculée `=[@Qté]*[@Prix]` (références structurées exigées), QCM sur `[@Prix]`, total `=SOMME(Ventes[Montant])` hors du tableau, ajout d'une ligne qui agrandit le tableau et met à jour le total, QCM sur le copier-coller d'une référence structurée.

## 20. Graphiques (I13)

Le module **I13** (`graphiques`) suit I12 dans le parcours intermédiaire (ordre 13, prérequis D10). Il suit la proposition intermédiaire de l'analyse (section I13 ci-dessus) :

- Le simulateur ne crée pas de graphique et n'imite pas l'interface de création d'Excel. Les leçons et deux QCM montrent des aperçus SVG simplifiés et non modifiables (`@sdk/charts`), signalés comme tels.
- Compétences travaillées : choisir le type (histogramme, barres, courbes, secteurs, nuage de points), sélectionner la bonne plage avant d'insérer le graphique (en-têtes compris, sans titre, total ni commentaires), lire un graphique d'un œil critique (axe qui ne part pas de zéro, unités, nombre de secteurs, 3D).
- Exercices : quatre QCM sur le choix du type, deux manipulations vérifiées par la sélection (`A3:B9` sans le total, `A1:C7` sans la colonne de commentaires), un QCM sur un axe tronqué et un QCM de lecture d'une courbe (deux baisses).
- Un encadré « Dans Excel » indique Insertion, Graphiques recommandés, et Alt+F1 (graphique par défaut, un histogramme groupé tant qu'on ne l'a pas changé). L'exercice d'appariement envisagé n'est pas livré : les QCM couvrent le choix du type.

## 21. Tableaux croisés dynamiques (I14)

Le module **I14** (`tableaux-croises`) termine le parcours intermédiaire (ordre 14, prérequis I2 et D10). Il suit la proposition d'un TCD minimal (détail et limites dans FONCTIONS.md §7.13) :

- Bouton « Tableau croisé dynamique… » : Tableau/Plage (zone autour de la cellule active), emplacement sur la feuille active, un champ par zone (Lignes, Colonnes facultatif, Valeurs), Somme ou Nombre. Dans un tableau croisé dynamique, le bouton devient « Champs du tableau croisé… » et un bouton Actualiser apparaît.
- La liste de champs d'Excel (volet, cases à cocher, glisser-déposer) est remplacée par une liste par zone : seul le résultat est simulé, pas cette interface.
- Exercices : créer le tableau des montants par région, QCM sur Total général, ajouter les produits en colonnes, compter les ventes par vendeur, QCM sur la formule SOMME.SI.ENS équivalente, corriger une vente et actualiser, QCM sur une ligne ajoutée sous la source.

## 22. Tableaux croisés dynamiques avancés (I15)

Le module **I15** (`tableaux-croises-avances`, ordre 15, prérequis I14 et I10) étend le TCD minimal, à la demande d'Yves (périmètre « TCD étendu » ; détail et limites dans FONCTIONS.md §7.13) :

- « Champs du tableau croisé… » : deux champs en lignes, un en colonnes, un filtre du rapport, trois valeurs, chacune avec sa synthèse (Somme, Nombre, Moyenne, Max, Min) et son affichage (Aucun calcul, % du total général).
- « Filtres et tri du tableau croisé… » réunit les boutons de filtre d'Excel : éléments cochés du filtre du rapport et des champs en lignes et en colonnes, tri par étiquettes ou par valeurs.
- Source dans un tableau, désignée par son nom.
- Exercices : ajouter les vendeurs sous les régions, QCM sur le sous-total, ajouter Moyenne et Max, QCM sur la moyenne du total général, afficher la part du total, classer les vendeurs, filtrer les stylos, décocher une région, QCM sur le total après un filtre, partir du tableau Ventes puis actualiser.
- Non proposés (option « Étendu + dates et segments » écartée) : regroupement des dates, segments, chronologies.
