import { Err, Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function RechercheH() {
  return (
    <Step title="La version horizontale et les limites">
      <P>
        <Fn name="HLOOKUP" /> fait la même chose dans un tableau horizontal : elle cherche dans la première
        ligne et renvoie la valeur de la ligne demandée.
      </P>
      <Syntax
        fr="RECHERCHEH(valeur_cherchée; table_matrice; no_index_lig; [valeur_proche])"
        en="HLOOKUP(lookup_value, table_array, row_index_num, [range_lookup])"
      />
      <List
        items={[
          <>
            Valeur absente : <Err code="NA" />.
          </>,
          <>
            Numéro de colonne plus grand que le tableau : <Err code="REF" />.
          </>,
          <>Impossible de renvoyer une colonne située à gauche de la colonne de recherche.</>,
          <>
            Le numéro de colonne est écrit en dur : si on insère une colonne dans le tableau, il ne s’ajuste
            pas et renvoie une autre colonne. Avec <Formula f="=XLOOKUP(A2,E2:E9,G2:G9)" />, les deux
            dernières limites disparaissent.
          </>,
        ]}
      />
    </Step>
  );
}
