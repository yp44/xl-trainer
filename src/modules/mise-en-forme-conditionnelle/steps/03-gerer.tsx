import { Callout, P, Step } from '@sdk/content';

export default function Gerer() {
  return (
    <Step title="L’ordre des règles">
      <P>
        « Gérer les règles… » liste les règles de la feuille, de la plus prioritaire à la moins prioritaire.
        Une nouvelle règle se place en haut. Les flèches changent l’ordre, et Supprimer retire une règle. Dans
        Excel, choisis « Cette feuille de calcul » en haut du gestionnaire pour voir toutes les règles.
      </P>
      <P>
        Quand deux règles sont vraies pour la même cellule et donnent chacune une couleur de remplissage,
        c’est la règle placée le plus haut qui l’emporte.
      </P>
      <Callout type="astuce">
        « Effacer les règles de la feuille entière » retire toutes les règles ; les valeurs ne changent pas.
      </Callout>
      <Callout type="excel">
        Excel propose aussi des barres de données, des nuances de couleurs et des icônes. Le simulateur ne
        propose que des couleurs de remplissage et de texte.
      </Callout>
    </Step>
  );
}
