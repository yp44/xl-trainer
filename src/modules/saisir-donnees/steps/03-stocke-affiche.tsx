import { Callout, Num, P, Step } from '@sdk/content';

export default function StockeAffiche() {
  return (
    <Step title="Ce qui est stocké, ce qui est affiché">
      <P>
        La cellule montre une valeur <strong>affichée</strong>, la barre de formule la valeur{' '}
        <strong>stockée</strong>. Dans la feuille ci-contre, A2 affiche <Num value={3.14} /> mais contient{' '}
        <Num value={3.14159} /> : les calculs utilisent toujours la valeur stockée.
      </P>
      <P>
        Un code postal comme 06000 tapé tel quel devient le nombre 6000 : Excel retire le zéro inutile. Pour
        garder le texte exact, commence la saisie par une apostrophe. Elle ne s’affiche pas dans la cellule.
      </P>
      <Callout type="astuce">
        Clique sur A2 et B2 dans la feuille pour comparer cellule et barre de formule.
      </Callout>
    </Step>
  );
}
