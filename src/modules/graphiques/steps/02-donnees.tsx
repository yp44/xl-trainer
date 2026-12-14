import { Callout, P, Step } from '@sdk/content';

export default function Donnees() {
  return (
    <Step title="Sélectionner les bonnes données">
      <P>
        Un graphique représente la plage sélectionnée. Sélectionne un bloc avec ses en-têtes : la première
        colonne donne les étiquettes (les mois), chaque autre colonne devient une série, nommée par son
        en-tête.
      </P>
      <P>
        Laisse de côté ce qui n’est pas une donnée à comparer : le titre, une ligne de total, une colonne de
        commentaires. Si tu cliques sur une seule cellule, Excel prend toute la zone remplie autour, total
        compris.
      </P>
      <Callout type="attention">
        Le simulateur ne crée pas de graphique : les exercices vérifient la sélection, la vraie difficulté.
      </Callout>
      <Callout type="excel">
        Après la sélection : Insertion, Graphiques recommandés, ou Alt+F1 pour un histogramme immédiat.
      </Callout>
    </Step>
  );
}
