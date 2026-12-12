import { Callout, Formula, Kbd, P, Step } from '@sdk/content';

export default function Poignee() {
  return (
    <Step title="La poignée de recopie">
      <P>
        Sélectionne une cellule : un petit carré apparaît dans son coin en bas à droite. C’est la{' '}
        <strong>poignée de recopie</strong>. Fais-la glisser vers le bas ou vers la droite pour recopier le
        contenu.
      </P>
      <P>
        Une formule recopiée garde la même logique, mais ses références se décalent : D2 contient{' '}
        <Formula f="=B2*C2" />, la recopie écrit <Formula f="=B3*C3" /> en D3, <Formula f="=B4*C4" /> en D4…
      </P>
      <Callout type="astuce">
        Un double-clic sur la poignée recopie jusqu’à la fin des données de la colonne voisine.{' '}
        <Kbd>Ctrl</Kbd>+<Kbd>C</Kbd> puis <Kbd>Ctrl</Kbd>+<Kbd>V</Kbd> décale aussi les références.
      </Callout>
    </Step>
  );
}
