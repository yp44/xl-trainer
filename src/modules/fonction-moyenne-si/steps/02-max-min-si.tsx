import { Callout, Fn, Formula, Num, P, Step, Syntax } from '@sdk/content';

export default function MaxMinSi() {
  return (
    <Step title="Le plus grand et le plus petit">
      <P>
        <Fn name="MAXIFS" /> et <Fn name="MINIFS" /> renvoient la plus grande ou la plus petite valeur des
        lignes qui remplissent tous les critères. La plage des valeurs vient en premier.
      </P>
      <Syntax
        fr="MAX.SI.ENS(plage_max; plage_critères1; critères1; …)"
        en="MAXIFS(max_range, criteria_range1, criteria1, …)"
      />
      <Syntax
        fr="MIN.SI.ENS(plage_min; plage_critères1; critères1; …)"
        en="MINIFS(min_range, criteria_range1, criteria1, …)"
      />
      <P>
        <Formula f='=MAXIFS(C2:C9,B2:B9,"Bleue")' /> donne la meilleure note de l’équipe Bleue.
      </P>
      <Callout type="attention">
        Sans ligne correspondante, <Fn name="MAXIFS" /> et <Fn name="MINIFS" /> renvoient <Num value={0} />,
        pas une erreur : un 0 inattendu peut cacher un critère mal écrit.
      </Callout>
    </Step>
  );
}
