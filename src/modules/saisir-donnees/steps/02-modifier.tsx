import { Kbd, List, P, Step } from '@sdk/content';

export default function Modifier() {
  return (
    <Step title="Modifier, annuler, effacer">
      <P>Taper dans une cellule remplace tout son contenu. Pour corriger sans tout retaper :</P>
      <List
        items={[
          <>
            <Kbd>F2</Kbd> ouvre la cellule, curseur à la fin ; un double-clic aussi, curseur à l’endroit
            cliqué ;
          </>,
          <>tu peux aussi modifier le contenu dans la barre de formule ;</>,
          <>
            <Kbd>Échap</Kbd> abandonne la saisie en cours ;
          </>,
          <>
            <Kbd>Suppr</Kbd> efface le contenu des cellules sélectionnées ;
          </>,
          <>
            <Kbd>Ctrl</Kbd>+<Kbd>Z</Kbd> annule la dernière action, <Kbd>Ctrl</Kbd>+<Kbd>Y</Kbd> la rétablit.
          </>,
        ]}
      />
    </Step>
  );
}
