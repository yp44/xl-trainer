import { List, P, Step, Strong } from '@sdk/content';

export default function Decocher() {
  return (
    <Step title="Retirer une région du tableau">
      <P>
        On peut aussi <Strong>décocher</Strong> un élément d’un champ en lignes. Ici, la région Est est
        décochée : elle disparaît, et le Total général ne compte plus ses ventes. Il passe de 1200 à 940 (550
        + 390).
      </P>
      <P>Les ventes de la feuille ne changent pas : seul le tableau croisé les ignore.</P>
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
