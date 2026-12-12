import { Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function TrierUnique() {
  return (
    <Step title="TRIER, TRIERPAR, UNIQUE">
      <Syntax
        fr="TRIER(tableau; [index_tri]; [ordre_tri]; [par_col])"
        en="SORT(array, [sort_index], [sort_order], [by_col])"
      />
      <Syntax
        fr="TRIERPAR(tableau; par_tableau1; [ordre_tri1]; …)"
        en="SORTBY(array, by_array1, [sort_order1], …)"
      />
      <Syntax
        fr="UNIQUE(tableau; [par_col]; [exactement_une_fois])"
        en="UNIQUE(array, [by_col], [exactly_once])"
      />
      <List
        items={[
          <>
            <Fn name="SORT" /> trie selon une colonne du résultat ; par défaut, la 1re, en ordre croissant.
          </>,
          <>
            <Fn name="SORTBY" /> trie selon une autre plage, même absente du résultat :{' '}
            <Formula f="=SORTBY(A2:A11,D2:D11,-1)" /> classe les vendeurs par montant.
          </>,
          <>
            <Fn name="UNIQUE" /> retire les doublons ; avec <Formula f="=UNIQUE(B2:B11,,TRUE)" />, elle ne
            garde que les valeurs présentes une seule fois.
          </>,
        ]}
      />
      <P>
        Elles s’imbriquent : <Formula f="=SORT(UNIQUE(B2:B11))" /> donne la liste triée des régions.
      </P>
    </Step>
  );
}
