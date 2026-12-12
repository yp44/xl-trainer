import { Callout, Fn, Formula, P, Step } from '@sdk/content';

export default function Durees() {
  return (
    <Step title="Calculer des durées">
      <P>
        <Fn name="TODAY" /> renvoie la date du jour, recalculée à chaque recalcul, par exemple à l’ouverture
        du classeur. Dans les exercices, la date du jour est fixée pour que les résultats ne changent pas.
      </P>
      <P>
        <Formula f='=DATEDIF(A1,B1,"Y")' /> compte les années complètes entre deux dates : l’âge,
        l’ancienneté. <Fn name="NETWORKDAYS" /> compte les jours du lundi au vendredi, bornes comprises, moins
        une liste de jours fériés. <Fn name="WORKDAY" /> avance d’un nombre de jours ouvrés, et{' '}
        <Fn name="EOMONTH" /> donne la fin du mois.
      </P>
      <Callout type="excel">
        <Fn name="DATEDIF" /> n’apparaît pas dans la liste des fonctions d’Excel, mais elle fonctionne.
      </Callout>
    </Step>
  );
}
