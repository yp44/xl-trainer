import { Bool, Formula, P, Step } from '@sdk/content';

export default function TestLogique() {
  return (
    <Step title="Un test logique">
      <P>
        Une comparaison renvoie <Bool value /> ou <Bool />. Dans la feuille ci-contre, C2 contient{' '}
        <Formula f="=B2>=10" /> : la moyenne d’Alice est-elle au moins égale à 10 ?
      </P>
      <P>
        Les opérateurs de comparaison sont = (égal), &lt;&gt; (différent), &lt;, &gt;, &lt;= et &gt;=. Pour
        comparer du texte, mets-le entre guillemets : <Formula f='=A2="Alice"' />. Les majuscules ne comptent
        pas.
      </P>
    </Step>
  );
}
