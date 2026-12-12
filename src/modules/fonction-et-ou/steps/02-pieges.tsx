import { Bool, Callout, Formula, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Les écritures trompeuses">
      <P>
        « A1 entre 10 et 20 » ne s’écrit pas <Formula f="=10<A1<20" />. Excel calcule d’abord 10&lt;A1, qui
        donne <Bool value /> ou <Bool value={false} />, puis compare cette valeur logique à 20. Une valeur
        logique est toujours plus grande qu’un nombre : le résultat est toujours <Bool value={false} />.
      </P>
      <P>
        La bonne écriture : <Formula f="=AND(A1>10,A1<20)" />.
      </P>
      <Callout type="attention">
        Il n’existe pas d’opérateur ET entre deux comparaisons : « A1&gt;5 ET A1&lt;10 » ne fonctionne pas.
        Utilise la fonction.
      </Callout>
    </Step>
  );
}
