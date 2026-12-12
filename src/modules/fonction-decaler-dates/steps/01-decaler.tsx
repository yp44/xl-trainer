import { Callout, DateValue, Fn, Formula, List, Num, Step, Syntax } from '@sdk/content';

export default function Decaler() {
  return (
    <Step title="Décaler une date">
      <Syntax fr="MOIS.DECALER(date_départ; mois)" en="EDATE(start_date, months)" />
      <Syntax fr="FIN.MOIS(date_départ; mois)" en="EOMONTH(start_date, months)" />
      <Syntax
        fr="SERIE.JOUR.OUVRE(date_départ; nb_jours; [jours_fériés])"
        en="WORKDAY(start_date, days, [holidays])"
      />
      <List
        items={[
          <>
            <Formula f="=EDATE(A2,3)" /> : même jour, <Num value={3} /> mois plus tard. Le{' '}
            <DateValue iso="2026-01-31" /> + <Num value={1} />
            mois donne le <DateValue iso="2026-02-28" /> : le jour est ramené à la fin du mois.
          </>,
          <>
            <Formula f="=EOMONTH(A2,0)" /> : dernier jour du mois de A2 ; avec <Num value={1} />, celui du
            mois suivant.
          </>,
          <>
            <Formula f="=WORKDAY(A2,5)" /> : <Num value={5} /> jours ouvrés plus tard, sans compter les
            week-ends ni les fériés donnés.
          </>,
        ]}
      />
      <Callout type="attention">
        Ces fonctions renvoient un numéro de série : si la cellule n’est pas au format date, tu vois un nombre
        comme 46081. Applique un format de date. <Fn name="EDATE" /> accepte aussi un nombre de mois négatif.
      </Callout>
    </Step>
  );
}
