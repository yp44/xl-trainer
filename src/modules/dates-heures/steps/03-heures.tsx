import { Callout, Formula, Num, P, Step } from '@sdk/content';

export default function Heures() {
  return (
    <Step title="Les heures sont des fractions de jour">
      <P>
        Une journée vaut <Num value={1} />, donc 12:00 vaut <Num value={0.5} /> et 6:00 vaut{' '}
        <Num value={0.25} />. La différence entre deux heures est une durée, à afficher au format Heure.
      </P>
      <P>
        Pour obtenir un nombre d’heures, par exemple pour le multiplier par un tarif horaire, multiplie la
        durée par 24 : <Formula f="=(B1-A1)*24" />. Excel donne souvent à ce résultat le format Heure de B1 :
        passe la cellule au format Nombre.
      </P>
      <Callout type="attention">
        Au format Heure, une durée de plus de 24 heures repart de zéro. Excel propose le format [h]:mm pour
        l’éviter ; il n’est pas encore disponible dans le simulateur.
      </Callout>
    </Step>
  );
}
