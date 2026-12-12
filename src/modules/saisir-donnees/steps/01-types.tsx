import { Callout, DateValue, Kbd, Num, P, Step } from '@sdk/content';

export default function Types() {
  return (
    <Step title="Texte, nombres et dates">
      <P>
        Tape une valeur puis <Kbd>Entrée</Kbd> (ou <Kbd>Tab</Kbd> pour aller à droite). Excel reconnaît trois
        grands types : du <strong>texte</strong>, des <strong>nombres</strong> comme <Num value={12.5} /> ou
        15 %, et des <strong>dates</strong> comme <DateValue iso="2026-03-12" />.
      </P>
      <P>
        Par défaut, le texte s’aligne à gauche, les nombres et les dates à droite. Une date est en réalité un
        numéro de série : le 1er janvier 1900 vaut 1, le 2 janvier 1900 vaut 2, et ainsi de suite.
      </P>
      <Callout type="attention">
        Le séparateur décimal suit la langue choisie en haut de la page : une virgule en français, un point en
        anglais. Avec le mauvais séparateur, Excel enregistre un texte, ou un tout autre nombre.
      </Callout>
    </Step>
  );
}
