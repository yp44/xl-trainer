import { Formula, P, Step } from '@sdk/content';

export default function Recopie() {
  return (
    <Step title="Une recopie décale les références">
      <P>
        Dans la feuille ci-contre, C2 contient <Formula f="=A2*B2" />. Quand tu recopies cette formule vers le
        bas, Excel décale toutes les références d’une ligne : C3 contient <Formula f="=A3*B3" />, C4 contient{' '}
        <Formula f="=A4*B4" />.
      </P>
      <P>
        C’est ce qu’on appelle une <strong>référence relative</strong> : elle désigne « la cellule deux
        colonnes à gauche », pas une cellule précise. La plupart du temps, c’est exactement ce que tu veux.
      </P>
    </Step>
  );
}
