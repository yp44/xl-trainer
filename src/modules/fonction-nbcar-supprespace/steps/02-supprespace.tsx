import { Callout, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Supprespace() {
  return (
    <Step title="Nettoyer les espaces">
      <Syntax fr="SUPPRESPACE(texte)" en="TRIM(text)" />
      <P>
        <Fn name="TRIM" /> supprime les espaces au début et à la fin, et réduit chaque suite d’espaces à
        l’intérieur à un seul espace : « ␣␣Jean␣␣␣Dupont␣ » devient « Jean Dupont ».
      </P>
      <P>
        Des espaces cachés font échouer les recherches et les comparaisons : « Dupont␣ » n’est pas égal à «
        Dupont ». <Formula f="=LEN(A2)-LEN(TRIM(A2))" /> compte les espaces en trop.
      </P>
      <Callout type="attention">
        L’espace insécable, fréquent dans les données copiées depuis le web, n’est pas supprimé par{' '}
        <Fn name="TRIM" />.
      </Callout>
    </Step>
  );
}
