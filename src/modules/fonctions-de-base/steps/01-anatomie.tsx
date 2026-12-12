import { Callout, Fn, Formula, P, Sep, Step } from '@sdk/content';

export default function Anatomie() {
  return (
    <Step title="Anatomie d’une fonction">
      <P>
        Une fonction est un calcul tout prêt. Elle s’écrit avec le signe =, son nom, puis ses arguments entre
        parenthèses : <Formula f="=SUM(B2:B7)" />. Ici, l’argument est une plage : de B2 à B7.
      </P>
      <P>
        Quand il y a plusieurs arguments, ils sont séparés par <Sep /> : <Formula f="=SUM(B2:B4,B6)" />.
      </P>
      <Callout type="astuce">
        Le nom des fonctions dépend de la langue d’Excel : <Fn name="SUM" /> s’écrit SOMME en français et SUM
        en anglais. Essaie le bouton FR | EN en haut de la page : les formules de cette page changent de
        langue.
      </Callout>
    </Step>
  );
}
