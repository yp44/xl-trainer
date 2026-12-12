import { Callout, Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Produits() {
  return (
    <Step title="Multiplier puis additionner">
      <Syntax fr="SOMMEPROD(matrice1; [matrice2]; …)" en="SUMPRODUCT(array1, [array2], …)" />
      <P>
        <Fn name="SUMPRODUCT" /> multiplie les plages ligne à ligne, puis additionne les produits :{' '}
        <Formula f="=SUMPRODUCT(B2:B6,C2:C6)" /> calcule B2×C2 + B3×C3 + … + B6×C6, sans colonne
        intermédiaire.
      </P>
      <P>
        Divisé par la somme des poids, c’est une moyenne pondérée :{' '}
        <Formula f="=SUMPRODUCT(B2:B6,C2:C6)/SUM(C2:C6)" />.
      </P>
      <Callout type="attention">
        Les plages doivent avoir la même taille, sinon le résultat est <Err code="VALUE" />. Un texte compte
        comme 0.
      </Callout>
    </Step>
  );
}
