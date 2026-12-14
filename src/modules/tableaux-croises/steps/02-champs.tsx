import { Callout, List, P, Step } from '@sdk/content';

export default function Champs() {
  return (
    <Step title="Lignes, colonnes et valeurs">
      <P>Chaque champ, c’est-à-dire chaque colonne de la source, peut aller dans une zone :</P>
      <List
        items={[
          'Lignes : un élément par ligne (les régions) ;',
          'Colonnes : un élément par colonne (les produits), pour croiser deux critères ;',
          'Valeurs : le champ calculé, avec Somme ou Nombre.',
        ]}
      />
      <P>
        Somme additionne les montants ; Nombre compte les cellules non vides du champ, ici une par vente. Une
        case vide signifie qu’aucune vente ne croise cette ligne et cette colonne.
      </P>
      <Callout type="attention">
        Ce module se limite à un champ par zone, avec Somme ou Nombre ; le module suivant ajoute d’autres
        calculs, les filtres et le tri.
      </Callout>
    </Step>
  );
}
