import { Callout, DateValue, Fn, Formula, Num, P, Step } from '@sdk/content';

export default function Numeros() {
  return (
    <Step title="Une date est un nombre">
      <P>
        Excel compte les jours depuis le 1er janvier 1900, qui vaut <Num value={1} />. Le{' '}
        <DateValue iso="2026-03-15" /> vaut <Num value={46096} /> : c’est son <strong>numéro de série</strong>
        , affiché au format Date.
      </P>
      <P>
        <Fn name="DATE" /> construit une date à partir de l’année, du mois et du jour :{' '}
        <Formula f="=DATE(2026,3,15)" />. <Fn name="YEAR" />, <Fn name="MONTH" /> et <Fn name="DAY" /> font
        l’inverse.
      </P>
      <Callout type="astuce">
        Comme une date est un nombre, ajouter 30 à une date donne la date 30 jours plus tard, et la différence
        de deux dates donne un nombre de jours.
      </Callout>
    </Step>
  );
}
