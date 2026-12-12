import { Fn, Formula, P, Step } from '@sdk/content';

export default function SommeSi() {
  return (
    <Step title="Additionner sous condition">
      <P>
        <Fn name="SUMIF" /> additionne les cellules qui correspondent à un critère. Elle a trois arguments :
        où chercher, quoi chercher, quoi additionner : <Formula f='=SUMIF(A2:A13,"Nord",D2:D13)' />.
      </P>
      <P>
        Si la plage à additionner est la même que celle du critère, le troisième argument est inutile :{' '}
        <Formula f='=SUMIF(D2:D13,">1000")' />. <Fn name="AVERAGEIF" /> fonctionne de la même façon pour une
        moyenne.
      </P>
    </Step>
  );
}
