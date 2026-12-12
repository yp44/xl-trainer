import { Fn, List, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="Trois façons de compter">
      <List
        items={[
          <>
            <Fn name="COUNT" /> compte les cellules qui contiennent un <strong>nombre</strong> (les dates en
            sont) ;
          </>,
          <>
            <Fn name="COUNTA" /> compte les cellules <strong>non vides</strong>, quel que soit leur contenu ;
          </>,
          <>
            <Fn name="COUNTBLANK" /> compte les cellules <strong>vides</strong> d’une plage.
          </>,
        ]}
      />
      <Syntax fr="NB(valeur1; [valeur2]; …)" en="COUNT(value1, [value2], …)" />
      <Syntax fr="NBVAL(valeur1; [valeur2]; …)" en="COUNTA(value1, [value2], …)" />
      <Syntax fr="NB.VIDE(plage)" en="COUNTBLANK(range)" />
      <P>
        Pour une liste de notes avec des « absent » : <Fn name="COUNT" /> compte les notes,{' '}
        <Fn name="COUNTA" /> les élèves inscrits.
      </P>
    </Step>
  );
}
