# Fonctions, conventions FR/EN et règles de calcul

> Statut : **proposition, à valider**. Référence : **Excel pour Microsoft 365**. Ce document est la spécification du moteur de formules : table de correspondance FR/EN, règles de calcul retenues, et liste des cas incertains à vérifier dans un vrai Excel.
>
> Légende de la colonne « Vérif. » : ✅ comportement documenté par Microsoft, connu avec une forte confiance ; le lien exact vers la page de documentation sera cité dans le code et dans les tests en phase 1 · 🔎 **à confirmer** dans un vrai Excel (voir §8). Remarque honnête : l'accès au site support.microsoft.com était bloqué depuis l'environnement de rédaction, seule la page française sur les tableaux dynamiques a pu être lue (elle confirme `#PROPAGATION!`). Les ✅ restent donc à relier à leur source en phase 1, et tout ✅ qui ne trouve pas de source passera en 🔎. Les sources de référence prévues sont la documentation Microsoft (support.microsoft.com, en anglais et en français) et, pour les noms français, l'interface d'Excel FR elle-même ou le complément « Functions Translator » de Microsoft. **Attention** : certaines pages françaises du support Microsoft sont traduites automatiquement et contiennent des noms de fonctions erronés ; elles ne servent pas de référence pour les noms.

## 1. Conventions par langue

| Élément | FR | EN | Vérif. |
|---|---|---|---|
| Séparateur d'arguments | `;` | `,` | ✅ |
| Séparateur décimal (saisie et affichage) | `,` | `.` | ✅ |
| Séparateur de milliers (affichage) | espace (insécable fine U+202F ou insécable U+00A0 selon Windows) | `,` | 🔎 caractère exact |
| Booléens | `VRAI`, `FAUX` | `TRUE`, `FALSE` | ✅ |
| Booléen converti en texte (`=A1&""`) | `"VRAI"` / `"FAUX"` | `"TRUE"` / `"FALSE"` | 🔎 |
| Format de date courte | `jj/mm/aaaa` | `m/d/yyyy` (anglais États-Unis, voir ARCHITECTURE §13) | 🔎 |
| Codes de format dans TEXTE | `j`, `m`, `a`, `h`, `s`… (`"jj/mm/aaaa"`) | `d`, `m`, `y`, `h`, `s`… (`"dd/mm/yyyy"`) | 🔎 liste complète |
| Constantes matricielles `{…}` | séparateur de colonnes et de lignes propres au FR | `,` colonnes, `;` lignes | 🔎 → **hors périmètre v1** |
| Opérateur d'union | `;` entre parenthèses | `,` entre parenthèses | → **hors périmètre v1** |
| Opérateur d'intersection | espace | espace | → **hors périmètre v1** |

Hors périmètre signifie : la syntaxe est **refusée avec un message** (« Cette écriture n'est pas prise en charge par le simulateur »), jamais interprétée de travers.

Quand la langue change :
- les formules sont réimprimées à partir de leurs jetons canoniques (aucune perte, espaces conservés) ;
- les nombres affichés changent de séparateur décimal ;
- les **chaînes entre guillemets ne sont pas traduites** (`"Nord"` reste `"Nord"`). Exception notable à signaler aux auteurs de modules : un critère `">2.5"` écrit dans une chaîne n'est pas converti. Dans Excel FR, le critère s'écrirait `">2,5"`. Règle SDK : dans les formules canoniques, les nombres à l'intérieur des critères textuels sont interdits par le validateur de module (utiliser `">"&2.5` ou une cellule), pour garantir un affichage correct dans les deux langues. 🔎 Vérifier comment Excel FR interprète `">2.5"` dans NB.SI.

## 2. Opérateurs et priorité

Ordre d'évaluation (source : Microsoft, « Opérateurs de calcul et priorité dans Excel ») ✅, du plus prioritaire au moins prioritaire :

| Rang | Opérateur | Rôle |
|---|---|---|
| 1 | `:` (et en théorie espace, union) | Plage |
| 2 | `-` unaire (et `+` unaire) | Négation |
| 3 | `%` (postfixé) | Pourcentage : divise par 100 |
| 4 | `^` | Puissance |
| 5 | `*` `/` | Multiplication, division |
| 6 | `+` `-` | Addition, soustraction |
| 7 | `&` | Concaténation |
| 8 | `=` `<` `>` `<=` `>=` `<>` | Comparaison |

Conséquences testées :

| Formule | Résultat Excel | Raison | Vérif. |
|---|---|---|---|
| `=-2^2` | `4` | la négation passe avant `^` | ✅ |
| `=0-2^2` | `-4` | ici `-` est une soustraction | ✅ |
| `=2^3^2` | `64` | `^` est associatif à gauche dans Excel : (2^3)^2 | 🔎 |
| `=50%` | `0.5` | | ✅ |
| `=10+50%` | `10.5` | | ✅ |
| `=2^50%` | `1.41421356237310` | `%` avant `^` | 🔎 |
| `=1+2&3` | `"33"` | `&` après `+` | ✅ |
| `=1+2=3` | `TRUE` | comparaison en dernier | ✅ |
| `=--"5"` | `5` | double négation | ✅ |
| `="a"="A"` | `TRUE` | comparaison insensible à la casse | ✅ |

Opérandes vides : `=A1+1` avec A1 vide vaut `1` ; un argument omis (`=SUM(A1;)`) vaut 0 (ou chaîne vide selon le contexte de la fonction). 🔎 pour chaque fonction enseignée.

## 3. Erreurs

| Code interne | EN | FR | Cause typique | Vérif. |
|---|---|---|---|---|
| `DIV0` | `#DIV/0!` | `#DIV/0!` | division par zéro ou par une cellule vide | ✅ |
| `NA` | `#N/A` | `#N/A` | valeur non trouvée (recherches), `NA()` | ✅ |
| `NAME` | `#NAME?` | `#NOM?` | nom de fonction ou nom défini inconnu, texte sans guillemets | ✅ |
| `VALUE` | `#VALUE!` | `#VALEUR!` | mauvais type d'argument | ✅ |
| `REF` | `#REF!` | `#REF!` | référence supprimée ou hors feuille | ✅ |
| `NUM` | `#NUM!` | `#NOMBRE!` | nombre invalide (date négative, k hors limites…) | ✅ |
| `NULL` | `#NULL!` | `#NUL!` | intersection vide (non produite en v1) | 🔎 |
| `SPILL` | `#SPILL!` | `#PROPAGATION!` | plage de débordement occupée | ✅ (page Microsoft FR sur les tableaux dynamiques) |
| `CALC` | `#CALC!` | `#CALC!` | tableau vide (FILTRE sans résultat) | 🔎 |
| — | `####` | `####` | **pas une erreur** : colonne trop étroite ou date négative | ✅ |

Propagation : une opération ou une fonction qui reçoit une erreur renvoie cette erreur, sauf les fonctions qui la testent (SIERREUR, SI.NON.DISP, ESTERREUR, ESTNA…) et NB/NBVAL (qui comptent ou ignorent). Si plusieurs opérandes sont en erreur, l'opérande **le plus à gauche** l'emporte ; dans une plage, la première erreur dans l'ordre de parcours ligne par ligne. 🔎 ordre de parcours.

Les littéraux d'erreur sont saisissables dans les formules (`=SI(A1=0;#N/A;A1)`) et traduits à l'affichage.

## 4. Table de correspondance des fonctions

Toutes les fonctions ci-dessous sont **implémentées** (statut `supported: true`). La table du code contient en plus une liste de fonctions Excel connues mais **non implémentées** (`supported: false`) pour pouvoir dire « non disponible dans le simulateur » au lieu de `#NOM?`.

Les noms d'arguments français sont ceux affichés dans l'info-bulle d'Excel FR, à confirmer 🔎 pour chacun. Arguments facultatifs entre crochets.

### 4.1 Mathématiques et statistiques

| EN | FR | Syntaxe FR | Vérif. nom FR |
|---|---|---|---|
| SUM | SOMME | `SOMME(nombre1; [nombre2]; …)` | ✅ |
| AVERAGE | MOYENNE | `MOYENNE(nombre1; [nombre2]; …)` | ✅ |
| COUNT | NB | `NB(valeur1; [valeur2]; …)` | ✅ |
| COUNTA | NBVAL | `NBVAL(valeur1; [valeur2]; …)` | ✅ |
| COUNTBLANK | NB.VIDE | `NB.VIDE(plage)` | 🔎 |
| MIN | MIN | `MIN(nombre1; [nombre2]; …)` | ✅ |
| MAX | MAX | `MAX(nombre1; [nombre2]; …)` | ✅ |
| LARGE | GRANDE.VALEUR | `GRANDE.VALEUR(matrice; k)` | 🔎 |
| SMALL | PETITE.VALEUR | `PETITE.VALEUR(matrice; k)` | 🔎 |
| ROUND | ARRONDI | `ARRONDI(nombre; no_chiffres)` | ✅ |
| ROUNDUP | ARRONDI.SUP | `ARRONDI.SUP(nombre; no_chiffres)` | ✅ |
| ROUNDDOWN | ARRONDI.INF | `ARRONDI.INF(nombre; no_chiffres)` | ✅ |
| INT | ENT | `ENT(nombre)` | 🔎 |
| MROUND | ARRONDI.AU.MULTIPLE | `ARRONDI.AU.MULTIPLE(nombre; multiple)` | 🔎 |
| ABS | ABS | `ABS(nombre)` | ✅ |
| MOD | MOD | `MOD(nombre; diviseur)` | ✅ |
| PRODUCT | PRODUIT | `PRODUIT(nombre1; [nombre2]; …)` | 🔎 |
| SUMPRODUCT | SOMMEPROD | `SOMMEPROD(matrice1; [matrice2]; …)` | ✅ |
| SEQUENCE | SEQUENCE | `SEQUENCE(lignes; [colonnes]; [début]; [pas])` | 🔎 |

### 4.2 Logique

| EN | FR | Syntaxe FR | Vérif. |
|---|---|---|---|
| IF | SI | `SI(test_logique; [valeur_si_vrai]; [valeur_si_faux])` | ✅ |
| AND | ET | `ET(valeur_logique1; [valeur_logique2]; …)` | ✅ |
| OR | OU | `OU(valeur_logique1; [valeur_logique2]; …)` | ✅ |
| NOT | NON | `NON(valeur_logique)` | ✅ |
| XOR | OUX | `OUX(valeur_logique1; [valeur_logique2]; …)` | 🔎 |
| IFERROR | SIERREUR | `SIERREUR(valeur; valeur_si_erreur)` | ✅ |
| IFNA | SI.NON.DISP | `SI.NON.DISP(valeur; valeur_si_na)` | 🔎 |
| IFS | SI.CONDITIONS | `SI.CONDITIONS(test_logique1; valeur_si_vrai1; …)` | ✅ |
| SWITCH | SI.MULTIPLE | `SI.MULTIPLE(expression; valeur1; résultat1; …; [défaut])` | 🔎 |
| TRUE | VRAI | `VRAI()` | ✅ |
| FALSE | FAUX | `FAUX()` | ✅ |

### 4.3 Calculs conditionnels

| EN | FR | Syntaxe FR | Vérif. |
|---|---|---|---|
| COUNTIF | NB.SI | `NB.SI(plage; critère)` | ✅ |
| COUNTIFS | NB.SI.ENS | `NB.SI.ENS(plage_critères1; critères1; …)` | ✅ |
| SUMIF | SOMME.SI | `SOMME.SI(plage; critère; [somme_plage])` | ✅ |
| SUMIFS | SOMME.SI.ENS | `SOMME.SI.ENS(plage_somme; plage_critères1; critères1; …)` | ✅ |
| AVERAGEIF | MOYENNE.SI | `MOYENNE.SI(plage; critère; [plage_moyenne])` | ✅ |
| AVERAGEIFS | MOYENNE.SI.ENS | `MOYENNE.SI.ENS(plage_moyenne; plage_critères1; critères1; …)` | ✅ |
| MAXIFS | MAX.SI.ENS | `MAX.SI.ENS(plage_max; plage_critères1; critères1; …)` | 🔎 |
| MINIFS | MIN.SI.ENS | `MIN.SI.ENS(plage_min; plage_critères1; critères1; …)` | 🔎 |

### 4.4 Recherche et référence

| EN | FR | Syntaxe FR | Vérif. |
|---|---|---|---|
| VLOOKUP | RECHERCHEV | `RECHERCHEV(valeur_cherchée; table_matrice; no_index_col; [valeur_proche])` | ✅ |
| HLOOKUP | RECHERCHEH | `RECHERCHEH(valeur_cherchée; table_matrice; no_index_lig; [valeur_proche])` | ✅ |
| XLOOKUP | RECHERCHEX | `RECHERCHEX(valeur_cherchée; tableau_recherche; tableau_renvoyé; [si_non_trouvé]; [mode_correspondance]; [mode_recherche])` | ✅ |
| MATCH | EQUIV | `EQUIV(valeur_cherchée; tableau_recherche; [type])` | ✅ |
| XMATCH | EQUIVX | `EQUIVX(valeur_cherchée; tableau_recherche; [mode_correspondance]; [mode_recherche])` | 🔎 |
| INDEX | INDEX | `INDEX(matrice; no_lig; [no_col])` | ✅ |
| CHOOSE | CHOISIR | `CHOISIR(no_index; valeur1; …)` | 🔎 |
| ROWS / COLUMNS | LIGNES / COLONNES | `LIGNES(tableau)` | 🔎 |
| FILTER | FILTRE | `FILTRE(tableau; inclure; [si_vide])` | ✅ |
| SORT | TRIER | `TRIER(tableau; [index_tri]; [ordre_tri]; [par_col])` | 🔎 |
| SORTBY | TRIERPAR | `TRIERPAR(tableau; par_tableau1; [ordre_tri1]; …)` | 🔎 |
| UNIQUE | UNIQUE | `UNIQUE(tableau; [par_col]; [exactement_une_fois])` | 🔎 |

### 4.5 Texte

| EN | FR | Syntaxe FR | Vérif. |
|---|---|---|---|
| CONCAT | CONCAT | `CONCAT(texte1; [texte2]; …)` | 🔎 |
| CONCATENATE | CONCATENER | `CONCATENER(texte1; [texte2]; …)` | ✅ |
| TEXTJOIN | JOINDRE.TEXTE | `JOINDRE.TEXTE(délimiteur; ignorer_vide; texte1; …)` | 🔎 |
| LEFT | GAUCHE | `GAUCHE(texte; [no_car])` | ✅ |
| RIGHT | DROITE | `DROITE(texte; [no_car])` | ✅ |
| MID | STXT | `STXT(texte; no_départ; no_car)` | ✅ |
| LEN | NBCAR | `NBCAR(texte)` | ✅ |
| TRIM | SUPPRESPACE | `SUPPRESPACE(texte)` | ✅ |
| UPPER | MAJUSCULE | `MAJUSCULE(texte)` | ✅ |
| LOWER | MINUSCULE | `MINUSCULE(texte)` | ✅ |
| PROPER | NOMPROPRE | `NOMPROPRE(texte)` | ✅ |
| FIND | TROUVE | `TROUVE(texte_cherché; texte; [no_départ])` | ✅ |
| SEARCH | CHERCHE | `CHERCHE(texte_cherché; texte; [no_départ])` | 🔎 |
| SUBSTITUTE | SUBSTITUE | `SUBSTITUE(texte; ancien_texte; nouveau_texte; [no_position])` | ✅ |
| REPLACE | REMPLACER | `REMPLACER(ancien_texte; no_départ; no_car; nouveau_texte)` | 🔎 |
| TEXT | TEXTE | `TEXTE(valeur; format_texte)` | ✅ |
| VALUE | CNUM | `CNUM(texte)` | 🔎 |

### 4.6 Dates et heures

| EN | FR | Syntaxe FR | Vérif. |
|---|---|---|---|
| TODAY | AUJOURDHUI | `AUJOURDHUI()` | ✅ |
| NOW | MAINTENANT | `MAINTENANT()` | ✅ |
| DATE | DATE | `DATE(année; mois; jour)` | ✅ |
| YEAR | ANNEE | `ANNEE(numéro_de_série)` | ✅ |
| MONTH | MOIS | `MOIS(numéro_de_série)` | ✅ |
| DAY | JOUR | `JOUR(numéro_de_série)` | ✅ |
| WEEKDAY | JOURSEM | `JOURSEM(numéro_de_série; [type_retour])` | ✅ |
| TIME | TEMPS | `TEMPS(heure; minute; seconde)` | 🔎 |
| HOUR / MINUTE / SECOND | HEURE / MINUTE / SECONDE | | ✅ |
| DATEDIF | DATEDIF | `DATEDIF(date_début; date_fin; unité)` (non listée dans l'assistant) | ✅ |
| NETWORKDAYS | NB.JOURS.OUVRES | `NB.JOURS.OUVRES(date_début; date_fin; [jours_fériés])` | ✅ |
| NETWORKDAYS.INTL | NB.JOURS.OUVRES.INTL | `NB.JOURS.OUVRES.INTL(date_début; date_fin; [week-end]; [jours_fériés])` | ✅ |
| WORKDAY | SERIE.JOUR.OUVRE | `SERIE.JOUR.OUVRE(date_départ; nb_jours; [jours_fériés])` | 🔎 |
| EDATE | MOIS.DECALER | `MOIS.DECALER(date_départ; mois)` | 🔎 |
| EOMONTH | FIN.MOIS | `FIN.MOIS(date_départ; mois)` | ✅ |
| DAYS | JOURS | `JOURS(date_fin; date_début)` | 🔎 |

### 4.7 Information

| EN | FR | Vérif. |
|---|---|---|
| ISBLANK | ESTVIDE | ✅ |
| ISNUMBER | ESTNUM | ✅ |
| ISTEXT | ESTTEXTE | ✅ |
| ISERROR | ESTERREUR | ✅ |
| ISNA | ESTNA | ✅ |
| NA | NA | ✅ |

Tests automatiques de la table : bijection EN ↔ FR (aucun doublon dans un sens ni dans l'autre), chaque fonction du registre a une traduction, chaque fonction de `functionsCovered` des manifestes existe, aucun nom FR ne contient de caractère accentué non prévu (Excel FR écrit `ANNEE`, sans accent).

## 5. Règles de calcul générales

### 5.1 Types et conversions

| Contexte | Règle | Exemples | Vérif. |
|---|---|---|---|
| Arithmétique (`+ - * / ^`, `%`, négation) | texte converti en nombre s'il est lisible comme une saisie numérique **dans la locale** ; sinon `#VALUE!` ; booléen → 1/0 ; vide → 0 | `="2"+3` → 5 ; `="abc"+1` → `#VALUE!` ; `=TRUE+1` → 2 ; `="50%"*2` → 1 | ✅ / 🔎 pour `"50%"`, `" 2 "`, dates en texte |
| Concaténation `&` | nombre → texte au format Standard (pas le format affiché de la cellule) ; booléen → `VRAI`/`TRUE` ; vide → `""` | `=A1&""` avec A1 = 0,5 affiché `50 %` → `"0,5"` en FR | 🔎 |
| Comparaison | **aucune** conversion texte ↔ nombre : ordre des types nombres < texte < FAUX < VRAI ; texte comparé sans tenir compte de la casse ; vide se compare comme 0, `""` ou FAUX selon l'autre opérande | `="1"=1` → FALSE ; `="a"<"B"` → TRUE ; `=A1=0` et `=A1=""` → TRUE si A1 vide ; `="z"<1` → FALSE | ✅ / 🔎 ordre des caractères spéciaux et accents |
| Condition (SI, ET…) | nombre ≠ 0 → VRAI ; texte → `#VALUE!` (même `"VRAI"` ? 🔎) | `=SI(5;"o";"n")` → `"o"` | 🔎 |
| Référence à une cellule vide en résultat | une formule `=A1` avec A1 vide affiche `0` | | ✅ |

### 5.2 Arguments directs et plages

C'est la règle la plus souvent mal simulée. Chaque fonction d'agrégation reçoit des arguments de trois sortes : **valeur directe** (littéral ou expression), **référence** (cellule ou plage), **tableau** (résultat d'une formule matricielle). Règles retenues (source : pages Microsoft de chaque fonction) :

| Fonction | Valeur directe : nombre | : booléen | : texte numérique `"3"` | : texte non numérique | Plage/tableau : nombre | : booléen | : texte | : vide | Erreur |
|---|---|---|---|---|---|---|---|---|---|
| SUM, PRODUCT | compté | compté (1/0) | converti | `#VALUE!` | compté | ignoré | ignoré | ignoré | propagée |
| AVERAGE | compté | compté | converti | `#VALUE!` | compté | ignoré | ignoré | ignoré | propagée |
| MIN, MAX | compté | compté | converti | `#VALUE!` | compté | ignoré | ignoré | ignoré | propagée |
| COUNT | compté | compté | compté | non compté | compté | non compté | non compté | non compté | **non comptée, pas de propagation** |
| COUNTA | compté | compté | compté | compté | compté | compté | compté (y compris `""` renvoyé par une formule) | non compté | **comptée** |

Vérif. : ✅ pour SUM, AVERAGE, COUNT, COUNTA, MIN, MAX (documentation Microsoft). 🔎 Le cas « tableau littéral ou résultat matriciel » (`=SUM({"1";2})`, `=SUM(--A1:A3)`) est supposé se comporter comme une plage : à vérifier.

Cas limites retenus : `AVERAGE` sans aucune valeur comptée → `#DIV/0!` ; `MIN`/`MAX` sans aucune valeur → `0` ✅ ; une date est un nombre (comptée partout).

## 6. Règles par fonction

### SUM / SOMME
Voir §5.2. `=SUM()` sans argument : refusé à la saisie (Excel demande au moins un argument) 🔎.

### AVERAGE / MOYENNE
Voir §5.2. Les zéros comptent, les cellules vides non : `=AVERAGE(A1:A4)` avec 10, 0, vide, 20 → 10.

### COUNT, COUNTA, COUNTBLANK / NB, NBVAL, NB.VIDE
COUNTBLANK compte les cellules vides **et** celles qui contiennent `""` renvoyé par une formule ; ne compte pas 0 ✅. Accepte une plage uniquement.

### MIN, MAX, LARGE, SMALL
LARGE/SMALL : `k` ≤ 0 ou > nombre de valeurs → `#NUM!` ✅ ; texte et booléens de la plage ignorés.

### ROUND, ROUNDUP, ROUNDDOWN, INT, MROUND
- ROUND : arrondi **au plus loin de zéro** pour les demis : `ROUND(2.5;0)` = 3, `ROUND(-2.5;0)` = -3 ✅. `no_chiffres` négatif arrondit à gauche de la virgule : `ROUND(1234;-2)` = 1200 ✅. `no_chiffres` non entier tronqué 🔎.
- ROUNDUP s'éloigne de zéro, ROUNDDOWN se rapproche de zéro ✅.
- INT arrondit vers le bas (vers −∞) : `INT(-2.5)` = −3 ✅.
- MROUND : `nombre` et `multiple` de signes différents → `#NUM!` ✅ ; demi-multiple arrondi au plus loin de zéro ✅ (les cas en virgule flottante restent à vérifier, §8).
- Implémentation : arrondi décimal fait sur la représentation décimale à 15 chiffres significatifs pour éviter `ROUND(1.005;2)` = 1 dû au binaire. **Cas à vérifier** §8.

### IF / SI
- Évaluation **paresseuse** : seule la branche choisie est évaluée (une erreur dans l'autre branche n'apparaît pas) ✅.
- `valeur_si_faux` omis → `FALSE` ; présent mais vide (`=IF(A1>0;"x";)`) → `0` ✅.
- Test qui est un tableau → résultat matriciel qui déborde.

### AND, OR, NOT, XOR
Dans une plage : texte et vides ignorés ; si aucune valeur logique ou numérique n'est trouvée → `#VALUE!` ✅. Texte direct non convertible → `#VALUE!` 🔎 (cas `"VRAI"` direct).

### IFERROR, IFNA
Si `valeur` est une erreur (n'importe laquelle pour IFERROR, seulement `#N/A` pour IFNA) → `valeur_si_erreur`, sinon `valeur`. `valeur` qui référence une cellule vide → `0` 🔎.

### IFS, SWITCH
IFS : aucune condition vraie → `#N/A` ✅ ; nombre d'arguments impair → refusé à la saisie 🔎. SWITCH : aucune correspondance et pas de défaut → `#N/A` ✅ ; comparaison insensible à la casse 🔎.

### COUNTIF, COUNTIFS, SUMIF, SUMIFS, AVERAGEIF(S), MAXIFS, MINIFS — critères
Analyse d'un critère (`criteria.ts`), sources Microsoft des fonctions NB.SI et SOMME.SI.ENS :

1. Si le critère est un **nombre, un booléen ou une erreur** (pas un texte) : égalité avec ce type.
2. Si c'est un **texte** : préfixe d'opérateur éventuel parmi `>=`, `<=`, `<>`, `=`, `>`, `<` (le plus long d'abord), puis la valeur.
3. La valeur est interprétée comme un nombre ou une date **selon la locale** si elle en a l'air (`">2,5"` en FR, `">1/1/2026"` en EN 🔎), un booléen si c'est `VRAI`/`FAUX` (FR) ou `TRUE`/`FALSE` (EN) 🔎, sinon du texte.
4. Comparaison texte : insensible à la casse ; jokers `*` (n caractères), `?` (un caractère), `~` échappe le caractère suivant (`~*`, `~?`, `~~`) ; jokers actifs avec `=` et `<>` seulement ✅.
5. Comparaison numérique (`">5"`) : seules les cellules numériques participent ; le texte est ignoré ✅.
6. Cas particuliers :
   - `""` (critère vide) : cellules vides **et** cellules contenant `""` ✅ ;
   - `"="` : cellules **réellement vides** uniquement 🔎 ;
   - `"<>"` : cellules non vides 🔎 (une cellule contenant `""` issue d'une formule compte-t-elle ?) ;
   - critère numérique `5` (ou `"5"`) : correspond aux nombres 5 **et** aux textes `"5"` de la plage 🔎 ;
   - critère de plus de 255 caractères → `#VALUE!` ✅.
7. SUMIF avec `somme_plage` de taille différente : Excel utilise la cellule en haut à gauche de `somme_plage` et une zone de même taille que `plage` ✅ (documenté). **Choix** : on l'implémente fidèlement, et le diagnostic de module avertit l'élève.
8. Fonctions .ENS (-IFS) : toutes les plages doivent avoir la même taille, sinon `#VALUE!` ✅. Les conditions se combinent en ET.
9. AVERAGEIF(S) sans ligne correspondante → `#DIV/0!` ✅. MAXIFS/MINIFS sans ligne → `0` ✅.
10. Cellules de la plage à additionner qui contiennent du texte ou des booléens : ignorées ✅.

### VLOOKUP / RECHERCHEV, HLOOKUP / RECHERCHEH
- `valeur_proche` omis = **VRAI** (approximatif) ✅.
- Exact (`FAUX` ou `0`) : première correspondance, insensible à la casse, jokers acceptés si la valeur cherchée est du texte ✅. Absent → `#N/A`.
- Approximatif : plus grande valeur ≤ valeur cherchée, en supposant la première colonne triée ; valeur plus petite que la première → `#N/A` ✅. Algorithme exact sur données **non triées** (recherche dichotomique) : **à vérifier** §8 ; les exercices ne dépendent pas de la valeur exacte renvoyée : ils refusent seulement l'oubli du 4e argument, qui donne au moins un résultat faux ou `#N/A` sur leurs données (fiche F12).
- `no_index_col` < 1 → `#VALUE!` ; > nombre de colonnes → `#REF!` ✅.

### XLOOKUP / RECHERCHEX
- `mode_correspondance` : 0 exact (défaut), −1 exact ou inférieur suivant, 1 exact ou supérieur suivant, 2 jokers ✅. Jokers **inactifs** par défaut ✅.
- `mode_recherche` : 1 du premier au dernier (défaut), −1 du dernier au premier, 2 dichotomique croissant, −2 dichotomique décroissant ✅.
- Non trouvé : `si_non_trouvé` s'il est fourni, sinon `#N/A` ✅.
- `tableau_recherche` et `tableau_renvoyé` de tailles incompatibles → `#VALUE!` ✅.
- `tableau_renvoyé` à plusieurs colonnes → résultat matriciel qui déborde ✅.

### MATCH / EQUIV, XMATCH / EQUIVX
EQUIV : `type` 1 par défaut (plus grande valeur ≤, données croissantes), 0 exact (jokers acceptés), −1 (plus petite valeur ≥, données décroissantes) ✅. Renvoie une position relative à la plage. EQUIVX : mêmes modes que RECHERCHEX ✅.

### INDEX
`INDEX(matrice; no_lig; [no_col])` ; plage à une seule ligne ou colonne : un seul indice suffit ✅ ; indice hors limites → `#REF!` ✅ ; `no_lig` = 0 → colonne entière (débordement) ✅. La forme « référence » à plusieurs zones est hors périmètre.

### CONCAT, CONCATENATE, TEXTJOIN, &
CONCAT accepte des plages (CONCATENATE non) ✅ ; cellules vides ignorées. TEXTJOIN : `ignorer_vide` VRAI ignore les cellules vides et les chaînes vides ✅. Résultat de plus de 32 767 caractères → `#VALUE!` ✅.

### LEFT, RIGHT, MID, LEN
`no_car` omis = 1 (LEFT/RIGHT) ✅ ; `no_car` < 0 → `#VALUE!` ✅ ; `no_départ` < 1 → `#VALUE!` ; `no_départ` > longueur → `""` ✅. Un nombre est d'abord converti en texte au format Standard (`=LEFT(1234,5;2)` → `"12"`) ; une date donne les chiffres de son numéro de série ✅.

### TRIM
Supprime les espaces ASCII 32 en début et fin et réduit les espaces internes multiples à un seul ✅ ; l'espace insécable (160) n'est **pas** supprimé ✅.

### UPPER, LOWER, PROPER
PROPER met en majuscule la première lettre de chaque suite de lettres (après tout caractère non-lettre, y compris chiffre et apostrophe) et le reste en minuscules ✅ (`"l'arbre"` → `"L'Arbre"` ✅).

### FIND, SEARCH, SUBSTITUTE, REPLACE
FIND : sensible à la casse, sans jokers ; SEARCH : insensible, jokers ✅. Non trouvé → `#VALUE!` ✅. `texte_cherché` vide → renvoie `no_départ` ✅. SUBSTITUTE : `no_position` remplace seulement cette occurrence ✅.

### TEXT / TEXTE 🟡
Sous-ensemble pris en charge : `0`, `#`, `,`/`.` décimal, séparateur de milliers, `%`, texte entre guillemets, codes de date et d'heure (FR : `j jj jjj jjjj m mm mmm mmmm aa aaaa h hh mm ss` ; EN : `d dd ddd dddd m mm mmm mmmm yy yyyy h hh mm ss`), `AM/PM`. Tout autre code (sections `;`, couleurs, conditions, `@`, `?`, `*`, `_`, fractions, notation scientifique) → « Ce format n'est pas pris en charge par le simulateur ». Les codes sont **ceux de la langue d'Excel** : `=TEXTE(A1;"jj/mm/aaaa")` en FR, `=TEXT(A1,"dd/mm/yyyy")` en EN. **Point délicat** : la chaîne de format est un texte, donc non traduite lors du changement de langue. Choix proposé : les formules canoniques des modules n'écrivent jamais de code de format en dur ; elles utilisent une cellule de paramètre, ou bien le SDK traduit les codes pour les cas simples (`dd/mm/yyyy` ↔ `jj/mm/aaaa`) via `formatCodes.ts`, avec une note pédagogique. 🔎 tout le comportement de TEXTE en FR (par ex. `mmm` → « janv. »). **Choix retenu (fiche F19)** : le simulateur stocke un code littéral en anglais et le traduit quand l'élève change la langue des fonctions ; Excel, lui, garde le texte tel quel quand un classeur est ouvert dans une autre langue. La fiche le dit à l'élève. En français, `d`, `y` et le point dans un code tapé sont refusés avec un message (formule littérale) ou donnent `#VALEUR!` (code lu dans une cellule) : ce qu'Excel français affiche pour ces caractères n'est pas vérifié 🔎. Un code lu dans une cellule ou construit par une formule est lu avec les codes de la langue courante ✅. Le séparateur de milliers affiché en français dépend des réglages de Windows (espace insécable ou espace fine) : la fiche ne l'utilise pas.

### VALUE / CNUM
Conversion selon les règles de saisie de la locale (§7.3) ; texte non numérique → `#VALUE!` ✅.

### Dates : DATE, YEAR, MONTH, DAY, WEEKDAY, TODAY, NOW
- **Système 1900** : numéro de série 1 = 01/01/1900 ✅. Le numéro **60 = 29/02/1900**, date inexistante conservée pour compatibilité avec Lotus 1-2-3 ✅ ; 61 = 01/03/1900. Conséquence : les écarts calculés de part et d'autre de cette date sont faux d'un jour, comme dans Excel.
- Dernier jour : 2 958 465 = 31/12/9999 ✅. Numéro négatif → `#NUM!` dans les fonctions, `####` à l'affichage d'un format date ✅. Numéro 0 affiché `00/01/1900` 🔎.
- DATE : année 0 à 1899 → on ajoute 1900 (`DATE(26;1;1)` = 01/01/1926) ✅ ; année < 0 ou ≥ 10000 → `#NUM!` ✅ ; mois et jours débordants se reportent (`DATE(2026;14;1)` = 01/02/2027, `DATE(2026;3;0)` = 28/02/2026) ✅.
- YEAR/MONTH/DAY : appliquent le calendrier 1900 d'Excel (`DAY(60)` = 29) ✅.
- WEEKDAY : `type_retour` 1 (défaut, dimanche = 1), 2 (lundi = 1), 3 (lundi = 0), 11 à 17 ✅. Jours avant le 01/03/1900 : 🔎 (§8).
- TODAY/NOW : volatiles ; la date est injectée (figée dans les exercices).
- Heures : fraction de jour (0,5 = 12:00) ✅.

### DATEDIF
Unités `"Y"`, `"M"`, `"D"`, `"YM"`, `"YD"` implémentées ; `date_début` > `date_fin` → `#NUM!` ✅. **`"MD"` volontairement non pris en charge** : Microsoft indique que cette unité peut donner des résultats inexacts ; plutôt que d'en imiter les défauts non documentés, le simulateur affiche « L'unité "MD" n'est pas prise en charge ». Unité inconnue → `#NUM!` ✅. 🔎 calcul de `"M"` et `"YD"` en fin de mois (31/01 → 28/02).

### NETWORKDAYS, NETWORKDAYS.INTL, WORKDAY, EDATE, EOMONTH, DAYS
NETWORKDAYS compte les jours du lundi au vendredi **bornes incluses**, moins les jours fériés fournis ; résultat négatif si début > fin ✅. NETWORKDAYS.INTL : codes de week-end 1–7, 11–17 et chaîne `"0000011"` ✅. EDATE : fin de mois ramenée au dernier jour du mois (31/01 + 1 mois = 28/02 ou 29/02) ✅. EOMONTH ✅. Arguments non entiers tronqués ✅.

### SUMPRODUCT / SOMMEPROD
Tableaux de mêmes dimensions, sinon `#VALUE!` ✅. Entrées non numériques (texte, **booléens**) traitées comme 0 ✅ : `=SUMPRODUCT((A2:A9="Nord")*B2:B9)` fonctionne car la multiplication convertit les booléens, alors que `=SUMPRODUCT(A2:A9="Nord";B2:B9)` renvoie 0.

### FILTER, SORT, SORTBY, UNIQUE, SEQUENCE
- FILTER : `inclure` doit avoir la hauteur (ou largeur) du tableau, sinon `#VALUE!` ✅ ; aucun résultat et `si_vide` absent → `#CALC!` ✅ ; conditions multiples avec `*` (ET) et `+` (OU).
- SORT : `index_tri` 1 par défaut, `ordre_tri` 1 croissant / −1 décroissant, `par_col` FAUX ✅. Ordre des types : nombres, texte, booléens, erreurs, vides 🔎 ; stabilité du tri 🔎.
- SORTBY ✅. UNIQUE : comparaison insensible à la casse, la première occurrence est conservée 🔎 ; `exactement_une_fois` ✅.
- SEQUENCE ✅.
- **Débordement** : la plage cible doit être vide ; sinon `#SPILL!` à l'ancre ✅. Débordement au-delà du bord de la feuille → `#SPILL!` ✅. `A1#` sur une cellule qui ne déborde pas → `#REF!` 🔎.

### ISBLANK, ISNUMBER, ISTEXT, ISERROR, ISNA
ISBLANK est VRAI seulement pour une cellule réellement vide (FAUX pour `""`) ✅. ISERROR vrai pour toute erreur ✅.

## 7. Comportements du tableur hors fonctions

### 7.1 Nombres et affichage
- Précision IEEE 754 double ; **affichage limité à 15 chiffres significatifs** ✅. Une saisie de plus de 15 chiffres est stockée avec les chiffres au-delà du 15e remplacés par 0 ✅ (troncature ou arrondi ? 🔎).
- Format Standard : affiche autant de décimales que nécessaire jusqu'à 15 chiffres significatifs. Dans Excel, Standard dépend aussi de la **largeur de colonne** (arrondi d'affichage puis notation scientifique). **Choix** : le simulateur garde des colonnes assez larges pour éviter ces ajustements, ou applique la règle documentée de bascule en notation scientifique (🔎 seuils exacts) ; il n'invente pas d'arrondi.
- Formats prédéfinis : Nombre (2 décimales, séparateur de milliers optionnel), Monétaire (FR `1 234,56 €`, EN `$1,234.56`), Pourcentage (0 décimale par défaut via le bouton `%`), Date courte, Heure, Texte (`@`).
- Format Texte appliqué **avant** la saisie : la saisie est stockée en texte, même une formule (`=A1*2` reste affiché tel quel) ✅. Appliqué **après** : la valeur existante reste un nombre jusqu'à nouvelle saisie ✅ (alignement affiché 🔎).
- Alignement par défaut : texte à gauche, nombres et dates à droite, booléens et erreurs **centrés** ✅.

### 7.2 Références circulaires
Avec le calcul itératif désactivé (défaut), Excel affiche un avertissement et la cellule vaut `0` (ou sa dernière valeur calculée) 🔎. Choix : `0` + bandeau « Référence circulaire en B4 » + mise en évidence. Le calcul itératif est hors périmètre.

### 7.3 Interprétation de la saisie (`input.ts`)
| Saisie (FR) | Saisie (EN) | Résultat | Vérif. |
|---|---|---|---|
| `1,5` | `1.5` | nombre 1,5 | ✅ |
| `1 234` | `1,234` | nombre 1234 (format avec séparateur appliqué) | 🔎 |
| `15%` / `15 %` | `15%` | 0,15 au format Pourcentage | ✅ / 🔎 espace |
| `12/03/2026` | `3/12/2026` | date 12 mars 2026 au format date | ✅ |
| `12/03` | `3/12` | 12 mars **de l'année en cours** | ✅ |
| `12-mars-2026`, `12 mars 2026` | `12-Mar-2026` | date | 🔎 formats acceptés |
| `1.5` | `1,5` | en FR : **date** (1er mai) ou texte ? | 🔎 piège important |
| `14:30` | `2:30 PM` | heure 0,604166… | ✅ |
| `VRAI` | `TRUE` | booléen | ✅ |
| `'123` | `'123` | texte « 123 » (l'apostrophe n'est pas affichée) | ✅ |
| `=…` | `=…` | formule | ✅ |
| `+A1`, `-A1` | idem | formule `=+A1`, `=-A1` | 🔎 |
| `1E3` | `1E3` | nombre 1000 au format Scientifique | 🔎 |
| `3 €` | `$3` | 3 au format Monétaire | 🔎 → refusé comme nombre en v1 (stocké en texte serait faux) : **hors périmètre**, message |

### 7.4 Recopie (poignée) et séries
| Sélection de départ | Résultat de la recopie | Vérif. |
|---|---|---|
| Un nombre seul | copie du nombre (Ctrl inverse : série +1) | ✅ |
| Deux nombres ou plus à pas constant | série linéaire de même pas | ✅ |
| Nombres à pas irrégulier | Excel calcule une **tendance linéaire** (moindres carrés) | ✅ principe / 🔎 détails → **refusé en v1** avec message |
| Une date | +1 jour | ✅ |
| Deux dates | pas en jours ; pas d'un mois si mêmes jours de mois différents 🔎 | 🔎 |
| Texte terminé par un nombre (`Semaine 1`) | `Semaine 2`, `Semaine 3`… | ✅ |
| Jour (`lundi`, `lun.`) / mois (`janvier`, `janv.`) | série cyclique, casse conservée | ✅ / 🔎 abréviations FR exactes et casse |
| Texte simple | copie | ✅ |
| Formule | références relatives décalées ; sortie de feuille → `#REF!` | ✅ |

Listes FR prévues (🔎) : `lundi … dimanche`, `lun. mar. mer. jeu. ven. sam. dim.`, `janvier … décembre`, `janv. févr. mars avr. mai juin juil. août sept. oct. nov. déc.`. Listes EN : `Monday…`, `Mon…`, `January…`, `Jan…`.

### 7.5 Touche F4
Curseur sur une référence (ou juste après) pendant l'édition : cycle `A1 → $A$1 → A$1 → $A1 → A1` ✅. Sur une plage `A1:B2`, le cycle s'applique aux deux bornes ensemble 🔎. Avec plusieurs références sélectionnées dans la formule : 🔎.

### 7.6 Copier/coller et ajustement des références
Coller une formule décale les références relatives du vecteur de déplacement ✅ ; couper/coller **ne modifie pas** les références de la formule déplacée, et les formules qui pointaient vers les cellules coupées suivent le déplacement ✅. Insertion de lignes au milieu d'une plage référencée : la plage s'étend ✅ ; suppression d'une cellule référencée → `#REF!` ✅.

**Insertion et suppression de lignes et de colonnes** (`workbook/structure.ts`) :
- Les `$` ne jouent aucun rôle : toute référence vers une cellule qui bouge la suit ✅.
- Insertion avant la ligne *n* : une coordonnée ≥ *n* augmente du nombre de lignes insérées. Une plage qui commence au-dessus et finit à *n* ou plus s'étend ; insérée sur sa première ligne, la plage se décale ; insérée juste sous sa dernière ligne, elle ne change pas ✅.
- Suppression : référence à une cellule supprimée → `#REF!` (avec le `#` d'une référence de débordement) ; une plage rétrécit ; une plage dont toutes les lignes sont supprimées → `#REF!` ✅. Une référence d'une autre feuille garde le nom de la feuille : `=Feuil2!#REF!` ✅ (le texte se ressaisit tel quel).
- `A:C` ne bouge qu'avec les colonnes, `2:5` qu'avec les lignes ✅. Les références d'une autre feuille vers la feuille modifiée suivent ; une plage `Feuil2!A1:B2` ne bouge pas quand on modifie Feuil1 ✅.
- Les noms définis suivent ; supprimer toutes les cellules d'un nom est refusé (Excel le fait pointer sur `#REF!`, non simulé).
- Une ligne insérée prend les formats de nombre (et le gras) de la ligne du dessus, une colonne ceux de la colonne de gauche et sa largeur (option par défaut « Format identique à celui du dessus ») ✅ pour les formats ; 🔎 pour la largeur. Insérée au-dessus de la ligne 1 (à gauche de A), elle prend ceux de la ligne du dessous (colonne de droite) 🔎.
- Excel refuse de pousser des cellules non vides hors de la feuille ✅. Le simulateur refuse aussi de les pousser hors de la grille de l'exercice, et refuse une insertion qui pousserait une référence hors de la feuille (`B1:B1048576`), cas qu'Excel accepte (non simulé).
- **Non simulé** : Excel peut étendre une plage à un nombre saisi juste après sa fin (option « Étendre les formules et formats des plages de données » ; plage d'au moins 3 cellules selon des sources tierces 🔎). Les règles exactes ne sont pas documentées par Microsoft ; le simulateur ne l'imite pas et affiche une note quand un nombre est saisi dans une cellule vide juste après une plage d'au moins 3 cellules.
- Refusé dans le simulateur : insertion ou suppression avec un filtre actif, suppression de cellules protégées par l'exercice.

**Masquer** : une ligne ou une colonne masquée reste dans tous les calculs (SOMME la compte) ✅ ; les flèches la sautent ✅. Excel agit aussi sur les cellules masquées à la main (contrairement aux lignes masquées par un filtre) : copier, couper, coller, effacer, mettre en forme, recopier, trier et Ctrl+Entrée sur plusieurs cellules sont refusés dans le simulateur quand la sélection en contient. Excel n'a qu'un seul état « masqué » par ligne, partagé avec le filtre : le simulateur refuse de masquer ou d'afficher à la main des lignes d'un tableau filtré, et de filtrer un tableau qui contient des lignes masquées à la main. Une largeur de 0 masque la colonne ✅.

**Feuilles** : renommer met à jour toutes les formules et les noms ✅. Nom de feuille : 31 caractères au plus, sans `: \ / ? * [ ]`, ni apostrophe au début ou à la fin, unique sans tenir compte de la casse, « Historique » réservé ✅. Renommer ou déplacer une feuille : non annulable (supposé, voir n° 52). Le menu de l'onglet propose « Déplacer… » sans l'option de copie d'Excel (« Déplacer ou copier… »).

### 7.7 Tri
Ordre croissant documenté : nombres, texte (insensible à la casse), FAUX puis VRAI, erreurs, **vides toujours en dernier** (y compris en décroissant) ✅. Ordre exact des caractères spéciaux, accents et apostrophes : 🔎 → les jeux de données des exercices évitent ces cas.

### 7.8 Somme automatique
Excel propose la plage contiguë de nombres au-dessus (sinon à gauche) de la cellule active ✅ ; règles fines (arrêt sur une cellule contenant déjà une SOMME, en-têtes numériques comme des années) 🔎.

### 7.9 Noms définis
Un nom désigne une plage absolue d'une feuille, avec la portée Classeur ✅. Il est utilisable dans toute formule, en toute casse ; la formule affiche le nom avec la casse de sa définition ✅. Un nom inconnu donne `#NOM?` / `#NAME?` ✅. Règles de nom, sous-ensemble de celles d'Excel : premier caractère lettre, `_` ou `\` ; ensuite lettres, chiffres, `.` et `_` (Excel accepte aussi `\`, `?` et d'autres caractères Unicode : refusés ici) ; pas d'espace ; 255 caractères au plus ; refusés : ce qui ressemble à une référence (`B1`, `TVA2026`, `R1C1`, `R`, `C`), VRAI, FAUX, TRUE, FALSE ✅ (règles Microsoft ; le refus de VRAI et FAUX dans un Excel anglais est supposé 🔎, test `@unverified`). `×` et `÷` ne sont pas des lettres. `L`, `L1`, `L1C1` (forme L1C1 d'un Excel français) sont aussi refusés dans les deux langues, par prudence 🔎. « Fait référence à » doit être une référence absolue (`=Feuil1!$B$1`, `=$B$2:$B$9`) : Excel accepte aussi une référence relative, qui crée un nom relatif à la cellule active ; ce cas est refusé avec un message. Un nom qui sortirait de la grille de l'exercice est refusé. La zone Nom accepte aussi une référence sur une autre feuille (`Janvier!B5`) ✅. Insérer ou supprimer des lignes et colonnes ajuste les noms ; supprimer toute la plage d'un nom est refusé (Excel le transformerait en `#REF!`). Renommer une feuille met à jour les noms ✅. Créer ou supprimer un nom : non annulable (supposé, voir n° 57).

**Apostrophes** : un nom de feuille est mis entre apostrophes s'il contient autre chose que des lettres (accentuées comprises), chiffres, `_` et `.`, s'il commence par un chiffre ou s'il ressemble à une référence (`A1`, `R1C1`) ✅. `=Février!B5` s'écrit donc sans apostrophes ; une apostrophe tapée en trop (`='Février'!B5`) est acceptée et retirée à l'affichage 🔎.

### 7.10 Mise en forme conditionnelle
Chaque règle est une formule de condition écrite pour la cellule active de la sélection, comme dans les boîtes de dialogue d'Excel, puis décalée sur chaque cellule de la plage (références relatives et `$` comme une recopie) ✅. Règles proposées : Supérieur à (`=A1>(v)`), Inférieur à, Égal à, Entre (`=AND(A1>=(v1),A1<=(v2))`, bornes comprises), Texte qui contient (`=NOT(ISERROR(SEARCH("x",A1)))`, la formule qu'Excel enregistre : majuscules ignorées, jokers `*` `?` actifs, un nombre est lu comme texte), formule libre ✅. Une valeur tapée dans la boîte est un nombre (dans les conventions de l'élève), VRAI ou FAUX, un texte, ou une formule commençant par `=` ✅. Le gestionnaire affiche les formules telles qu'écrites pour la cellule active au moment de la création ; Excel les réécrit pour la cellule active du moment.
- Les comparaisons sont celles des formules (§5.1) : une cellule vide vaut 0, donc elle est « inférieure à 10 » et « égale à 0 » ✅ ; un texte est « supérieur » à tout nombre (n° 58) ; une erreur ne déclenche aucune règle ✅.
- Une formule de règle s'applique quand elle renvoie VRAI ou un nombre différent de 0 ; un texte ou une erreur : non ✅. Un résultat matriciel donne sa valeur en haut à gauche 🔎.
- Priorité : la nouvelle règle passe en tête ✅ ; pour chaque cellule, le remplissage vient de la première règle vraie qui en a un, la couleur du texte de la première règle vraie qui en a une ✅. « Interrompre si vrai » n'est pas proposé.
- Mises en forme : les préréglages des règles de surbrillance d'Excel (remplissage et couleur de police) ; la bordure rouge et le format personnalisé ne sont pas proposés. Barres de données, nuances de couleurs, jeux d'icônes, doublons, 10 premiers… : non proposés.
- Créer, supprimer, réordonner ou effacer des règles s'annule ✅. Une règle ne peut pas contenir de nom de feuille, même celui de sa propre feuille (refusé avec un message).
- Excel déplace ou copie les règles avec les cellules ; le simulateur ne le fait pas encore. Copier depuis, coller dans, recopier ou trier une plage qui a des règles est donc refusé, comme insérer ou supprimer des lignes et colonnes ou couper-coller sur une feuille qui en a (Excel mettrait à jour les références des règles ; message explicite). Saisir et effacer des valeurs garde les règles, comme Excel ✅.
- « Entre » avec une première valeur plus grande que la seconde est refusé quand ce sont deux nombres (n° 60).

### 7.11 Validation des données
Autoriser : Nombre entier, Décimal, Date et Liste ; Tout retire la règle ✅. Comme dans la boîte de dialogue d'Excel, les bornes sont écrites pour la cellule active de la sélection : un nombre ou une date tapés dans les conventions de l'élève, ou une formule commençant par `=` (références relatives décalées sur chaque cellule) ✅. Conditions : comprise entre et non comprise entre (bornes comprises), égale à, différente de, supérieure à, inférieure à, supérieure ou égale à, inférieure ou égale à ✅.
- Seule une nouvelle saisie est contrôlée : les valeurs déjà présentes ne le sont pas quand on ajoute la règle ✅. Une cellule vidée est toujours acceptée (« Ignorer si vide » toujours coché ; décocher n'est pas proposé).
- Avec « Ignorer si vide », une cellule vide à laquelle la règle fait référence (borne `=$F$1` vide) laisse passer toute saisie ✅ (documentation Microsoft : « si une cellule référencée est vide »). Pour une liste lue dans une plage, une seule cellule vide de la plage suffit (n° 64).
- Une saisie refusée n'est pas enregistrée et ne laisse rien dans l'historique d'annulation ; le message est celui de l'onglet « Alerte d'erreur » ou, à défaut, le message par défaut d'Excel ✅. Seul le style Arrêt est proposé (Avertissement et Informations : non proposés).
- Nombre entier refuse les décimaux ; Décimal et Date acceptent tout nombre dans les bornes ; le texte et VRAI/FAUX sont refusés ✅. Une formule saisie est contrôlée par son résultat ✅.
- Liste : source tapée (valeurs séparées par `;` en français, `,` en anglais, espaces autour retirés) ou plage d'une seule ligne ou d'une seule colonne commençant par `=` ✅ (une plage de plusieurs lignes et colonnes est refusée, comme Excel ; un nom défini ou une formule comme `=DECALER(…)` ne sont pas proposés). Les nombres d'une source tapée sont lus dans les conventions où ils ont été tapés. Une saisie est acceptée si elle est égale à un élément sans tenir compte des majuscules (n° 61) ; un nombre tapé est accepté s'il est égal à un élément numérique (n° 62). La liste déroulante (flèche à droite de la cellule, Alt+Bas) propose les cellules de la plage telles qu'affichées, vides comprises, et choisir un élément le saisit comme s'il était tapé ✅ ; elle s'ouvre sur la valeur de la cellule si elle y figure.
- Boîte de dialogue : « Effacer tout » remet les champs à « Tout » sans rien changer avant OK ✅. Quand la sélection mêle des cellules avec et sans validation, ou plusieurs règles, Excel pose d'abord une question (étendre, ou effacer les paramètres) ; le simulateur affiche la règle à étendre, ou des champs vides, avec une note qui le dit.
- Message de saisie : titre et texte affichés quand la cellule est sélectionnée ✅.
- Ctrl+Entrée sur une sélection contrôle chaque cellule ; une seule cellule refusée annule toute la saisie (n° 63). Une saisie refusée ne vide pas l'historique de rétablissement.
- Le collage ordinaire d'Excel colle aussi la validation de la source ✅ (dit dans le module). Le simulateur ne déplace pas encore les règles : copier depuis, coller dans, recopier ou trier une plage qui a une validation est refusé, comme couper-coller, insérer ou supprimer des lignes et colonnes sur une feuille qui en a (message explicite).
- Non proposés : Longueur du texte, Heure, Personnalisé, « Appliquer ces modifications aux cellules de paramètres identiques », « Entourer les données non valides », nom de feuille dans une règle (refusé avec un message). Un minimum supérieur au maximum est refusé.

### 7.12 Tableaux structurés
« Mettre sous forme de tableau… » propose la zone remplie autour de la cellule active ; la première ligne porte les en-têtes ✅. Le nom par défaut est Tableau1, Tableau2… (Table1 en anglais) ✅ ; « Nom du tableau : » le change quand la cellule active est dans le tableau, avec les règles des noms définis ✅, et les formules qui l'utilisent suivent ✅.
- Sous-ensemble pris en charge : en-têtes obligatoires, différents (sans tenir compte des majuscules), faits de lettres, chiffres, espaces et `_` ; données sans formule ni débordement ; pas sur une feuille qui a une mise en forme conditionnelle, une validation ou un filtre. Le reste est refusé avec un message.
- Références : `Ventes[Montant]` (données de la colonne, sans l'en-tête), `[Montant]` et `[@Montant]` dans le tableau, `Ventes[@Montant]`, `[@[Prix HT]]` pour un en-tête avec espace, et le nom seul `Ventes` (toutes les données) ✅. Un tableau ou une colonne inconnus sont refusés à la saisie. `[#Totaux]`, `[#Tout]`, `[#En-têtes]`, les plages de colonnes `[[A]:[B]]` et `@` depuis une autre feuille ne sont pas proposés (refusés avec un message).
- Pendant la saisie d'une formule, cliquer une cellule du tableau écrit `[@Col]` sur la même ligne, et sélectionner toute une colonne de données écrit `Ventes[Col]` ✅.
- Colonne calculée : une formule tapée dans une colonne vide se recopie dans toute la colonne ; la modifier dans une cellule modifie toute la colonne ✅. Une valeur tapée dans une colonne calculée (exception d'Excel) est refusée.
- Extension automatique : une saisie juste sous le tableau ajoute une ligne (la colonne calculée la remplit, les formats sont recopiés) ✅ ; juste à droite, une colonne (n° 65), qui devient une colonne calculée si l'on y tape une formule ✅. L'extension est une étape d'annulation séparée (n° 66). Taper une valeur sous une colonne calculée est refusé, comme coller, recopier ou Ctrl+Entrée sur le tableau ou juste en dessous ou à sa droite (Excel agrandirait aussi le tableau).
- Renommer un tableau met à jour ses références structurées et son nom seul (`=LIGNES(Ventes)`) ✅. Une formule matricielle dynamique ne peut pas déborder dans un tableau : `#PROPAGATION!` ✅. Un nom de tableau dans une règle de mise en forme conditionnelle ou de validation est refusé.
- Renommer un en-tête renomme la colonne dans toutes les formules ✅.
- Copier une formule avec une référence structurée la garde telle quelle ✅ (Microsoft). La recopie vers la droite décalerait les colonnes : elle est refusée, comme copier, coller, couper, trier, filtrer, insérer ou supprimer autour d'un tableau.
- Non proposés : ligne de total (SOUS.TOTAL n'existe pas dans le simulateur), boutons de filtre, styles de tableau, « Convertir en plage », redimensionnement à la main.

### 7.13 Tableaux croisés dynamiques
Sous-ensemble : une source (plage de la feuille active, en-têtes compris, ou tableau de cette feuille désigné par son nom), un ou deux champs en lignes, un champ en colonnes facultatif, un à trois champs en valeurs (un seul avec un champ en colonnes) résumés par Somme, Nombre, Moyenne, Max ou Min, éventuellement affichés en % du total général, un filtre du rapport, des éléments décochés et un tri par champ, sur la feuille active à partir d'une cellule choisie.
- Disposition compactée par défaut : « Étiquettes de lignes » / « Somme de Montant » (« Row Labels » / « Sum of Montant » en anglais), avec un champ en colonnes « Étiquettes de colonnes » au-dessus des éléments, puis ligne et colonne « Total général » (libellés ✅, position exacte supposée : n° 68).
- Éléments triés par ordre croissant (nombres puis textes, sans tenir compte des majuscules) ✅ ; une case sans vente reste vide ✅ ; Nombre compte les cellules non vides du champ ✅ (les cellules vides étant refusées, une par ligne de la source).
- Deux champs en lignes : disposition compactée, chaque élément du premier champ sur sa ligne avec son sous-total (sous-totaux en haut du groupe, par défaut ✅), les éléments du second en retrait dessous ✅ ; libellés en gras et retrait imités par la mise en forme du simulateur.
- Plusieurs valeurs sans champ en colonnes : une colonne par valeur, sous une seule ligne d'en-tête « Étiquettes de lignes », « Somme de Montant », « Moyenne de Montant »… (n° 70). Un même nom de valeur reçoit un numéro : « Somme de Montant2 » (n° 71). Plusieurs valeurs avec un champ en colonnes (Excel ajoute le champ Σ Valeurs) sont refusées.
- Moyenne, Max et Min (libellés « Moyenne de », « Max de », « Min de » ; « Average of », « Max of », « Min of ») ; Somme, Moyenne, Max et Min demandent des nombres. Les totaux recalculent à partir des lignes de la source ✅ (la moyenne du total général n'est pas la moyenne des moyennes).
- « % du total général » : chaque valeur divisée par le total général de ce champ de valeurs ✅, affichée au format pourcentage à deux décimales (n° 72) ; un total nul donne `#DIV/0!`.
- Filtre du rapport : le champ et son choix au-dessus du tableau, puis une ligne vide ✅ ; « (Tous) », l'élément gardé, ou « (Plusieurs éléments) » ✅ (« (All) », « (Multiple Items) »). Le tableau commence à la cellule choisie ; ajouter un filtre le fait descendre de deux lignes, le retirer le fait remonter (n° 73). Les éléments filtrés ou décochés sortent de tous les totaux ✅ ; un élément sans ligne gardée disparaît ✅. Aucune ligne gardée est refusé. À l'actualisation, un élément décoché ou gardé par le filtre qui n'est plus dans la source est oublié ; un filtre qui n'a plus d'élément revient à (Tous) (n° 75).
- Tri d'un champ en lignes ou en colonnes : croissant ou décroissant par étiquettes, ou par un champ de valeurs (le second champ en lignes est trié à l'intérieur de chaque groupe, les colonnes par leur total général) ✅ ; à valeurs égales, l'ordre des étiquettes est gardé (n° 74) ; avec « % du total général », le tri suit les valeurs affichées.
- Source dans un tableau : désignée par son nom (proposé quand la cellule active est dans le tableau ✅) ; Actualiser relit le tableau avec ses lignes ajoutées ✅ ; renommer le tableau met à jour la source ✅. Une saisie qui agrandirait le tableau sur un tableau croisé dynamique est refusée (Excel ne laisse jamais un tableau chevaucher un tableau croisé dynamique).
- Le tableau ne suit pas sa source : comme Excel, il garde une copie des données (le cache) ; changer les champs reconstruit le tableau à partir de cette copie, et seul Actualiser relit la plage source, qui est fixe ; une ligne ajoutée dessous n'est pas lue ✅. Une plage qui touche un tableau (Excel la lierait au tableau) est refusée : le tableau se désigne par son nom.
- Taper, effacer ou coller dans ses cellules est refusé : Excel refuse les valeurs mais permet de renommer un élément ou un libellé en tapant dessus, ce que le simulateur ne propose pas. Désigner une seule cellule de la zone des valeurs (totaux compris) en tapant une formule écrirait LIREDONNEESTABCROISDYNAMIQUE ✅ : non simulé, ce clic est refusé avec un message ; désigner un libellé ou une plage, ou taper l'adresse (`=H5`), fonctionne. Une formule matricielle ne peut pas déborder sur ses cellules (`#PROPAGATION!`).
- Refusés avec un message : cellules vides, VRAI/FAUX ou erreurs dans les champs utilisés ; texte dans un champ additionné ; deux éléments qui ne diffèrent que par les majuscules (n° 69) ; dates en lignes, en colonnes ou en filtre (Excel les regroupe) ; manque de place (Excel demande s'il faut remplacer les cellules). Copier, trier, filtrer, recopier, insérer ou supprimer autour d'un tableau croisé dynamique, et la mise en forme conditionnelle ou la validation sur sa feuille, sont refusés.
- Non proposés : nouvelle feuille de calcul comme emplacement (défaut d'Excel), segments, chronologies, filtres par étiquette ou par valeur (« commence par », « 10 premiers »…), plus de deux champs en lignes ou d'un champ en colonnes, plusieurs filtres du rapport, Produit, Chiffres, écarts types et variances, les autres calculs de « Afficher les valeurs », regroupements, mises en forme en mode Plan ou Tabulaire, sous-totaux en bas ou masqués, développer et réduire.
- Les libellés sont écrits dans la langue des fonctions au moment de la création ou de l'actualisation.
- Mise en forme : un format de nombre choisi sur une cellule du tableau croisé est gardé quand on actualise ou change les champs (option « Conserver la mise en forme des cellules lors de la mise à jour », cochée par défaut ✅), sauf si le tableau y écrit lui-même un autre format (« % du total général » ou son retrait).

## 8. Cas incertains à vérifier manuellement

Je n'ai pas pu confirmer ces comportements dans une source Microsoft. Le moteur implémentera le comportement indiqué « supposé », avec un test marqué `@unverified`, jusqu'à confirmation. Chaque cas indique sa formule de test, prête à être tapée dans Excel.

### 8.1 Noms et conventions FR
1. Tous les noms marqués 🔎 au §4 (en particulier EQUIVX, TRIERPAR, JOINDRE.TEXTE, SI.MULTIPLE, SI.NON.DISP, MAX.SI.ENS, MIN.SI.ENS, OUX, CNUM, MOIS.DECALER, SERIE.JOUR.OUVRE, ARRONDI.AU.MULTIPLE, ENT, CHERCHE, REMPLACER, SEQUENCE, TRIER, UNIQUE, CONCAT, NB.VIDE, GRANDE.VALEUR, PETITE.VALEUR, TEMPS, JOURS, PRODUIT, CHOISIR, LIGNES, COLONNES).
2. Noms français des arguments dans les info-bulles.
3. `#CALC!` en français, `#NUL!`.
4. Caractère exact du séparateur de milliers en FR (U+00A0 ou U+202F).
5. `=A1&""` avec A1 = VRAI en Excel FR : `"VRAI"` ?
6. Saisie de `1.5` dans Excel FR : date, texte ou nombre ?
7. `=NB.SI(A1:A5;">2.5")` en Excel FR : point accepté ou critère traité comme texte ?
8. Codes de format de TEXTE en FR (`jjjj`, `mmm` → « janv. », `aaaa`).

### 8.2 Calcul
9. `=2^3^2` → 64 (associativité à gauche).
10. `=2^50%` → 1,4142…
11. `="50%"*2` → 1 ; `=" 2 "+1` → 3 ou `#VALEUR!` ; `="1/1/2026"+0` → date selon la locale.
12. `=SI("VRAI";1;2)` et `=ET("VRAI")`.
13. `=SOMME({"1";2})` → 2 (texte ignoré dans un tableau littéral) ; `=SOMME(--A1:A3)` avec du texte numérique.
14. `=SIERREUR(A1;"x")` avec A1 vide → 0.
15. `=SOMME()` sans argument : refusé ?
16. `=NB.SI(A1:A5;"=")` avec une cellule contenant `=""` : comptée ou non ?
17. `=NB.SI(A1:A5;"<>")` avec une cellule contenant `=""`.
18. `=NB.SI(A1:A5;5)` avec A1 contenant le **texte** `"5"`.
19. `=ARRONDI(1,005;2)` → 1,01 ? ; `=ARRONDI(2,675;2)` → 2,68 ? (corrections décimales d'Excel non documentées).
20. `=0,1+0,2=0,3` → VRAI ? ; `=1*(0,5-0,4-0,1)` → valeur non nulle minuscule ? (Excel corrige certains résultats proches de zéro sans documentation précise). *Implémenté :* les comparaisons se font sur 15 chiffres significatifs, et un résultat final de `+`/`-` inférieur à 1e-15 fois ses opérandes est ramené à 0.
21. Saisie de `123456789012345678` : stockée 123456789012345000 (troncature) ou 123456789012346000 (arrondi) ?
22. Ordre de propagation : `=SOMME(A1:B2)` avec `#N/A` en B1 et `#DIV/0!` en A2.
23. `=SI.MULTIPLE("a";"A";1;2)` → 1 ?
24. RECHERCHEV approximative sur données **non triées** : reproduire la dichotomie exacte d'Excel (cas d'école à collecter).
25. `=TRIER(...)` : ordre relatif des nombres, textes, booléens, erreurs et vides, et stabilité.
26. `=UNIQUE({"a";"A"})` → `"a"` seulement ?
27. `=A1#` quand A1 ne déborde pas → `#REF!` ?
28. `=JOURSEM(1)` → 1 (Excel considère le 01/01/1900 comme un dimanche) ; comportement pour les numéros < 61.
29. `=DATEDIF("31/01/2026";"28/02/2026";"M")` → 0 ? ; `"YD"` autour du 29/02.
30. Affichage du numéro 0 en format date (`00/01/1900`).
31. Référence circulaire : valeur affichée (0 ou dernière valeur) au premier calcul et après modification.

### 8.3 Interface du tableur
32. Recopie de deux dates à un mois d'écart (série mensuelle ou en jours ?).
33. Casse conservée dans les séries de jours et de mois (`Lundi` → `Mardi`, `LUNDI` → `MARDI`).
34. F4 sur une plage `A1:B2` et sur plusieurs références sélectionnées.
35. Détection de plage de la Somme automatique (cellule de titre numérique, SOMME existante).
36. Seuils de bascule du format Standard en notation scientifique selon la largeur.
37. Alignement d'un nombre auquel on applique le format Texte après saisie.
38. Saisies `+A1`, `1E3`, `15 %` (avec espace), `12 mars 2026`, `1 234`.
39. Un collage remplace-t-il la validation des données de la cellule cible ?

### 8.4 Ajouts après la revue de code de la phase 1
40. `=RECHERCHEV(A1;...)` avec A1 vide : valeur cherchée traitée comme 0 (supposé, idem EQUIV, EQUIVX, RECHERCHEX).
41. `=SEQUENCE(2000000)` : `#NOMBRE!` (supposé) quand le résultat dépasse la taille de la feuille.
42. Saisies `25:00` (durée 1,0417 ?) et `Mar-26` en EN (1er mars 2026 ?).

### 8.5 Ajouts de la phase 2 (simulateur)
43. Recopie d'une heure seule (`9:00` → `10:00` ?) : refusée en attendant.
44. Recopie d'un texte dont les chiffres ne sont pas à la fin (`1er trimestre`, `A1B`) : refusée en attendant.
45. Recopie vers le haut d'un texte numéroté sous zéro (`Semaine 0` → ?) : refusée en attendant.
46. Couper/coller d'un coin d'une plage référencée (`=SOMME(A1:A3)`, déplacer A3) : refusé en attendant.
47. Saisie de `#SPILL!` / `#PROPAGATION!` ou `#CALC!` au clavier : stockée en texte (supposé).
48. Détection de l'en-tête dans la boîte de dialogue Trier (règle simple : première ligne en texte au-dessus de données non textuelles).
49. Ctrl+Entrée sur une plage filtrée : refusé en attendant.
50. Séries de trimestres (`Q1`…`Q4`, `T1`, `Trim 1`, `Trimestre 1`) : Excel revient à 1 après 4 ; libellés FR à vérifier. Refusées en attendant.
51. Ctrl+A depuis une cellule vide voisine de données : feuille entière (supposé) ou zone de données ?
52. Insertion, renommage et déplacement d'une feuille : non annulables et vident l'historique d'annulation (supposé).
53. Somme automatique avec une plage de nombres sélectionnée (Excel écrit le total à côté) : refusée en attendant.
57. Création et suppression d'un nom défini (zone Nom, gestionnaire) : non annulables et vident l'historique d'annulation (supposé).
58. Mise en forme conditionnelle « Supérieur à 10 » sur une cellule qui contient du texte : colorée (comparaison des formules, texte > nombre). Test : `abc` en A1, règle « Supérieur à 10 » sur A1.
59. Règle dont une référence relative sort de la feuille quand elle est décalée (règle `=$C2="x"` écrite pour A4 sur A2:C4) : Excel revient par l'autre bout de la feuille (C1048575…) ; le simulateur donne `#REF!` et la règle ne s'applique pas. Résultat identique sauf si la condition est vraie pour une cellule vide.
60. « Entre 12 et 10 » : refusé par le simulateur ; Excel l'accepte peut-être en prenant le min et le max.
61. Validation par liste : `oui` accepté quand la liste contient `Oui` (comparaison sans tenir compte des majuscules, supposée d'après les observations courantes). Test : liste `Oui;Non` sur A1, taper `oui`.
62. Validation par liste avec des éléments numériques : la source `1;2;3` accepte le nombre 2 tapé ; un élément `2` en texte dans une plage source accepte aussi le nombre 2 (supposé). Test : liste `1;2;3` puis `=$E$1:$E$3` avec `'2` en E2.
63. Ctrl+Entrée sur une plage validée avec une valeur refusée : Excel affiche l'alerte et ne saisit rien (supposé). Test : validation 0–20 sur A1:A3, sélectionner A1:A3, taper 25, Ctrl+Entrée.
64. Liste lue dans une plage qui contient une cellule vide (`=$E$1:$E$3`, E3 vide) : toute saisie acceptée, d'après la documentation Microsoft d'« Ignorer si vide » (« si une cellule référencée est vide ») ; la documentation cite l'exemple d'une plage nommée, le cas d'une plage écrite directement est supposé identique. Test : `A;B` en E1:E2, E3 vide, taper `Z`.
65. Saisie juste à droite d'un tableau : la nouvelle colonne s'appelle `Colonne1` dans Excel en français (`Column1` en anglais), supposé. Test : tableau A1:B3, taper `x` en C2, lire C1.
66. L'extension automatique et le remplissage d'une colonne calculée sont des étapes d'annulation séparées : un premier Ctrl+Z annule l'extension (ou la recopie) et garde la saisie, supposé d'après le bouton Options de correction automatique. Test : tableau A1:B3, taper en A4 puis Ctrl+Z.
67. `Ventes[@Prix]` tapé dans le tableau Ventes : Excel le réécrit peut-être en `[@Prix]` ; le simulateur garde la forme tapée. Test : taper `=Ventes[@Prix]` dans une colonne du tableau.
68. Tableau croisé dynamique avec un champ en colonnes, placé sur une feuille existante : la cellule choisie reçoit « Somme de Montant », la suivante « Étiquettes de colonnes », la ligne dessous « Étiquettes de lignes » puis les éléments (disposition compactée, supposée d'après les captures de la documentation). Test : créer le tableau en G1 avec Région en lignes et Produit en colonnes.
69. Éléments qui ne diffèrent que par les majuscules (`Nord` et `nord`) : Excel les regroupe sans doute en un seul élément ; refusé par le simulateur. Test : deux lignes `Nord` et `nord`, Région en lignes.
70. Tableau croisé dynamique avec plusieurs valeurs et aucun champ en colonnes : une seule ligne d'en-tête (« Étiquettes de lignes », « Somme de Montant », « Nombre de Montant »), sans ligne « Valeurs » ni « Étiquettes de colonnes » (supposé). Test : Région en lignes, Montant deux fois en valeurs (Somme, Nombre).
71. Même champ et même calcul deux fois en valeurs : le second s'appelle « Somme de Montant2 » (supposé, d'après l'usage). Test : Montant deux fois en valeurs par Somme.
72. « % du total général » applique le format pourcentage à deux décimales (`0.00%`) aux cellules de valeurs (supposé). Test : Afficher les valeurs, % du total général, lire le format des cellules.
73. Filtre du rapport ajouté à un tableau croisé placé en F1 : le filtre occupe F1, F2 reste vide et le tableau commence en F3 ; retiré, le tableau remonte en F1 (supposé ; si le tableau était déjà plus bas, Excel place peut-être le filtre dans les lignes libres au-dessus). Test : TCD en F1, puis Produit dans Filtres ; TCD en F5, puis Produit dans Filtres.
74. Tri par valeurs avec des égalités : les éléments à valeur égale gardent l'ordre de leurs étiquettes (supposé). Test : Nombre par Produit avec deux produits à égalité, tri décroissant par la valeur.
75. Actualisation après la disparition d'un élément décoché ou gardé par le filtre du rapport : l'élément est oublié ; si le filtre n'a plus aucun élément, il revient à (Tous) (supposé). Test : filtre Région sur Nord seul, remplacer tous les Nord par Est, Actualiser.

### 8.6 Ajouts de la phase 3 (coquille)

54. Le gras et les notes posés par un exercice restent attachés à leur position. Pour ne jamais les laisser au mauvais endroit, copier, couper, coller, recopier ou trier des cellules qui en portent est refusé (message explicite). Excel déplacerait la mise en forme avec la cellule : à simuler plus tard.
55. Tri d'une plage dont l'en-tête est protégé ou en gras : autorisé, l'en-tête ne bouge pas.

### 8.7 Ajouts du troisième lot de modules

56. Saisie automatique des pourcentages : dans une cellule déjà au format Pourcentage, un nombre d'au moins 1 est divisé par 100 (`20` → 20 %), un nombre plus petit que 1 est gardé (`0,5` → 50 %) (documentation Microsoft, option « Activer la saisie automatique de pourcentage »). Nombre négatif (`-20` → -20 % supposé) : à vérifier.

## 9. Stratégie de tests de référence

- Un fichier de tests par famille (`engine/__tests__/math.test.ts`…), format tabulaire :

```ts
excelCases('ROUND', [
  // [formule canonique, résultat attendu, source]
  ['=ROUND(2.5,0)', 3, 'MS ROUND: arrondit au plus loin de zéro'],
  ['=ROUND(-2.5,0)', -3, 'idem'],
  ['=ROUND(1234,-2)', 1200, 'MS ROUND: no_chiffres négatif'],
  ['=ROUND(1.005,2)', 1.01, 'UNVERIFIED #19'],
]);
```

- Chaque cas est exécuté **dans les deux langues** : la formule canonique est imprimée en FR, reparsée, évaluée, et doit donner le même résultat (test d'aller-retour de la table de correspondance).
- Les cas marqués `UNVERIFIED #n` renvoient au numéro de la liste §8 ; un rapport liste les cas encore non vérifiés.
- Tests de propriétés : aller-retour `parse(print(ast, locale), locale) == ast` sur des formules générées.
