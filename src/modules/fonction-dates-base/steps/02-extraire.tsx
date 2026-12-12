import { Callout, Fn, Formula, Num, P, Step, Syntax } from '@sdk/content';

export default function Extraire() {
  return (
    <Step title="Découper une date">
      <P>
        <Fn name="YEAR" />, <Fn name="MONTH" /> et <Fn name="DAY" /> renvoient l’année, le mois et le jour
        d’une date, sous forme de nombres.
      </P>
      <Syntax fr="JOURSEM(numéro_de_série; [type_retour])" en="WEEKDAY(serial_number, [return_type])" />
      <P>
        <Fn name="WEEKDAY" /> renvoie le jour de la semaine sous forme de nombre.
      </P>
      <Callout type="attention">
        Par défaut, la semaine commence le dimanche : dimanche vaut <Num value={1} />, samedi{' '}
        <Num value={7} />. Avec le type <Num value={2} />, lundi vaut <Num value={1} /> et dimanche{' '}
        <Num value={7} /> : <Formula f="=WEEKDAY(A2,2)>5" /> repère un week-end.
      </Callout>
    </Step>
  );
}
