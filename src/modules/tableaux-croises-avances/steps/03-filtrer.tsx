import { Callout, P, Step } from '@sdk/content';

export default function Filtrer() {
  return (
    <Step title="Filtrer un tableau croisé dynamique">
      <P>
        Un champ placé dans la zone Filtres s’affiche au-dessus du tableau, suivi d’une ligne vide : (Tous),
        un seul élément, ou (Plusieurs éléments). Le filtre prend la place du haut et le tableau descend de
        deux lignes.
      </P>
      <P>
        Les éléments d’un champ en lignes ou en colonnes se décochent aussi. Dans les deux cas, les totaux ne
        comptent plus que les lignes gardées.
      </P>
      <Callout type="attention">
        Le simulateur réunit les boutons de filtre dans « Filtres et tri du tableau croisé… ». Les segments,
        les chronologies et le regroupement des dates ne sont pas disponibles.
      </Callout>
    </Step>
  );
}
