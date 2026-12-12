import { Callout, P, Step } from '@sdk/content';

export default function Plages() {
  return (
    <Step title="Les plages">
      <P>
        Une <strong>plage</strong> est un rectangle de cellules. Elle s’écrit avec deux adresses séparées par
        deux-points : la cellule en haut à gauche, puis celle en bas à droite. B2:D6 va de B2 à D6.
      </P>
      <P>
        Pour la sélectionner, clique sur B2 et glisse jusqu’à D6, ou clique sur B2 puis sur D6 en maintenant
        la touche Maj. La première cellule reste la cellule active : c’est son adresse que montre la zone Nom.
      </P>
      <Callout type="astuce">
        Nombre de cellules d’une plage : colonnes × lignes. B2:D6 compte 3 × 5 = 15 cellules.
      </Callout>
    </Step>
  );
}
