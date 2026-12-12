import { Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Index() {
  return (
    <Step title="Lire une cellule par sa position">
      <P>
        <Fn name="INDEX" /> renvoie la valeur située à une ligne (et une colonne) donnée d’une plage. Les
        positions se comptent à partir de 1, depuis le coin de la plage, pas depuis la feuille.
      </P>
      <Syntax fr="INDEX(matrice; no_lig; [no_col])" en="INDEX(array, row_num, [column_num])" />
      <P>
        <Formula f="=INDEX(B2:B9,3)" /> renvoie B4, la 3e cellule de la plage ;{' '}
        <Formula f="=INDEX(A2:D9,2,4)" /> renvoie D3.
      </P>
      <P>
        Une position en dehors de la plage donne <Err code="REF" />.
      </P>
    </Step>
  );
}
