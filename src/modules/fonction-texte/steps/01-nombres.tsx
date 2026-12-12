import { Callout, Formula, P, Step, Syntax } from '@sdk/content';

export default function Nombres() {
  return (
    <Step title="Un nombre mis en forme dans un texte">
      <P>
        Avec &amp;, un nombre perd son format : si B2 affiche 12,50 €, <Formula f={'="Prix : "&B2'} /> donne «
        Prix : 12,5 ». TEXTE convertit le nombre en texte avec le format de ton choix.
      </P>
      <Syntax fr="TEXTE(valeur; format_texte)" en="TEXT(value, format_text)" />
      <P>
        <Formula f={'="Prix : "&TEXT(B2,"0.00")&" €"'} /> donne « Prix : 12,50 € ». Dans le code, 0 affiche
        toujours un chiffre, # seulement s’il est utile, la virgule (le point en anglais) place les décimales
        et % multiplie par 100.
      </P>
      <Callout type="attention">
        Le résultat est un texte : il s’aligne à gauche, et SOMME l’ignore. Garde le nombre d’origine pour
        calculer.
      </Callout>
    </Step>
  );
}
