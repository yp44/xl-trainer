import { CellRef, List, P, Step, Strong } from '@sdk/content';

export default function PlusieursCalculs() {
  return (
    <Step title="Plusieurs calculs côte à côte">
      <P>
        Un même champ peut être résumé de plusieurs façons. Ici, Montant apparaît deux fois : en{' '}
        <Strong>somme</Strong> (Nord : 550) et en <Strong>moyenne</Strong> (Nord : 110, soit 550 divisé par 5
        ventes). Avec la synthèse <Strong>Max</Strong>, une troisième colonne donnerait la plus grosse vente :
        200 pour Nord.
      </P>
      <P>
        Attention à la ligne Total général : sa moyenne, 100 en <CellRef a="H5" />, porte sur les 12 ventes
        (1200 / 12). Ce n’est pas la moyenne des trois régions.
      </P>
      <List
        ordered
        items={[
          'Ouvre « Champs du tableau croisé… ».',
          'Dans Valeur 2, choisis Montant, puis la synthèse Moyenne.',
          'Dans Valeur 3, choisis Montant, puis Max.',
          'Valide avec OK.',
        ]}
      />
      <P>
        Nombre compte les ventes ; Min donne la plus petite. La moyenne d’Est s’affiche avec toutes ses
        décimales (86,666…), soit 86,67 arrondi.
      </P>
    </Step>
  );
}
