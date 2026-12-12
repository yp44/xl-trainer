import { Callout, Fn, Formula, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Le piège du texte vide">
      <P>
        Une formule qui renvoie un texte vide, comme <Formula f='=IF(A1>100,A1,"")' />, affiche une cellule
        vide. Pourtant la cellule n’est pas vide : elle contient une formule.
      </P>
      <P>
        <Fn name="COUNTA" /> la compte comme remplie, et <Fn name="COUNTBLANK" /> la compte aussi comme vide !
        Les deux résultats se recouvrent.
      </P>
      <Callout type="astuce">
        Pour compter les nombres d’une colonne calculée, préfère <Fn name="COUNT" /> : le texte vide n’est pas
        un nombre.
      </Callout>
    </Step>
  );
}
