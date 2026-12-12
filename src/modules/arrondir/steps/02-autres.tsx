import { Fn, Formula, List, Num, P, Step } from '@sdk/content';

export default function Autres() {
  return (
    <Step title="Vers le haut, vers le bas, au multiple">
      <List
        items={[
          <>
            <Fn name="ROUNDUP" /> arrondit toujours en s’éloignant de zéro : <Formula f="=ROUNDUP(10.1,0)" />{' '}
            donne <Num value={11} />.
          </>,
          <>
            <Fn name="ROUNDDOWN" /> arrondit toujours vers zéro : <Formula f="=ROUNDDOWN(10.9,0)" /> donne{' '}
            <Num value={10} />.
          </>,
          <>
            <Fn name="INT" /> renvoie l’entier inférieur : <Formula f="=INT(-2.5)" /> donne <Num value={-3} />
            .
          </>,
          <>
            <Fn name="MROUND" /> arrondit au multiple le plus proche : <Formula f="=MROUND(23,5)" /> donne{' '}
            <Num value={25} />.
          </>,
        ]}
      />
      <P>
        Pour un nombre positif, <Fn name="INT" /> et <Fn name="ROUNDDOWN" /> à 0 décimale donnent le même
        résultat. Pour un nombre négatif, non.
      </P>
    </Step>
  );
}
