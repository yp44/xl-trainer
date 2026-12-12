import { Callout, Fn, Formula, List, Step, Syntax } from '@sdk/content';

export default function Casse() {
  return (
    <Step title="Changer la casse">
      <Syntax fr="MAJUSCULE(texte)" en="UPPER(text)" />
      <Syntax fr="MINUSCULE(texte)" en="LOWER(text)" />
      <Syntax fr="NOMPROPRE(texte)" en="PROPER(text)" />
      <List
        items={[
          <>
            <Formula f='=UPPER("dupont")' /> donne « DUPONT », accents compris : « été » devient « ÉTÉ ».
          </>,
          <>
            <Formula f='=LOWER("ÉCOLE")' /> donne « école ».
          </>,
          <>
            <Formula f='=PROPER("jean-paul durand")' /> donne « Jean-Paul Durand ».
          </>,
        ]}
      />
      <Callout type="attention">
        <Fn name="PROPER" /> met une majuscule après tout caractère qui n’est pas une lettre : « l’arbre »
        devient « L’Arbre », et « 2b » devient « 2B ». Relis le résultat.
      </Callout>
    </Step>
  );
}
