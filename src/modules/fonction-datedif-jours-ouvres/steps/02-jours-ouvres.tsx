import { Callout, Fn, Formula, Num, P, Step, Syntax } from '@sdk/content';

export default function JoursOuvres() {
  return (
    <Step title="Les jours ouvrés">
      <Syntax
        fr="NB.JOURS.OUVRES(date_début; date_fin; [jours_fériés])"
        en="NETWORKDAYS(start_date, end_date, [holidays])"
      />
      <P>
        <Fn name="NETWORKDAYS" /> compte les jours du lundi au vendredi entre deux dates,{' '}
        <strong>les deux bornes incluses</strong>, moins les jours fériés de la plage donnée.
      </P>
      <Syntax
        fr="NB.JOURS.OUVRES.INTL(date_début; date_fin; [week-end]; [jours_fériés])"
        en="NETWORKDAYS.INTL(start_date, end_date, [weekend], [holidays])"
      />
      <P>
        <Fn name="NETWORKDAYS.INTL" /> choisit les jours de repos : <Num value={1} /> pour samedi et dimanche,{' '}
        <Num value={11} /> pour le dimanche seul. <Formula f="=NETWORKDAYS.INTL(B2,C2,11,F2:F5)" /> compte les
        jours d’ouverture d’un magasin ouvert du lundi au samedi.
      </P>
      <Callout type="attention">
        Du lundi au vendredi d’une même semaine, il y a <Num value={5} /> jours ouvrés, pas 4.
      </Callout>
    </Step>
  );
}
