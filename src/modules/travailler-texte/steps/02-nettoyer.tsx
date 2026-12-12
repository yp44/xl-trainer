import { Callout, Fn, Formula, P, Step } from '@sdk/content';

export default function Nettoyer() {
  return (
    <Step title="Nettoyer et chercher">
      <P>
        <Fn name="TRIM" /> supprime les espaces au début et à la fin, et ne garde qu’un espace entre les mots.{' '}
        <Fn name="UPPER" />, <Fn name="LOWER" /> et <Fn name="PROPER" /> changent la casse : majuscules,
        minuscules, ou majuscule au début de chaque mot.
      </P>
      <P>
        <Fn name="FIND" /> donne la position d’un texte dans un autre : <Formula f='=FIND("@",A1)' />.{' '}
        <Fn name="SEARCH" /> fait de même sans tenir compte des majuscules. <Fn name="SUBSTITUTE" /> remplace
        un texte par un autre.
      </P>
      <Callout type="astuce">
        On combine souvent ces fonctions : <Formula f="=PROPER(TRIM(A1))" /> nettoie un nom en une formule.
      </Callout>
    </Step>
  );
}
