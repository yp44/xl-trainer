import { Bool, Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function SiConditions() {
  return (
    <Step title="Plusieurs tests, dans l’ordre">
      <P>
        <Fn name="IFS" /> teste les conditions une par une et renvoie la valeur de la{' '}
        <strong>première</strong> condition vraie. Les suivantes ne sont pas regardées.
      </P>
      <Syntax
        fr="SI.CONDITIONS(test_logique1; valeur_si_vrai1; [test_logique2; valeur_si_vrai2]; …)"
        en="IFS(logical_test1, value_if_true1, [logical_test2, value_if_true2], …)"
      />
      <P>
        <Formula f='=IFS(B2>=16,"Très bien",B2>=14,"Bien",TRUE,"Autre")' /> : l’ordre compte, on part du seuil
        le plus haut.
      </P>
      <P>
        Si aucune condition n’est vraie, le résultat est <Err code="NA" />. Pour un « sinon », mets{' '}
        <Bool value={true} /> comme dernière condition.
      </P>
    </Step>
  );
}
