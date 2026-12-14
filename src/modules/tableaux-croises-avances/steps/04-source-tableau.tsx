import { Callout, P, Step } from '@sdk/content';

export default function SourceTableau() {
  return (
    <Step title="Partir d’un tableau">
      <P>
        Une plage source est fixe : une vente ajoutée dessous n’est pas lue. Si la source est un tableau
        (Mettre sous forme de tableau), le tableau croisé dynamique la désigne par son nom, Ventes.
      </P>
      <P>
        Le tableau s’agrandit quand on tape une ligne juste dessous ; l’actualisation relit alors toutes ses
        lignes. Clique dans le tableau avant « Tableau croisé dynamique… » : son nom est proposé.
      </P>
      <Callout type="excel">
        Renommer le tableau ne casse rien : le tableau croisé dynamique suit le nouveau nom.
      </Callout>
    </Step>
  );
}
