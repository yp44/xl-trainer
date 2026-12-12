import { Callout, Formula, Kbd, P, Step } from '@sdk/content';

export default function SigneEgal() {
  return (
    <Step title="Une formule commence par =">
      <P>
        Dans une cellule, tu peux écrire du texte, un nombre ou une <strong>formule</strong>. Une formule
        commence toujours par le signe <Formula f="=" /> : c'est lui qui dit à Excel « calcule ».
      </P>
      <P>
        Dans la feuille ci-contre, la cellule B4 contient <Formula f="=B2+B3" />. Excel affiche le résultat,
        et la barre de formule montre la formule.
      </P>
      <Callout type="astuce">
        Valide ta saisie avec <Kbd>Entrée</Kbd> : la cellule du dessous devient active.
      </Callout>
    </Step>
  );
}
