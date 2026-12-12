import { Callout, Err, Fn, Formula, Num, P, Step, Syntax } from '@sdk/content';

export default function EntMultiple() {
  return (
    <Step title="ENT, multiples et affichage">
      <Syntax fr="ENT(nombre)" en="INT(number)" />
      <P>
        <Fn name="INT" /> arrondit à l’entier <strong>inférieur</strong> : <Formula f="=INT(-2.5)" /> donne{' '}
        <Num value={-3} />, alors que <Formula f="=ROUNDDOWN(-2.5,0)" /> donne <Num value={-2} />.
      </P>
      <Syntax fr="ARRONDI.AU.MULTIPLE(nombre; multiple)" en="MROUND(number, multiple)" />
      <P>
        <Formula f="=MROUND(52,15)" /> donne <Num value={45} /> ; un nombre et un multiple de signes opposés
        donnent <Err code="NUM" />.
      </P>
      <Callout type="attention">
        Un format de nombre n’arrondit que l’<strong>affichage</strong> : la valeur complète reste utilisée
        dans les calculs. Seules les fonctions d’arrondi changent la valeur.
      </Callout>
    </Step>
  );
}
