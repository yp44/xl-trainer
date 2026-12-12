import { Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Extraire() {
  return (
    <Step title="Le début, la fin, le milieu">
      <Syntax fr="GAUCHE(texte; [no_car])" en="LEFT(text, [num_chars])" />
      <Syntax fr="DROITE(texte; [no_car])" en="RIGHT(text, [num_chars])" />
      <Syntax fr="STXT(texte; no_départ; no_car)" en="MID(text, start_num, num_chars)" />
      <P>
        Avec « FAC-2026-0042 » en A2 : <Formula f="=LEFT(A2,3)" /> donne « FAC », <Formula f="=RIGHT(A2,4)" />{' '}
        donne « 0042 », et <Formula f="=MID(A2,5,4)" /> donne « 2026 » : 4 caractères à partir du 5e.
      </P>
      <P>
        Sans nombre de caractères, <Fn name="LEFT" /> et <Fn name="RIGHT" /> n’en prennent qu’un.
      </P>
    </Step>
  );
}
