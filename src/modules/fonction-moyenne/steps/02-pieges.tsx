import { Callout, Err, Fn, Formula, Num, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Vides, zéros et texte">
      <P>
        Dans une plage, <Fn name="AVERAGE" /> ignore les cellules vides et le texte, mais compte les zéros.
        Avec 10, une cellule vide, 0 et 20, <Formula f="=AVERAGE(A1:A4)" /> donne <Num value={10} /> : (10 + 0
        + 20) ÷ 3.
      </P>
      <P>
        Si la plage ne contient aucun nombre, la division est impossible : <Err code="DIV0" />.
      </P>
      <Callout type="attention">
        Un élève absent noté 0 fait baisser la moyenne ; laissé vide ou marqué « absent », il ne compte pas.
        Choisis selon ce que tu veux mesurer.
      </Callout>
    </Step>
  );
}
