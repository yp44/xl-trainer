import { Callout, P, Step } from '@sdk/content';

export default function AfficherTrier() {
  return (
    <Step title="Pourcentages et classement">
      <P>
        « Afficher les valeurs : % du total général » divise chaque valeur par le total général : on lit
        directement la part de chaque région. Le calcul reste une somme, et le total général affiche 100 %.
      </P>
      <P>
        Les éléments sont triés de A à Z. Pour un classement, trie un champ par ses valeurs, du plus grand au
        plus petit. Avec deux champs en lignes, le second se trie à l’intérieur de chaque groupe.
      </P>
      <Callout type="excel">
        Paramètres des champs de valeurs, onglet Afficher les valeurs ; le tri se fait par le bouton de filtre
        d’Étiquettes de lignes, Autres options de tri.
      </Callout>
    </Step>
  );
}
