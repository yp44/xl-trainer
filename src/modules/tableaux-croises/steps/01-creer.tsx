import { Callout, P, Step } from '@sdk/content';

export default function Creer() {
  return (
    <Step title="Résumer une liste en quelques clics">
      <P>
        Un tableau croisé dynamique résume une liste : chaque région une seule fois, avec la somme de ses
        ventes. Pas de formule à écrire, et les éléments sont triés de A à Z.
      </P>
      <P>
        Clique dans les données, puis sur « Tableau croisé dynamique… ». Vérifie la plage (avec les en-têtes)
        et indique une cellule vide comme emplacement. Choisis ensuite les champs : Région en lignes, Montant
        en valeurs.
      </P>
      <P>La dernière ligne, Total général, fait le même calcul sur toutes les ventes.</P>
      <Callout type="excel">
        Insertion, Tableau croisé dynamique. Excel propose par défaut une nouvelle feuille ; le simulateur
        place le tableau sur la feuille active. Les champs se choisissent dans un volet, par cases à cocher ou
        en les faisant glisser.
      </Callout>
    </Step>
  );
}
