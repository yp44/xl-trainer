import { Fn, Formula, Num, P, Step, Syntax } from '@sdk/content';

export default function Nbcar() {
  return (
    <Step title="Compter les caractères">
      <Syntax fr="NBCAR(texte)" en="LEN(text)" />
      <P>
        <Fn name="LEN" /> compte tous les caractères : lettres, chiffres, ponctuation et{' '}
        <strong>espaces</strong>. <Formula f='=LEN("Le Mans")' /> donne <Num value={7} />.
      </P>
      <P>
        Pour un nombre, elle compte les caractères de sa valeur, pas de son affichage : une cellule qui
        affiche <Num value={12.5} /> € au format monétaire contient <Num value={12.5} />, soit{' '}
        <Num value={4} /> caractères.
      </P>
    </Step>
  );
}
