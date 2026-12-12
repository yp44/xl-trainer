import { Fn, Formula, List, Num, P, Step, Syntax } from '@sdk/content';

export default function Arrondi() {
  return (
    <Step title="Trois façons d’arrondir">
      <Syntax fr="ARRONDI(nombre; no_chiffres)" en="ROUND(number, num_digits)" />
      <P>
        <Fn name="ROUNDUP" /> et <Fn name="ROUNDDOWN" /> ont la même syntaxe :
      </P>
      <List
        items={[
          <>
            <Fn name="ROUND" /> : au plus proche ; un 5 arrondit en s’éloignant de zéro.
          </>,
          <>
            <Fn name="ROUNDUP" /> : toujours en s’éloignant de zéro.
          </>,
          <>
            <Fn name="ROUNDDOWN" /> : toujours vers zéro.
          </>,
        ]}
      />
      <P>
        Le 2e argument est le nombre de décimales : <Num value={2} /> pour les centimes, <Num value={0} />{' '}
        pour l’unité, <Num value={-2} /> pour la centaine. <Formula f="=ROUND(1234.567,-2)" /> donne{' '}
        <Num value={1200} />.
      </P>
      <P>
        <Formula f="=ROUNDUP(2.01,0)" /> donne <Num value={3} /> ; <Formula f="=ROUNDDOWN(2.99,0)" /> donne{' '}
        <Num value={2} />.
      </P>
    </Step>
  );
}
