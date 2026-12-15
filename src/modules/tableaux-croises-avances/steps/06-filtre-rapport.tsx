import { CellRef, List, P, Step, Strong } from '@sdk/content';

export default function FiltreRapport() {
  return (
    <Step title="Ne garder qu’un produit">
      <P>
        Un champ placé en <Strong>filtre</Strong> ne détaille pas le tableau : il choisit quelles ventes sont
        comptées. Son nom s’affiche en <CellRef a="F1" /> et l’élément gardé en <CellRef a="G1" />, ici Stylo.
        Le tableau, deux lignes plus bas, ne compte plus que les stylos : 430 au lieu de 1200.
      </P>
      <List
        ordered
        items={[
          'Clique dans le tableau croisé dynamique, puis sur « Champs du tableau croisé… ».',
          'Dans « Filtres », choisis Produit, puis OK : G1 affiche (Tous).',
          'Clique sur « Filtres et tri du tableau croisé… ».',
          'Sous « Produit (filtre du rapport) », décoche (Sélectionner tout), coche Stylo, puis OK.',
        ]}
      />
      <P>Avec plusieurs produits cochés, G1 affiche (Plusieurs éléments).</P>
    </Step>
  );
}
