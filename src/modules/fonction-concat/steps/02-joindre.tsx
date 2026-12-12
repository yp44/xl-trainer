import { Bool, Callout, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Joindre() {
  return (
    <Step title="Un séparateur entre chaque valeur">
      <P>
        <Fn name="TEXTJOIN" /> place un séparateur entre les valeurs, et peut ignorer les cellules vides.
      </P>
      <Syntax
        fr="JOINDRE.TEXTE(délimiteur; ignorer_vide; texte1; [texte2]; …)"
        en="TEXTJOIN(delimiter, ignore_empty, text1, [text2], …)"
      />
      <P>
        <Formula f={'=TEXTJOIN(", ",TRUE,B2:E2)'} /> donne « Excel, Word » si seules deux cellules sont
        remplies. Avec <Bool value={false} />, les vides gardent leur séparateur : « Excel, , Word, ».
      </P>
      <Callout type="attention">
        Un nombre collé à du texte perd son format : un prix affiché 12,50 € devient « 12,5 », et une date
        devient son numéro de série.
      </Callout>
    </Step>
  );
}
