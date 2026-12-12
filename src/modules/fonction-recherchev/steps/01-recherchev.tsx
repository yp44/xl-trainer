import { Bool, Callout, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function RechercheV() {
  return (
    <Step title="Chercher dans la première colonne">
      <P>
        <Fn name="VLOOKUP" /> cherche une valeur dans la <strong>première colonne</strong> d’un tableau et
        renvoie, sur la même ligne, la valeur de la colonne demandée (comptée à partir de 1).
      </P>
      <Syntax
        fr="RECHERCHEV(valeur_cherchée; table_matrice; no_index_col; [valeur_proche])"
        en="VLOOKUP(lookup_value, table_array, col_index_num, [range_lookup])"
      />
      <P>
        <Formula f="=VLOOKUP(A2,$E$2:$G$9,3,FALSE)" /> renvoie la 3e colonne de la ligne où E vaut A2.
      </P>
      <Callout type="attention">
        Sans 4e argument, la recherche est <strong>approchée</strong> (<Bool value={true} />) : sur un tableau
        non trié, elle peut renvoyer une mauvaise ligne sans aucune erreur. Pour une correspondance exacte,
        écris toujours <Bool value={false} />.
      </Callout>
    </Step>
  );
}
