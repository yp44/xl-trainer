import { Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function NbSi() {
  return (
    <Step title="Compter selon un critère">
      <P>
        <Fn name="COUNTIF" /> compte les cellules d’une plage qui remplissent un critère.
      </P>
      <Syntax fr="NB.SI(plage; critère)" en="COUNTIF(range, criteria)" />
      <List
        items={[
          <>
            Une valeur : <Formula f='=COUNTIF(B2:B9,"Paris")' />, sans distinction de majuscules.
          </>,
          <>
            Une cellule : <Formula f="=COUNTIF(B2:B9,E2)" />.
          </>,
          <>
            Un opérateur, entre guillemets : <Formula f='=COUNTIF(C2:C9,">=100")' />, ou{' '}
            <Formula f={'=COUNTIF(C2:C9,">="&E1)'} /> avec une cellule.
          </>,
          <>
            Des jokers : <Formula f='=COUNTIF(A2:A9,"T*")' /> compte ce qui commence par T.
          </>,
        ]}
      />
    </Step>
  );
}
