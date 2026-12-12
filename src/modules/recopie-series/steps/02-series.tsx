import { Kbd, List, P, Step } from '@sdk/content';

export default function Series() {
  return (
    <Step title="Créer des séries">
      <P>La poignée sait aussi prolonger des suites :</P>
      <List
        items={[
          <>deux nombres sélectionnés (5 et 10) donnent le pas : 15, 20, 25… ;</>,
          <>
            un seul nombre est copié tel quel ; avec <Kbd>Ctrl</Kbd> pendant la recopie, il augmente de 1 ;
          </>,
          <>une date avance d’un jour à chaque cellule ;</>,
          <>
            les jours (lundi, mardi…) et les mois (janvier, février…) se suivent, dans la langue d’Excel :
            Monday, January… avec les fonctions en anglais ;
          </>,
          <>un texte terminé par un nombre (Semaine 1) donne Semaine 2, Semaine 3…</>,
        ]}
      />
    </Step>
  );
}
