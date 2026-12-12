import { Fn, Formula, P, Step } from '@sdk/content';

export default function IndexEquiv() {
  return (
    <Step title="INDEX et EQUIV">
      <P>
        <Fn name="VLOOKUP" /> ne sait pas chercher vers la gauche. Le duo <Fn name="INDEX" /> +{' '}
        <Fn name="MATCH" /> le peut, et il marche dans toutes les versions d’Excel.
      </P>
      <P>
        <Formula f="=MATCH(F2,B2:B9,0)" /> donne la position de F2 dans B2:B9 (0 pour une correspondance
        exacte). <Formula f="=INDEX(A2:A9,3)" /> renvoie la 3e cellule de A2:A9. Ensemble :{' '}
        <Formula f="=INDEX(A2:A9,MATCH(F2,B2:B9,0))" />.
      </P>
    </Step>
  );
}
