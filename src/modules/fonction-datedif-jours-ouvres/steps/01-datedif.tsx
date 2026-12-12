import { Callout, Err, Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function Datedif() {
  return (
    <Step title="Un écart en années, mois ou jours">
      <Syntax fr="DATEDIF(date_début; date_fin; unité)" en="DATEDIF(start_date, end_date, unit)" />
      <List
        items={[
          <>« Y » : années complètes ; « M » : mois complets ; « D » : jours.</>,
          <>« YM » : mois restants après les années complètes.</>,
          <>« YD » : jours restants, sans tenir compte des années.</>,
        ]}
      />
      <P>
        <Formula f='=DATEDIF(B2,TODAY(),"Y")' /> donne l’âge en années révolues.
      </P>
      <Callout type="excel">
        <Fn name="DATEDIF" /> n’apparaît pas dans l’assistant de fonctions : il faut la taper. Si la date de
        début est après la date de fin, le résultat est <Err code="NUM" />. L’unité « MD » est déconseillée
        par Microsoft et n’est pas disponible ici.
      </Callout>
    </Step>
  );
}
