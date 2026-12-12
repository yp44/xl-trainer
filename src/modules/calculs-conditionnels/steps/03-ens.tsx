import { Callout, Err, Fn, Formula, P, Step } from '@sdk/content';

export default function Ens() {
  return (
    <Step title="Plusieurs conditions">
      <P>
        <Fn name="SUMIFS" /> et <Fn name="COUNTIFS" /> acceptent plusieurs couples plage / critère. Toutes les
        conditions doivent être vraies : <Formula f='=SUMIFS(D2:D13,A2:A13,"Nord",C2:C13,"Mars")' />.
      </P>
      <Callout type="attention">
        Avec <Fn name="SUMIFS" />, la plage à additionner vient en <strong>premier</strong>, alors qu’elle est
        en dernier dans <Fn name="SUMIF" />. Les plages doivent avoir la même taille, sinon le résultat est{' '}
        <Err code="VALUE" />.
      </Callout>
    </Step>
  );
}
