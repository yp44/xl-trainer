import { Callout, P, Step } from '@sdk/content';

export default function ValeurAffichage() {
  return (
    <Step title="Un format change l’affichage">
      <P>
        Un <strong>format de nombre</strong> décide de la façon dont Excel montre une valeur : avec un symbole
        monétaire, en pourcentage, en date… La valeur enregistrée, elle, ne change pas.
      </P>
      <P>
        Sélectionne les cellules, puis choisis un format dans le menu des formats de la barre d’outils :
        Standard, Nombre, Monétaire, Pourcentage, Date courte, Date longue, Heure ou Texte.
      </P>
      <Callout type="excel">
        Dans Excel, ce menu se trouve dans l’onglet Accueil, groupe Nombre. Les boutons pour ajouter ou
        retirer des décimales ne sont pas encore disponibles dans le simulateur.
      </Callout>
    </Step>
  );
}
