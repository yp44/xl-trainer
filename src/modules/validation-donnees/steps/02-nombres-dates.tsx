import { Callout, Num, P, Step } from '@sdk/content';

export default function NombresDates() {
  return (
    <Step title="Limiter les nombres et les dates">
      <P>
        Dans « Autoriser », Nombre entier, Décimal et Date limitent la saisie à une plage de valeurs. Choisis
        la condition dans « Données » (comprise entre, supérieure à…) puis les bornes. Ici, B2:B9 accepte une
        note décimale comprise entre <Num value={0} /> et <Num value={20} />, bornes comprises.
      </P>
      <P>
        Une borne peut être une formule, comme =AUJOURDHUI() pour une date. Le texte est refusé, et « Nombre
        entier » refuse <Num value={12.5} />.
      </P>
      <Callout type="attention">
        La règle vérifie seulement les nouvelles saisies : une valeur déjà présente dans la cellule n’est pas
        contrôlée quand tu ajoutes la règle.
      </Callout>
    </Step>
  );
}
