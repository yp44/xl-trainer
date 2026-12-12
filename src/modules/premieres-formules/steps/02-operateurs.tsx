import { Formula, List, Num, P, Step } from '@sdk/content';

export default function Operateurs() {
  return (
    <Step title="Les opérateurs et leur ordre">
      <P>
        Les opérateurs : + (addition), - (soustraction), * (multiplication), / (division), ^ (puissance) et %
        (pourcentage, placé après un nombre : 20 % vaut <Num value={0.2} />
        ). Excel les applique dans cet ordre :
      </P>
      <List
        ordered
        items={[
          <>
            le signe moins devant un nombre : <Formula f="=-2^2" /> vaut 4 ;
          </>,
          <>le pourcentage ;</>,
          <>la puissance ;</>,
          <>multiplication et division, de gauche à droite ;</>,
          <>addition et soustraction, de gauche à droite ;</>,
          <>la concaténation &amp; (étape suivante) ;</>,
          <>enfin les comparaisons, comme &gt; ou =.</>,
        ]}
      />
      <P>
        Les parenthèses passent avant tout : <Formula f="=2+3*4" /> vaut 14, <Formula f="=(2+3)*4" /> vaut 20.
      </P>
    </Step>
  );
}
