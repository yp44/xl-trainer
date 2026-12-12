import { Callout, Err, Fn, Formula, P, Step } from '@sdk/content';

export default function Combiner() {
  return (
    <Step title="Combiner et réutiliser">
      <P>
        Les fonctions s’emboîtent : <Formula f="=SORT(UNIQUE(B2:B11))" /> donne les régions sans doublon,
        triées. Pour utiliser un résultat qui déborde, ajoute <strong>#</strong> à sa cellule d’ancrage :{' '}
        <Formula f="=SUMIF(B2:B11,F2#,D2:D11)" /> calcule un total pour chaque région de F2#, même si la liste
        s’allonge.
      </P>
      <P>
        Dans <Fn name="FILTER" />, multiplie les conditions pour un ET, additionne-les pour un OU :{' '}
        <Formula f='=FILTER(A2:A11,(B2:B11="Nord")*(D2:D11>1000))' />.
      </P>
      <Callout type="attention">
        Si <Fn name="FILTER" /> ne trouve rien, elle renvoie <Err code="CALC" />, sauf si tu donnes un
        troisième argument : <Formula f='=FILTER(A2:A11,B2:B11="Centre","Aucune")' />.
      </Callout>
    </Step>
  );
}
