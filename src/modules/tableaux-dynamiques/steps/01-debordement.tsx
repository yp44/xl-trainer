import { Callout, Err, Fn, Formula, P, Step } from '@sdk/content';

export default function Debordement() {
  return (
    <Step title="Une formule, plusieurs cellules">
      <P>
        Certaines formules renvoient plusieurs valeurs. Excel les écrit dans les cellules voisines : on dit
        que le résultat <strong>déborde</strong>. <Formula f="=UNIQUE(B2:B11)" /> en F2 remplit F2, F3, F4…
        avec chaque région une seule fois.
      </P>
      <P>
        Seule F2, la cellule d’ancrage, contient la formule. Les autres cellules l’affichent en gris dans la
        barre de formule et ne se modifient pas une par une.
      </P>
      <P>
        <Fn name="FILTER" /> garde les lignes qui remplissent une condition, <Fn name="SORT" /> trie une plage
        et <Fn name="SEQUENCE" /> crée une suite de nombres.
      </P>
      <Callout type="attention">
        Si une cellule de la zone de débordement n’est pas vide, la formule affiche <Err code="SPILL" />. Vide
        la cellule qui gêne.
      </Callout>
    </Step>
  );
}
