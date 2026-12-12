import { Callout, Formula, P, Step } from '@sdk/content';

export default function Egal() {
  return (
    <Step title="Le signe =">
      <P>
        Une formule commence par le signe =. Excel calcule alors le résultat et l’affiche dans la cellule ; la
        barre de formule garde la formule.
      </P>
      <P>
        Plutôt que des nombres, utilise des <strong>références</strong> : dans la feuille ci-contre, B3
        contient <Formula f="=B1*B2" />. Tu peux taper les adresses ou cliquer sur les cellules pendant la
        saisie.
      </P>
      <Callout type="astuce">
        Change la quantité en B1 : le montant est recalculé tout seul. C’est tout l’intérêt des références.
      </Callout>
    </Step>
  );
}
