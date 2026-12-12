import { Bool, Callout, Err, Fn, Formula, P, Step } from '@sdk/content';

export default function Imbriques() {
  return (
    <Step title="Plus de deux résultats">
      <P>
        Pour choisir entre plusieurs résultats, place un <Fn name="IF" /> dans un autre :{' '}
        <Formula f='=IF(B2>=14,"Bien",IF(B2>=12,"Assez bien","Sans mention"))' />. Excel s’arrête au premier
        test vrai : commence par la condition la plus exigeante.
      </P>
      <P>
        <Fn name="IFS" /> est plus lisible :{' '}
        <Formula f='=IFS(B2>=14,"Bien",B2>=12,"Assez bien",TRUE,"Sans mention")' />. Le dernier test,{' '}
        <Bool value />, joue le rôle de « sinon ».
      </P>
      <Callout type="attention">
        Si aucun test de <Fn name="IFS" /> n’est vrai, le résultat est <Err code="NA" />.
      </Callout>
    </Step>
  );
}
