import { Callout, Fn, Formula, Num, P, Step } from '@sdk/content';

export default function Arrondir() {
  return (
    <Step title="Arrondir pour de vrai">
      <P>
        Le format Nombre arrondit seulement l’affichage. Pour calculer avec la valeur arrondie, utilise{' '}
        <Fn name="ROUND" /> : <Formula f="=ROUND(A1,2)" /> arrondit A1 à 2 décimales.
      </P>
      <P>
        Le second argument donne le nombre de décimales : 0 pour un entier, et un nombre négatif pour arrondir
        à gauche de la virgule : <Formula f="=ROUND(1234,-2)" /> donne <Num value={1200} />.
      </P>
      <Callout type="attention">
        Un 5 s’arrondit en s’éloignant de zéro : <Formula f="=ROUND(2.5,0)" /> donne <Num value={3} />, et{' '}
        <Formula f="=ROUND(-2.5,0)" /> donne <Num value={-3} />.
      </Callout>
    </Step>
  );
}
