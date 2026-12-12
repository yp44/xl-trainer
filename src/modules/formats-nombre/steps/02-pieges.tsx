import { Callout, Num, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Pourcentages, arrondis et texte">
      <P>
        Une cellule qui affiche 13 % contient <Num value={0.13} />. Si tu tapes 20 dans une cellule au format
        Standard puis que tu appliques le format Pourcentage, elle affiche 2000 %. Applique le format{' '}
        <strong>avant</strong> de taper 20, ou tape directement 20 %.
      </P>
      <P>
        Le format Nombre arrondit l’affichage, pas la valeur : les calculs utilisent toujours le nombre
        complet.
      </P>
      <Callout type="astuce">
        Le format Texte, appliqué avant la saisie, garde tout tel quel : le zéro d’un numéro de téléphone,
        mais aussi une formule, qui n’est alors plus calculée.
      </Callout>
    </Step>
  );
}
