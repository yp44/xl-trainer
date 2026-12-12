import { Callout, Err, Fn, Formula, Num, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Les pièges">
      <P>
        Comme <Fn name="SUM" />, ces fonctions ignorent le texte et les cellules vides d’une plage. Mais si la
        plage ne contient aucun nombre, <Fn name="MIN" /> et <Fn name="MAX" /> renvoient <Num value={0} />,
        sans erreur.
      </P>
      <P>
        Pour <Fn name="LARGE" />, un k plus grand que le nombre de valeurs donne <Err code="NUM" /> :{' '}
        <Formula f="=LARGE(B2:B4,5)" />.
      </P>
      <Callout type="astuce">
        Deux valeurs égales comptent deux fois : si deux élèves ont 18, le 1er et le 2e plus grand valent tous
        deux 18.
      </Callout>
    </Step>
  );
}
