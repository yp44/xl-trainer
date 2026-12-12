import { Bool, Callout, Fn, Formula, Num, P, Step } from '@sdk/content';

export default function Conditions() {
  return (
    <Step title="Des conditions multipliées">
      <P>
        Une comparaison sur une plage, comme <Formula f='=A2:A9="Nord"' />, donne une liste de{' '}
        <Bool value={true} /> et <Bool value={false} />. Multipliée par un nombre, elle devient une liste de{' '}
        <Num value={1} /> et <Num value={0} /> qui garde ou annule chaque ligne.
      </P>
      <P>
        <Formula f='=SUMPRODUCT((A2:A9="Nord")*B2:B9*C2:C9)' /> additionne quantité × prix des seules lignes
        du Nord. Plusieurs conditions multipliées jouent le rôle d’un ET.
      </P>
      <Callout type="attention">
        Seule, <Formula f='=SUMPRODUCT((A2:A9="Nord"))' /> renvoie <Num value={0} /> :{' '}
        <Fn name="SUMPRODUCT" /> ne convertit pas les booléens. Écris{' '}
        <Formula f='=SUMPRODUCT(--(A2:A9="Nord"))' /> pour compter.
      </Callout>
    </Step>
  );
}
