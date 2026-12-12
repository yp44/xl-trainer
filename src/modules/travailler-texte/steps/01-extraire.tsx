import { Fn, Formula, P, Step } from '@sdk/content';

export default function Extraire() {
  return (
    <Step title="Extraire et mesurer">
      <P>
        <Fn name="LEFT" /> prend des caractères au début d’un texte, <Fn name="RIGHT" /> à la fin, et{' '}
        <Fn name="MID" /> au milieu, à partir d’une position. Avec « 44000 Nantes » en A1,{' '}
        <Formula f="=LEFT(A1,5)" /> donne « 44000 » et <Formula f="=MID(A1,7,6)" /> donne « Nantes ».
      </P>
      <P>
        <Fn name="LEN" /> compte les caractères, espaces compris. Le premier caractère est en position 1.
      </P>
      <P>
        Le résultat de <Fn name="LEFT" /> est toujours un texte, même s’il ne contient que des chiffres : un
        code postal reste un texte, et c’est très bien ainsi.
      </P>
    </Step>
  );
}
