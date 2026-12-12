import { Formula, Kbd, P, Step } from '@sdk/content';

export default function SommeAuto() {
  return (
    <Step title="La somme automatique">
      <P>
        Pour additionner une colonne, sélectionne la cellule juste en dessous et clique sur <Kbd>Σ</Kbd> (ou
        appuie sur <Kbd>Alt</Kbd>+<Kbd>=</Kbd>). Excel écrit pour toi <Formula f="=SUM(B2:B7)" /> en proposant
        les nombres au-dessus.
      </P>
      <P>
        Vérifie toujours la plage proposée avant de valider avec Entrée : tu peux la corriger avec la souris.
      </P>
    </Step>
  );
}
