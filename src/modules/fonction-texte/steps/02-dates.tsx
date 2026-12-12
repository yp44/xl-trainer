import { Callout, Formula, P, Step } from '@sdk/content';

export default function Dates() {
  return (
    <Step title="Les dates et la langue d’Excel">
      <P>
        Une date collée avec &amp; devient son numéro de série : « Livraison le 46097 ». Avec TEXTE, tu
        choisis l’affichage : <Formula f={'=TEXT(B2,"dd/mm/yyyy")'} /> donne 16/03/2026,{' '}
        <Formula f={'=TEXT(B2,"dddd")'} /> donne lundi et <Formula f={'=TEXT(B2,"mmmm yyyy")'} /> donne mars
        2026.
      </P>
      <P>
        Les codes suivent la langue d’Excel : j pour jour et a pour année en français, d (day) et y (year) en
        anglais. m reste m. Bascule les fonctions en EN pour voir la même formule avec dd/mm/yyyy.
      </P>
      <Callout type="attention">
        Dans Excel, le code est un simple texte : il n’est pas traduit si le classeur est ouvert dans un Excel
        d’une autre langue. Le simulateur, lui, le traduit pour toi.
      </Callout>
    </Step>
  );
}
