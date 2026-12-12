import { Callout, Fn, P, Step } from '@sdk/content';

export default function Filtrer() {
  return (
    <Step title="Filtrer un tableau">
      <P>
        Clique dans le tableau, puis sur le bouton Filtrer : une flèche apparaît dans chaque en-tête. Ouvre la
        flèche d’une colonne et coche seulement les valeurs à garder.
      </P>
      <P>
        Les autres lignes sont <strong>masquées</strong>, pas supprimées : leurs numéros de ligne sautent.
        Pour tout réafficher, coche de nouveau toutes les valeurs ou retire le filtre.
      </P>
      <Callout type="attention">
        Une formule comme <Fn name="SUM" /> sur la colonne compte aussi les lignes masquées par le filtre.
      </Callout>
    </Step>
  );
}
