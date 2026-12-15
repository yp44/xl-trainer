import { CellRef, List, P, Step, Strong } from '@sdk/content';

export default function Rappel() {
  return (
    <Step title="Ce que tu vas apprendre">
      <P>
        Les ventes de <CellRef a="A1:D13" /> sont les mêmes que dans le module précédent : 12 ventes, avec la
        région, le vendeur, le produit et le montant. Le tableau croisé dynamique de <CellRef a="F1" /> donne
        déjà le total par région.
      </P>
      <P>Dans ce module, tu vas le faire parler davantage :</P>
      <List
        items={[
          <>
            <Strong>détailler</Strong> chaque région par ses vendeurs ;
          </>,
          <>
            <Strong>calculer</Strong> autre chose qu’une somme : une moyenne, la plus grosse vente ;
          </>,
          <>
            <Strong>comparer</Strong> avec des pourcentages et un classement ;
          </>,
          <>
            <Strong>filtrer</Strong> pour ne garder qu’une partie des ventes ;
          </>,
          <>
            <Strong>partir d’un tableau</Strong> pour que les nouvelles ventes soient comptées.
          </>,
        ]}
      />
      <P>Chaque notion se règle dans une fenêtre, sans écrire de formule.</P>
    </Step>
  );
}
