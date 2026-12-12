import { Callout, Fn, P, Step } from '@sdk/content';

export default function Masquer() {
  return (
    <Step title="Masquer et élargir des colonnes">
      <P>
        Clic droit sur une lettre de colonne, puis « Masquer les colonnes » : la colonne disparaît de l’écran,
        les lettres sautent (B, puis D). Elle n’est pas supprimée : les formules continuent de l’utiliser et{' '}
        <Fn name="SUM" /> compte toujours ses valeurs.
      </P>
      <P>
        Pour la réafficher, sélectionne les colonnes de part et d’autre, puis « Afficher les colonnes ». Les
        lignes se masquent de la même façon.
      </P>
      <P>
        Pour élargir une colonne, fais glisser le bord droit de sa lettre, ou choisis « Largeur de colonne… ».
      </P>
      <Callout type="excel">
        Dans Excel, la largeur se règle en nombre de caractères ; ici, en pixels.
      </Callout>
    </Step>
  );
}
