import { Callout, Err, P, Step } from '@sdk/content';

export default function Propagation() {
  return (
    <Step title="Erreurs en cascade et références circulaires">
      <P>
        Une erreur se <strong>propage</strong> : une formule qui utilise une cellule en erreur affiche la même
        erreur. Remonte donc toujours à la première cellule en erreur, celle qui cause les autres.
      </P>
      <P>
        Une formule qui utilise sa propre cellule, comme un total qui s’inclut lui-même, crée une{' '}
        <strong>référence circulaire</strong>. Excel affiche un avertissement et la cellule montre 0.
      </P>
      <Callout type="excel">
        Une suite de dièses <code>####</code> n’est pas une erreur comme <Err code="DIV0" /> : la colonne est
        trop étroite pour afficher le nombre ou la date. Élargis la colonne. Le simulateur n’affiche pas les
        dièses.
      </Callout>
    </Step>
  );
}
