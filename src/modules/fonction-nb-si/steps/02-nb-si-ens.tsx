import { Callout, Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function NbSiEns() {
  return (
    <Step title="Plusieurs critères à la fois">
      <P>
        <Fn name="COUNTIFS" /> compte les lignes qui remplissent <strong>tous</strong> les critères. Chaque
        critère a sa propre plage.
      </P>
      <Syntax
        fr="NB.SI.ENS(plage_critères1; critères1; [plage_critères2; critères2]; …)"
        en="COUNTIFS(criteria_range1, criteria1, [criteria_range2, criteria2], …)"
      />
      <P>
        <Formula f='=COUNTIFS(B2:B9,"Paris",C2:C9,">=100")' /> compte les ventes de Paris d’au moins 100.
      </P>
      <Callout type="attention">
        Les plages doivent avoir la même taille, sinon le résultat est <Err code="VALUE" />. Un ~ devant * ou
        ? cherche le caractère lui-même : <Formula f='"*~**"' /> compte les cellules qui contiennent un
        astérisque.
      </Callout>
    </Step>
  );
}
