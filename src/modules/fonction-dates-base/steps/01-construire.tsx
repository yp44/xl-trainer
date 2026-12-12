import { Callout, DateValue, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Construire() {
  return (
    <Step title="Aujourd’hui et DATE">
      <P>
        <Fn name="TODAY" /> renvoie la date du jour, <Fn name="NOW" /> la date et l’heure. Elles n’ont pas
        d’argument et se recalculent à chaque recalcul de la feuille : à chaque modification et à l’ouverture
        du classeur.
      </P>
      <Syntax fr="DATE(année; mois; jour)" en="DATE(year, month, day)" />
      <P>
        <Formula f="=DATE(2026,3,15)" /> donne le <DateValue iso="2026-03-15" />. Un mois ou un jour qui
        déborde se reporte : <Formula f="=DATE(2026,14,1)" /> donne le <DateValue iso="2027-02-01" />, et{' '}
        <Formula f="=DATE(2026,3,0)" /> le dernier jour de février.
      </P>
      <Callout type="astuce">
        Une date est un nombre de jours : <Formula f="=TODAY()-B2" /> donne le nombre de jours écoulés depuis
        la date de B2.
      </Callout>
    </Step>
  );
}
