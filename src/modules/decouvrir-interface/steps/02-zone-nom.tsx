import { Formula, Kbd, P, Step } from '@sdk/content';

export default function ZoneNomEtBarre() {
  return (
    <Step title="La zone Nom et la barre de formule">
      <P>
        Au-dessus de la grille, la <strong>zone Nom</strong> affiche l’adresse de la cellule active. Tape une
        adresse dedans, puis <Kbd>Entrée</Kbd> : Excel sélectionne cette cellule, même très loin.
      </P>
      <P>
        À sa droite, la <strong>barre de formule</strong> montre le contenu réel de la cellule active. Si la
        cellule contient une formule comme <Formula f="=A2*3" />, la cellule affiche le résultat et la barre
        montre la formule.
      </P>
      <P>Une feuille compte 16 384 colonnes, de A à XFD, et 1 048 576 lignes.</P>
    </Step>
  );
}
