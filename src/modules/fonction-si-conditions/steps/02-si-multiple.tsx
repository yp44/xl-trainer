import { Callout, Err, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function SiMultiple() {
  return (
    <Step title="Une valeur, plusieurs cas">
      <P>
        <Fn name="SWITCH" /> compare une seule expression à une liste de valeurs et renvoie le résultat
        associé à la première valeur égale. Le dernier argument, s’il est seul, est le résultat par défaut.
      </P>
      <Syntax
        fr="SI.MULTIPLE(expression; valeur1; résultat1; [valeur2; résultat2]; …; [défaut])"
        en="SWITCH(expression, value1, result1, [value2, result2], …, [default])"
      />
      <P>
        <Formula f='=SWITCH(B2,1,"Lundi",2,"Mardi","Autre jour")' /> : 1 donne « Lundi », 2 « Mardi », tout le
        reste « Autre jour ».
      </P>
      <Callout type="attention">
        Sans défaut, une valeur absente de la liste donne <Err code="NA" />. <Fn name="SWITCH" /> ne teste que
        l’égalité : pour des seuils, utilise <Fn name="IFS" />.
      </Callout>
    </Step>
  );
}
