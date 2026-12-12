import { Formula, P, Step } from '@sdk/content';

export default function Jokers() {
  return (
    <Step title="Les jokers et les critères en cellule">
      <P>
        Dans un critère texte, <strong>*</strong> remplace n’importe quelle suite de caractères et{' '}
        <strong>?</strong> un seul caractère : <Formula f='=COUNTIF(A2:A11,"M*")' /> compte les noms qui
        commencent par M.
      </P>
      <P>
        Le critère peut venir d’une cellule : <Formula f="=COUNTIF(A2:A13,F1)" />. Pour y ajouter un
        opérateur, assemble-le avec &amp; : <Formula f='=COUNTIF(D2:D13,">"&F2)' />.
      </P>
    </Step>
  );
}
