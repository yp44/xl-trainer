import { Callout, Formula, P, Step } from '@sdk/content';

export default function AutreFeuille() {
  return (
    <Step title="Lire une autre feuille">
      <P>
        Pour utiliser une cellule d’une autre feuille, écris le nom de la feuille, un point d’exclamation,
        puis la cellule : <Formula f="=Janvier!B5" /> lit le total de la feuille Janvier.
      </P>
      <P>
        Une synthèse additionne ainsi plusieurs feuilles : <Formula f="=Janvier!B5+Février!B5+Mars!B5" />. Si
        une vente change en janvier, le bilan se met à jour.
      </P>
      <Callout type="attention">
        Quand le nom de la feuille contient une espace ou un autre caractère spécial (tiret…), ou commence par
        un chiffre, il s’écrit entre apostrophes : <Formula f="='Ventes 2026'!B3" />.
      </Callout>
      <Callout type="excel">
        Dans Excel, tu peux aussi cliquer sur l’onglet puis sur la cellule pendant la saisie. Ici, tape la
        référence.
      </Callout>
    </Step>
  );
}
