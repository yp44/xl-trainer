import { Callout, Fn, Formula, Num, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Ce que SOMME ignore">
      <P>
        Dans une plage, <Fn name="SUM" /> ignore les cellules vides, le texte et les valeurs logiques. Un
        nombre <strong>stocké en texte</strong>, aligné à gauche, n’est donc pas additionné.
      </P>
      <P>
        Écrit directement comme argument, un texte qui ressemble à un nombre est converti :{' '}
        <Formula f='=SUM("5",1)' /> donne <Num value={6} />.
      </P>
      <Callout type="attention">
        Un total trop petit sans aucune erreur cache souvent un nombre stocké en texte. Repère les nombres
        alignés à gauche et retape-les.
      </Callout>
    </Step>
  );
}
