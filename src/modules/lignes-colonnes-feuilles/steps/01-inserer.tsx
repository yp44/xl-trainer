import { Callout, Err, Formula, P, Step } from '@sdk/content';

export default function Inserer() {
  return (
    <Step title="Insérer et supprimer des lignes">
      <P>
        Fais un clic droit sur un numéro de ligne, puis choisis « Insérer » : une ligne vide apparaît
        au-dessus. Sélectionne plusieurs lignes pour en insérer autant. Les colonnes fonctionnent de la même
        façon, à gauche de la sélection.
      </P>
      <P>
        Les formules suivent les cellules qui bougent. Une ligne insérée au milieu de{' '}
        <Formula f="=SUM(B2:B5)" /> agrandit la plage : <Formula f="=SUM(B2:B6)" />.
      </P>
      <Callout type="attention">
        Supprimer une ligne efface ses cellules. Une formule qui visait directement l’une d’elles affiche{' '}
        <Err code="REF" /> ; une plage, elle, rétrécit.
      </Callout>
      <Callout type="excel">
        Dans Excel, un nombre saisi dans une ligne insérée juste sous une plage peut étendre la formule
        automatiquement. Le simulateur ne le fait pas : il te prévient.
      </Callout>
    </Step>
  );
}
