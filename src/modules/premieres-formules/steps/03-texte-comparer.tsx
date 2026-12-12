import { Bool, Formula, P, Step } from '@sdk/content';

export default function TexteComparer() {
  return (
    <Step title="Assembler du texte et comparer">
      <P>
        L’opérateur & colle des textes : <Formula f='=A2&" "&B2' /> donne « Marie Curie ». Un texte écrit dans
        une formule se met entre guillemets.
      </P>
      <P>
        Les comparaisons (=, &lt;&gt;, &gt;, &lt;, &gt;=, &lt;=) renvoient <Bool value /> ou <Bool />. Dans la
        feuille, <Formula f="=B2>B1" /> vérifie si le chiffre d’affaires dépasse l’objectif.
      </P>
    </Step>
  );
}
