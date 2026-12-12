import { Callout, P, Step } from '@sdk/content';

export default function Messages() {
  return (
    <Step title="Messages de saisie et d’erreur">
      <P>
        L’onglet « Message de saisie » affiche une bulle quand la cellule est sélectionnée : sélectionne E3
        pour voir celle de la date de rendu. L’onglet « Alerte d’erreur » remplace le message affiché quand
        une saisie est refusée, par exemple « La note doit être comprise entre 0 et 20 ».
      </P>
      <P>
        Avec le style Arrêt, la saisie refusée n’est jamais enregistrée. Le simulateur ne propose que ce
        style.
      </P>
      <Callout type="attention">
        Un copier-coller ordinaire colle aussi la validation de la cellule copiée : coller une cellule sans
        règle sur C3 supprime sa liste. Pour garder la règle, colle les valeurs seules.
      </Callout>
    </Step>
  );
}
