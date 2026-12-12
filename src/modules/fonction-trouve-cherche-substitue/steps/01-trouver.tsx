import { Callout, Err, Fn, Formula, List, Num, P, Step, Syntax } from '@sdk/content';

export default function Trouver() {
  return (
    <Step title="Trouver une position">
      <Syntax fr="TROUVE(texte_cherché; texte; [no_départ])" en="FIND(find_text, within_text, [start_num])" />
      <Syntax
        fr="CHERCHE(texte_cherché; texte; [no_départ])"
        en="SEARCH(find_text, within_text, [start_num])"
      />
      <P>Les deux renvoient la position du premier caractère trouvé. Avec « Excel » :</P>
      <List
        items={[
          <>
            <Formula f='=FIND("e","Excel")' /> donne <Num value={4} /> : <Fn name="FIND" /> respecte la casse.
          </>,
          <>
            <Formula f='=SEARCH("e","Excel")' /> donne <Num value={1} /> : <Fn name="SEARCH" /> l’ignore, et
            accepte les jokers * et ?.
          </>,
        ]}
      />
      <P>
        Combinées avec <Fn name="LEFT" /> : <Formula f='=LEFT(A2,FIND("@",A2)-1)' /> garde ce qui précède
        l’arobase.
      </P>
      <Callout type="attention">
        Un texte introuvable donne <Err code="VALUE" />.
      </Callout>
    </Step>
  );
}
