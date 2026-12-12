import { Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function SommeSi() {
  return (
    <Step title="Additionner selon un critère">
      <P>
        <Fn name="SUMIF" /> teste chaque cellule de la plage et additionne, sur la même ligne, la cellule de
        la plage à additionner. Les critères s’écrivent comme pour <Fn name="COUNTIF" />.
      </P>
      <Syntax fr="SOMME.SI(plage; critère; [somme_plage])" en="SUMIF(range, criteria, [sum_range])" />
      <P>
        <Formula f='=SUMIF(B2:B9,"Paris",C2:C9)' /> additionne les montants de Paris.
      </P>
      <P>
        Sans troisième argument, la plage testée est aussi celle additionnée :{' '}
        <Formula f='=SUMIF(C2:C9,">1000")' /> additionne les montants de plus de 1 000.
      </P>
    </Step>
  );
}
