import { Bool, Callout, Fn, Formula, P, Step } from '@sdk/content';

export default function RechercheV() {
  return (
    <Step title="RECHERCHEV, l’ancienne méthode">
      <P>
        <Fn name="VLOOKUP" /> est encore partout. Elle cherche dans la <strong>première colonne</strong> d’une
        table et renvoie la colonne dont tu donnes le numéro : <Formula f="=VLOOKUP(F2,A2:C9,3,FALSE)" />.
      </P>
      <Callout type="attention">
        Le 4e argument vaut <Bool value /> par défaut : recherche approximative. Sur une liste non triée, la
        fonction peut alors renvoyer la ligne d’un autre produit, sans erreur. Écris toujours <Bool /> pour
        une recherche exacte.
      </Callout>
    </Step>
  );
}
