import { Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="À quoi sert MOYENNE ?">
      <P>
        <Fn name="AVERAGE" /> calcule la moyenne arithmétique : la somme des nombres divisée par leur nombre.
      </P>
      <Syntax fr="MOYENNE(nombre1; [nombre2]; …)" en="AVERAGE(number1, [number2], …)" />
      <List
        items={[
          <>
            <Formula f="=AVERAGE(B2:B9)" /> : la moyenne d’une colonne de notes ;
          </>,
          <>
            <Formula f="=AVERAGE(B2:D2)" /> : la moyenne d’un élève sur trois contrôles ;
          </>,
          <>
            <Formula f="=AVERAGE(B2:B9,12)" /> : une plage et un nombre à la fois.
          </>,
        ]}
      />
    </Step>
  );
}
