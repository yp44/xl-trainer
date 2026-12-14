import { Callout, List, P, Step, Strong } from '@sdk/content';

export default function Types() {
  return (
    <Step title="Choisir le bon type">
      <P>Le type dépend de la question que pose le graphique :</P>
      <List
        items={[
          <>
            <Strong>Histogramme</Strong> : comparer des catégories (des mois, des régions).
          </>,
          <>
            <Strong>Barres</Strong> : la même chose couchée, utile quand les noms sont longs.
          </>,
          <>
            <Strong>Courbes</Strong> : suivre une évolution dans le temps.
          </>,
          <>
            <Strong>Secteurs</Strong> : montrer les parts d’un total, avec peu de catégories.
          </>,
          <>
            <Strong>Nuage de points</Strong> : voir si deux mesures vont ensemble.
          </>,
        ]}
      />
      <P>
        Les aperçus à côté sont simplifiés : ils montrent l’allure de chaque type, pas le rendu exact d’Excel.
      </P>
      <Callout type="excel">
        Insertion, Graphiques recommandés : Excel propose des types adaptés à ta sélection.
      </Callout>
    </Step>
  );
}
