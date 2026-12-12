import { Callout, Fn, Formula, Num, P, Step, Syntax } from '@sdk/content';

export default function Equiv() {
  return (
    <Step title="Trouver une position">
      <P>
        <Fn name="MATCH" /> renvoie la <strong>position</strong> d’une valeur dans une plage.{' '}
        <Fn name="XMATCH" /> fait de même, en exact par défaut.
      </P>
      <Syntax
        fr="EQUIV(valeur_cherchée; tableau_recherche; [type])"
        en="MATCH(lookup_value, lookup_array, [match_type])"
      />
      <Syntax
        fr="EQUIVX(valeur_cherchée; tableau_recherche; [mode_correspondance]; [mode_recherche])"
        en="XMATCH(lookup_value, lookup_array, [match_mode], [search_mode])"
      />
      <Callout type="attention">
        Sans 3e argument, <Fn name="MATCH" /> fait une recherche approchée sur des données triées : écris{' '}
        <Num value={0} /> pour une correspondance exacte.
      </Callout>
      <P>
        Combinées : <Formula f="=INDEX(C2:C9,MATCH(E2,A2:A9,0))" /> renvoie la valeur de C sur la ligne où A
        vaut E2, dans n’importe quel sens.
      </P>
    </Step>
  );
}
