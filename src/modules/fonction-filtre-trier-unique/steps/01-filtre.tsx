import { Callout, Err, Fn, Formula, Num, P, Step, Syntax } from '@sdk/content';

export default function Filtre() {
  return (
    <Step title="FILTRE : plusieurs conditions">
      <Syntax fr="FILTRE(tableau; inclure; [si_vide])" en="FILTER(array, include, [if_empty])" />
      <P>
        Plusieurs conditions se combinent par calcul : multipliées, elles jouent le rôle d’un ET ;
        additionnées, d’un OU.
      </P>
      <P>
        <Formula f='=FILTER(A2:D11,(B2:B11="Nord")*(D2:D11>=1000))' /> garde les ventes du Nord d’au moins
        <Num value={1000} /> ; <Formula f='=FILTER(A2:D11,(B2:B11="Nord")+(B2:B11="Sud"))' /> garde le Nord et
        le Sud.
      </P>
      <Callout type="astuce">
        Le 3e argument remplace <Err code="CALC" /> quand aucune ligne ne correspond :{' '}
        <Formula f='=FILTER(A2:A11,D2:D11>5000,"Aucune")' />. Les fonctions <Fn name="AND" /> et{' '}
        <Fn name="OR" /> ne marchent pas ici : elles renvoient une seule valeur pour toute la plage.
      </Callout>
    </Step>
  );
}
