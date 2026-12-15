import { Callout, CellRef, List, P, Step, Strong } from '@sdk/content';

export default function FiltreRapport() {
  return (
    <Step title="Ne garder qu’un produit">
      <P>
        Un champ placé en <Strong>filtre</Strong> ne crée ni ligne ni colonne : il choisit les ventes
        comptées. Ici, le filtre Produit en <CellRef a="F1" /> garde Stylo, en <CellRef a="G1" /> : le tableau
        ne compte que les stylos (430 au total au lieu de 1200).
      </P>
      <P>Le filtre s’affiche au-dessus, suivi d’une ligne vide : le tableau descend de deux lignes.</P>
      <List
        ordered
        items={[
          'Champs du tableau croisé… : Filtres, Produit. La cellule affiche (Tous).',
          'Filtres et tri du tableau croisé… : décoche tout sauf Stylo.',
        ]}
      />
      <Callout type="astuce">
        Avec plusieurs produits cochés, la cellule affiche (Plusieurs éléments).
      </Callout>
    </Step>
  );
}
