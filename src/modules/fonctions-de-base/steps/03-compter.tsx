import { Fn, Formula, P, Step } from '@sdk/content';

export default function Compter() {
  return (
    <Step title="Compter des cellules">
      <P>
        <Fn name="COUNT" /> compte les cellules qui contiennent un <strong>nombre</strong>.{' '}
        <Fn name="COUNTA" /> compte toutes les cellules <strong>non vides</strong>, texte compris.
      </P>
      <P>
        Sur les notes ci-contre, <Formula f="=COUNT(B2:B7)" /> renvoie 5 (les notes) et{' '}
        <Formula f="=COUNTA(B2:B7)" /> renvoie 6 (les notes et « absent »).
      </P>
    </Step>
  );
}
