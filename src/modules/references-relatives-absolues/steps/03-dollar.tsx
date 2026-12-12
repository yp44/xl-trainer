import { Callout, Formula, Kbd, P, Step } from '@sdk/content';

export default function Dollar() {
  return (
    <Step title="Bloquer une référence avec $">
      <P>
        Pour qu’une référence ne bouge pas, ajoute un <strong>$</strong> devant la colonne et devant la ligne
        : <Formula f="=A4*(1+$B$1)" />. $B$1 est une <strong>référence absolue</strong> : recopiée n’importe
        où, elle désigne toujours B1.
      </P>
      <Callout type="astuce">
        Pendant que tu écris la formule, place le curseur sur une référence et appuie sur <Kbd>F4</Kbd>.
        Chaque appui change son type : B1 → $B$1 → B$1 → $B1 → B1.
      </Callout>
    </Step>
  );
}
