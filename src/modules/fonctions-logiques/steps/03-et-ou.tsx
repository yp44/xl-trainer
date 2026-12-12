import { Bool, Fn, Formula, P, Step } from '@sdk/content';

export default function EtOu() {
  return (
    <Step title="Plusieurs conditions : ET, OU">
      <P>
        <Fn name="AND" /> renvoie <Bool value /> si <strong>toutes</strong> ses conditions sont vraies.{' '}
        <Fn name="OR" /> renvoie <Bool value /> si <strong>au moins une</strong> est vraie. <Fn name="NOT" />{' '}
        inverse un résultat.
      </P>
      <P>
        On les place dans le test de <Fn name="IF" /> : <Formula f='=IF(AND(B2>10000,C2>=2),"Oui","Non")' />.
      </P>
    </Step>
  );
}
