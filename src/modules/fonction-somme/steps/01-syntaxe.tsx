import { Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="À quoi sert SOMME ?">
      <P>
        <Fn name="SUM" /> additionne tous les nombres qu’on lui donne : des plages, des cellules ou des
        nombres.
      </P>
      <Syntax fr="SOMME(nombre1; [nombre2]; …)" en="SUM(number1, [number2], …)" />
      <P>Chaque argument peut être une plage, une cellule ou un nombre ; jusqu’à 255 arguments.</P>
      <List
        items={[
          <>
            <Formula f="=SUM(B2:B6)" /> : le total d’une colonne ;
          </>,
          <>
            <Formula f="=SUM(B2:B6,D2:D6)" /> : deux plages à la fois ;
          </>,
          <>
            <Formula f="=SUM(B2:B6)+10" /> : un total auquel on ajoute un forfait.
          </>,
        ]}
      />
    </Step>
  );
}
