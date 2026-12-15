import { List, P, Step, Strong } from '@sdk/content';

export default function Decocher() {
  return (
    <Step title="Retirer une région du tableau">
      <P>
        On peut aussi <Strong>décocher</Strong> un élément d’un champ en lignes. Ici, la région Est est
        décochée : elle disparaît, et le Total général passe de 1200 à 940 (550 + 390).
      </P>
      <P>
        Différence avec le filtre : la région reste en lignes, tu choisis seulement lesquelles afficher. Dans
        les deux cas, les totaux ne comptent que ce qui reste, et les ventes de la feuille ne changent pas.
      </P>
      <List
        ordered
        items={[
          'Clique dans le tableau croisé dynamique, puis sur « Filtres et tri du tableau croisé… ».',
          'Dans la liste Région, décoche Est.',
          'Valide avec OK.',
        ]}
      />
    </Step>
  );
}
