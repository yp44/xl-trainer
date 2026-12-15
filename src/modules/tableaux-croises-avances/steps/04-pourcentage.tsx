import { CellRef, List, P, Step, Strong } from '@sdk/content';

export default function Pourcentage() {
  return (
    <Step title="La part de chaque région">
      <P>
        Un montant seul dit peu de chose : 550, est-ce beaucoup ? Le <Strong>pourcentage du total</Strong>{' '}
        répond. Ici, la somme des montants est affichée en % du total général : Nord pèse 45,83 % des ventes
        (550 / 1200), en <CellRef a="G3" />.
      </P>
      <P>
        Le calcul reste une somme, seul l’affichage change. La ligne Total général affiche 100 % : c’est le
        total divisé par lui-même.
      </P>
      <List
        ordered
        items={[
          'Clique dans le tableau croisé dynamique, puis sur « Champs du tableau croisé… ».',
          'Dans le bloc Valeur 1, règle « Afficher les valeurs » sur « % du total général ».',
          'Valide avec OK.',
        ]}
      />
    </Step>
  );
}
