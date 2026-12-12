import { Callout, Formula, P, Step } from '@sdk/content';

export default function Nommer() {
  return (
    <Step title="Nommer une cellule">
      <P>
        Sélectionne la cellule, clique dans la zone Nom (à gauche de la barre de formule), tape le nom, puis
        appuie sur Entrée. Une formule peut alors utiliser ce nom : <Formula f="=B4*(1+TauxTVA)" /> se lit
        mieux que <Formula f="=B4*(1+$B$1)" />.
      </P>
      <P>
        Un nom commence par une lettre, sans espace : TauxTVA ou Taux_TVA, pas « Taux TVA ». Il ne doit pas
        ressembler à une référence comme B1.
      </P>
      <Callout type="astuce">
        Un nom désigne toujours la même cellule, comme une référence absolue : recopier la formule ne le
        décale pas.
      </Callout>
    </Step>
  );
}
