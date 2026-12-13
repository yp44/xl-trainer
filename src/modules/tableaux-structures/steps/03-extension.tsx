import { Callout, Formula, P, Step } from '@sdk/content';

export default function Extension() {
  return (
    <Step title="Un tableau qui grandit">
      <P>
        Tape une valeur juste sous la dernière ligne : le tableau s’agrandit d’une ligne et la colonne
        calculée remplit la nouvelle cellule. Une saisie juste à droite ajoute une colonne.
      </P>
      <P>
        Les formules qui utilisent le tableau suivent : <Formula f="=SUM(Ventes[Montant])" /> compte la
        nouvelle ligne sans que tu la modifies. Avec <Formula f="=SUM(D2:D7)" />, il aurait fallu corriger la
        plage.
      </P>
      <P>
        Une référence structurée ne contient pas d’adresse : copiée et collée ailleurs, elle désigne toujours
        la même colonne.
      </P>
      <Callout type="attention">
        Le simulateur ne propose ni ligne de total ni boutons de filtre. Il refuse de copier, trier ou
        recopier les cellules d’un tableau, et d’insérer ou supprimer des lignes sur sa feuille.
      </Callout>
    </Step>
  );
}
