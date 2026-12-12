import { Fn, Formula, P, Sep, Step } from '@sdk/content';

export default function Somme() {
  return (
    <Step title="Additionner une colonne avec SOMME">
      <P>
        Additionner cellule par cellule devient vite long. La fonction <Fn name="SUM" /> additionne toute une
        plage : <Formula f="=SUM(B2:B4)" /> additionne B2, B3 et B4.
      </P>
      <P>
        Les deux-points veulent dire « jusqu'à ». Pour additionner deux plages séparées, sépare-les par{' '}
        <Sep /> : <Formula f="=SUM(B2:B4,D2:D4)" />.
      </P>
    </Step>
  );
}
