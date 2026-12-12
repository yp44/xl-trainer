import { Bool, Callout, Err, Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function Tester() {
  return (
    <Step title="Tester le type d’une valeur">
      <Syntax fr="ESTVIDE(valeur)" en="ISBLANK(value)" />
      <Syntax fr="ESTNUM(valeur)" en="ISNUMBER(value)" />
      <Syntax fr="ESTTEXTE(valeur)" en="ISTEXT(value)" />
      <Syntax fr="ESTERREUR(valeur)" en="ISERROR(value)" />
      <Syntax fr="ESTNA(valeur)" en="ISNA(value)" />
      <P>
        Ces fonctions renvoient <Bool value={true} /> ou <Bool value={false} /> :
      </P>
      <List
        items={[
          <>
            <Fn name="ISBLANK" /> : la cellule est vide ; <Fn name="ISNUMBER" /> : c’est un nombre (une date
            aussi) ; <Fn name="ISTEXT" /> : c’est du texte.
          </>,
          <>
            <Fn name="ISERROR" /> : n’importe quelle erreur ; <Fn name="ISNA" /> : seulement <Err code="NA" />
            .
          </>,
        ]}
      />
      <P>
        On les place dans un <Fn name="IF" /> : <Formula f='=IF(ISBLANK(C2),"À saisir","")' />.
      </P>
      <Callout type="attention">
        Une cellule qui contient une formule renvoyant "" n’est pas vide : <Fn name="ISBLANK" /> renvoie{' '}
        <Bool value={false} />. Pour la traiter comme vide, teste <Formula f='=C2=""' />. Un nombre tapé comme
        texte, « 5 » importé par exemple, n’est pas reconnu par <Fn name="ISNUMBER" />.
      </Callout>
    </Step>
  );
}
