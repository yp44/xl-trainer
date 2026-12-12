import { Fn, Formula, P, Step } from '@sdk/content';

export default function Statistiques() {
  return (
    <Step title="Moyenne, minimum, maximum">
      <P>
        <Fn name="AVERAGE" /> calcule la moyenne, <Fn name="MIN" /> renvoie la plus petite valeur et{' '}
        <Fn name="MAX" /> la plus grande. Elles s’écrivent comme <Fn name="SUM" /> :{' '}
        <Formula f="=AVERAGE(B2:B7)" />.
      </P>
      <P>
        Dans une plage, ces fonctions <strong>ignorent les cellules vides et le texte</strong>. Dans la
        feuille ci-contre, « absent » n’est pas compté : la moyenne porte sur 5 notes, pas sur 6.
      </P>
    </Step>
  );
}
