import { Callout, P, Step } from '@sdk/content';

export default function Trier() {
  return (
    <Step title="Trier un tableau">
      <P>
        Clique sur <strong>une seule cellule</strong> du tableau, puis sur le bouton Trier. Excel sélectionne
        tout le tableau, reconnaît la ligne d’en-tête et garde chaque ligne entière : le vendeur reste à côté
        de son montant.
      </P>
      <P>
        Choisis la colonne et l’ordre : croissant (A à Z, du plus petit au plus grand) ou décroissant. Ajoute
        un second niveau pour départager les égalités, par exemple la région puis le vendeur.
      </P>
      <Callout type="attention">
        Si tu sélectionnes une seule colonne d’un tableau, Excel propose d’étendre la sélection. Refuser
        trierait cette colonne seule et mélangerait les données. Le simulateur refuse ce tri partiel.
      </Callout>
    </Step>
  );
}
