import { Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="Une valeur de secours">
      <P>
        <Fn name="IFERROR" /> renvoie la valeur de son premier argument, ou la valeur de secours si celle-ci
        est une erreur. <Fn name="IFNA" /> fait de même, mais seulement pour <Err code="NA" />.
      </P>
      <Syntax fr="SIERREUR(valeur; valeur_si_erreur)" en="IFERROR(value, value_if_error)" />
      <Syntax fr="SI.NON.DISP(valeur; valeur_si_na)" en="IFNA(value, value_if_na)" />
      <P>
        <Formula f='=IFERROR(B2/C2,"")' /> laisse la cellule vide quand C2 vaut 0 ;{' '}
        <Formula f='=IFNA(XLOOKUP(A2,E2:E9,F2:F9),"Inconnu")' /> écrit « Inconnu » quand la référence n’existe
        pas.
      </P>
    </Step>
  );
}
