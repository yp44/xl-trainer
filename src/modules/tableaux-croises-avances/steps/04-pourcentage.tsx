import { CellRef, List, P, Step, Strong } from '@sdk/content';

export default function Pourcentage() {
  return (
    <Step title="La part de chaque région">
      <P>
        Un montant seul dit peu de chose : 550, est-ce beaucoup ? Le <Strong>pourcentage du total</Strong>{' '}
        répond : Nord pèse 45,83 % des ventes (550 / 1200), en <CellRef a="H3" />.
      </P>
      <P>
        Le calcul reste une somme ; seul l’affichage change. La ligne Total général montre donc 100 %. Ici,
        les deux colonnes côte à côte montrent la même somme, en montant puis en pourcentage.
      </P>
      <List
        ordered
        items={[
          'Ouvre « Champs du tableau croisé… ».',
          'Pour la valeur à transformer, choisis Afficher les valeurs : % du total général.',
        ]}
      />
    </Step>
  );
}
