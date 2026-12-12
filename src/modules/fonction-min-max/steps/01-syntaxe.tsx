import { Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="Le plus petit, le plus grand">
      <P>
        <Fn name="MIN" /> et <Fn name="MAX" /> renvoient la plus petite et la plus grande valeur.{' '}
        <Fn name="LARGE" /> et <Fn name="SMALL" /> renvoient la k-ième plus grande ou plus petite.
      </P>
      <Syntax fr="MIN(nombre1; [nombre2]; …)" en="MIN(number1, [number2], …)" />
      <Syntax fr="MAX(nombre1; [nombre2]; …)" en="MAX(number1, [number2], …)" />
      <Syntax fr="GRANDE.VALEUR(matrice; k)" en="LARGE(array, k)" />
      <Syntax fr="PETITE.VALEUR(matrice; k)" en="SMALL(array, k)" />
      <P>
        <Formula f="=LARGE(B2:B9,1)" /> est le maximum, <Formula f="=LARGE(B2:B9,2)" /> le deuxième plus
        grand, <Formula f="=SMALL(B2:B9,1)" /> le minimum.
      </P>
    </Step>
  );
}
