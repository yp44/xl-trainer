import { Callout, P, Step } from '@sdk/content';

export default function Ecran() {
  return (
    <Step title="L’écran du tableur">
      <P>
        Un fichier Excel s’appelle un <strong>classeur</strong>. Il contient des <strong>feuilles</strong>,
        comme celle ci-contre : une grille de colonnes, repérées par des lettres (A, B, C…), et de lignes,
        repérées par des numéros (1, 2, 3…).
      </P>
      <P>
        Chaque case est une <strong>cellule</strong>. Son <strong>adresse</strong> est la lettre de sa colonne
        suivie du numéro de sa ligne : la cellule de la colonne B et de la ligne 3 s’appelle B3.
      </P>
      <Callout type="astuce">
        Clique sur une cellule de la feuille : elle est entourée, c’est la <strong>cellule active</strong>.
      </Callout>
    </Step>
  );
}
