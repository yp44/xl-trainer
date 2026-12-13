import { Callout, CellRef, Formula, P, Step } from '@sdk/content';

export default function References() {
  return (
    <Step title="Les références structurées">
      <P>
        Dans une formule, une colonne se désigne par son nom. Ventes[Montant] est toute la colonne Montant du
        tableau Ventes, sans l’en-tête : <Formula f="=SUM(Ventes[Montant])" /> en fait le total.
      </P>
      <P>
        Dans le tableau, [@Prix] désigne la cellule de la colonne Prix sur la ligne de la formule. Tape = en{' '}
        <CellRef a="D2" />, puis clique sur <CellRef a="B2" /> : le simulateur écrit [@Qté], comme Excel.
      </P>
      <P>
        Une formule tapée dans une colonne vide du tableau remplit toute la colonne : c’est une colonne
        calculée. Modifier la formule d’une cellule modifie toute la colonne.
      </P>
      <Callout type="attention">
        Le simulateur refuse une valeur tapée dans une colonne calculée ; Excel l’accepte comme exception.
      </Callout>
    </Step>
  );
}
