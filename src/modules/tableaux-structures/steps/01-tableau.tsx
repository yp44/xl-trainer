import { Callout, P, Step } from '@sdk/content';

export default function Tableau() {
  return (
    <Step title="Mettre sous forme de tableau">
      <P>
        Clique dans tes données, puis sur « Mettre sous forme de tableau… ». La plage proposée est la zone
        remplie autour de la cellule active ; la première ligne doit contenir les en-têtes.
      </P>
      <P>
        Le tableau prend un nom, Tableau1 au départ. Dès que la cellule active est dedans, la zone « Nom du
        tableau : » permet de le renommer, par exemple Ventes. Un nom clair rend les formules lisibles.
      </P>
      <P>Les en-têtes deviennent les noms des colonnes : ils doivent être différents et ne pas être vides.</P>
      <Callout type="excel">
        Dans Excel : Accueil, Mettre sous forme de tableau, ou Ctrl+T. Le nom se change dans l’onglet Création
        de tableau.
      </Callout>
    </Step>
  );
}
