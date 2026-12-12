import { Callout, Formula, P, Step } from '@sdk/content';

export default function RegleFormule() {
  return (
    <Step title="Une règle avec une formule">
      <P>
        Pour colorer toute la ligne d’une tâche en retard, sélectionne A2:C8, puis « Nouvelle règle : utiliser
        une formule… » et tape <Formula f='=$C2="En retard"' />. La ligne est colorée quand la formule renvoie
        VRAI.
      </P>
      <P>
        La formule est écrite pour la cellule active, ici A2, puis recopiée sur toute la plage, comme une
        formule tirée avec la poignée. Le $ devant C fige la colonne : chaque cellule de la ligne lit le
        statut en colonne C. Le 2 n’a pas de $ : sur la ligne 3, la formule lit C3.
      </P>
      <Callout type="attention">
        Sans le $, <Formula f='=C2="En retard"' /> se décale vers la droite : B2 lirait D2, et seule la
        colonne A serait colorée.
      </Callout>
      <Callout type="excel">
        Dans Excel : Nouvelle règle…, puis « Utiliser une formule pour déterminer pour quelles cellules le
        format sera appliqué ».
      </Callout>
    </Step>
  );
}
