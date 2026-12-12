import { Fn, Formula, P, Step } from '@sdk/content';

export default function NbSi() {
  return (
    <Step title="Compter sous condition">
      <P>
        <Fn name="COUNTIF" /> compte les cellules d’une plage qui respectent un <strong>critère</strong> :{' '}
        <Formula f='=COUNTIF(A2:A13,"Nord")' /> compte les ventes de la région Nord.
      </P>
      <P>
        Le critère s’écrit entre guillemets. Il peut contenir un opérateur : <Formula f='">1500"' />{' '}
        (supérieur à 1 500), <Formula f='"<>Nord"' /> (différent de Nord). Les majuscules ne comptent pas.
      </P>
    </Step>
  );
}
