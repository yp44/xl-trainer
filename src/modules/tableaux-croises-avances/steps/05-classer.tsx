import { List, P, Step, Strong } from '@sdk/content';

export default function Classer() {
  return (
    <Step title="Classer du plus grand au plus petit">
      <P>
        Par défaut, les vendeurs sont rangés par ordre alphabétique : Alice, Bruno, Chloé… Pour savoir qui
        vend le plus, on les <Strong>trie par leur montant</Strong>, du plus grand au plus petit. C’est le
        classement affiché ici : Alice 280, David 270, Chloé 260, Bruno 230, Emma 160.
      </P>
      <List
        ordered
        items={[
          'Clique dans le tableau croisé dynamique.',
          'Clique sur « Filtres et tri du tableau croisé… ».',
          'Dans « Trier Vendeur », choisis « Décroissant par Somme de Montant ».',
          'Valide avec OK.',
        ]}
      />
      <P>Avec deux champs en lignes, les vendeurs sont classés à l’intérieur de chaque région.</P>
    </Step>
  );
}
