import { Bool, Fn, Formula, P, Step } from '@sdk/content';

export default function Si() {
  return (
    <Step title="Choisir avec SI">
      <P>
        <Fn name="IF" /> choisit entre deux résultats selon un test :{' '}
        <Formula f='=IF(B2>=10,"Admis","Refusé")' />. Le premier argument est le test, le deuxième le résultat
        si le test est vrai, le troisième s’il est faux.
      </P>
      <P>
        Si tu oublies le troisième argument, <Fn name="IF" /> renvoie <Bool /> quand le test est faux.
      </P>
    </Step>
  );
}
