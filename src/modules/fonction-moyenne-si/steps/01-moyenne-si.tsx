import { Callout, Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function MoyenneSi() {
  return (
    <Step title="Une moyenne sous conditions">
      <P>
        <Fn name="AVERAGEIF" /> et <Fn name="AVERAGEIFS" /> s’écrivent comme <Fn name="SUMIF" /> et{' '}
        <Fn name="SUMIFS" />, mais calculent une moyenne.
      </P>
      <Syntax
        fr="MOYENNE.SI(plage; critère; [plage_moyenne])"
        en="AVERAGEIF(range, criteria, [average_range])"
      />
      <Syntax
        fr="MOYENNE.SI.ENS(plage_moyenne; plage_critères1; critères1; …)"
        en="AVERAGEIFS(average_range, criteria_range1, criteria1, …)"
      />
      <P>
        <Formula f='=AVERAGEIF(B2:B9,"Bleue",C2:C9)' /> donne la note moyenne de l’équipe Bleue.
      </P>
      <Callout type="attention">
        Si aucune ligne ne correspond, il n’y a rien à diviser : le résultat est <Err code="DIV0" />.
      </Callout>
    </Step>
  );
}
