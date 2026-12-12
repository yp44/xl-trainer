import { Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="À quoi sert SI ?">
      <P>
        <Fn name="IF" /> fait un test, puis renvoie une valeur si le test est vrai, une autre s’il est faux.
      </P>
      <Syntax
        fr="SI(test_logique; [valeur_si_vrai]; [valeur_si_faux])"
        en="IF(logical_test, [value_if_true], [value_if_false])"
      />
      <List
        items={[
          <>
            <Formula f='=IF(B2>=10,"Admis","Refusé")' /> : un texte selon une note ;
          </>,
          <>
            <Formula f="=IF(B2>=$F$2,0,$F$1)" /> : des frais de port offerts à partir du seuil de F2 ;
          </>,
          <>
            <Formula f="=IF(C2>B2,C2-B2,0)" /> : un calcul seulement si nécessaire.
          </>,
        ]}
      />
      <P>Les comparaisons : = &lt;&gt; &lt; &gt; &lt;= &gt;=. Elles ignorent les majuscules pour le texte.</P>
    </Step>
  );
}
