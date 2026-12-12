import { Callout, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function SommeSiEns() {
  return (
    <Step title="Plusieurs critères">
      <P>
        <Fn name="SUMIFS" /> additionne les lignes qui remplissent <strong>tous</strong> les critères.
      </P>
      <Syntax
        fr="SOMME.SI.ENS(plage_somme; plage_critères1; critères1; [plage_critères2; critères2]; …)"
        en="SUMIFS(sum_range, criteria_range1, criteria1, [criteria_range2, criteria2], …)"
      />
      <P>
        <Formula f='=SUMIFS(C2:C9,B2:B9,"Paris",D2:D9,"Janvier")' /> additionne les montants de Paris en
        janvier.
      </P>
      <Callout type="attention">
        L’ordre est inversé : dans <Fn name="SUMIFS" />, la plage à additionner vient{' '}
        <strong>en premier</strong> ; dans <Fn name="SUMIF" />, elle vient en dernier.
      </Callout>
    </Step>
  );
}
