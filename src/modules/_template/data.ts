// Données partagées par les explications et les exercices du module.
// Une fonction qui renvoie une nouvelle feuille à chaque appel évite de partager un objet modifiable.
// Format des feuilles (SheetSpec) : docs/MODULE_SDK.md §4.
import type { SheetSpec } from '@sdk/sheet';

/** Une liste de courses : article, quantité, prix unitaire (A1:C6), montants à calculer en D. */
export function listeDeCourses(): SheetSpec {
  const articles: [string, number, number][] = [
    ['Pain', 2, 1.2],
    ['Lait', 3, 0.95],
    ['Pommes', 1, 2.5],
    ['Fromage', 1, 4.8],
    ['Café', 2, 3.6],
  ];
  return {
    rows: 10,
    cols: 5,
    cells: {
      // { v, bold } : une valeur mise en forme ; un nombre ou un texte seul suffit sinon.
      A1: { v: 'Article', bold: true },
      B1: { v: 'Quantité', bold: true },
      C1: { v: 'Prix unitaire', bold: true },
      D1: { v: 'Montant', bold: true },
      ...Object.fromEntries(
        articles.flatMap(([nom, quantite, prix], i) => [
          [`A${i + 2}`, nom],
          [`B${i + 2}`, quantite],
          [`C${i + 2}`, { v: prix, format: 'currency' as const }],
        ]),
      ),
    },
    // Les cellules vides que l'élève remplit peuvent recevoir un format à l'avance.
    formats: { 'D2:D7': 'currency' },
    // Plages que l'élève ne peut pas modifier : les données de départ.
    locked: ['A1:D1', 'A2:C6'],
  };
}
