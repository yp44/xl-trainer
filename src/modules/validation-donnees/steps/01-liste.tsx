import { Callout, Kbd, P, Step } from '@sdk/content';

export default function Liste() {
  return (
    <Step title="Une liste de choix">
      <P>
        Sélectionne C2:C9, puis Validation des données. Dans « Autoriser », choisis Liste et tape la source :
        Oui;Non. Chaque cellule affiche alors une flèche : clique dessus, ou appuie sur <Kbd>Alt</Kbd>+
        <Kbd>Bas</Kbd>, pour choisir sans rien taper.
      </P>
      <P>
        Une saisie qui n’est pas dans la liste est refusée. Les majuscules ne comptent pas : « oui » est
        accepté.
      </P>
      <P>
        La source peut aussi être une plage, comme =$G$2:$G$5 : si tu modifies la liste en G, les choix
        suivent. Mets des $ : la plage est écrite pour la cellule active, comme une formule recopiée.
      </P>
      <Callout type="excel">Dans Excel : Données, Validation des données, onglet Options.</Callout>
    </Step>
  );
}
