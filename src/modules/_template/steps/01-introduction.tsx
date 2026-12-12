// Une étape d'explication : un composant React qui n'utilise que les composants de @sdk/content.
// Garde chaque étape courte (120 mots au plus) : une idée par étape.
// <Formula f="..."> affiche la formule dans la langue choisie par l'élève (FR ou EN).
import { Callout, Formula, P, Step } from '@sdk/content';

export default function Introduction() {
  return (
    <Step title="Calculer un montant">
      <P>
        Le montant d’un article est sa quantité multipliée par son prix unitaire. Dans la feuille, la quantité
        du pain est en B2 et son prix en C2 : la formule <Formula f="=B2*C2" /> donne le montant.
      </P>
      <P>Une formule commence toujours par le signe =. La multiplication s’écrit avec le signe *.</P>
      <Callout type="astuce">
        Change la quantité en B2 dans la feuille de démonstration : le montant se met à jour tout seul.
      </Callout>
    </Step>
  );
}
