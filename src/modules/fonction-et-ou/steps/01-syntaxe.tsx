import { Bool, Fn, Formula, List, P, Step, Syntax } from '@sdk/content';

export default function Syntaxe() {
  return (
    <Step title="Combiner des conditions">
      <List
        items={[
          <>
            <Fn name="AND" /> renvoie <Bool value /> si <strong>toutes</strong> ses conditions sont vraies ;
          </>,
          <>
            <Fn name="OR" /> renvoie <Bool value /> si <strong>au moins une</strong> est vraie ;
          </>,
          <>
            <Fn name="NOT" /> inverse une condition ;
          </>,
          <>
            <Fn name="XOR" /> renvoie <Bool value /> si un nombre <strong>impair</strong> de conditions est
            vrai.
          </>,
        ]}
      />
      <Syntax fr="ET(valeur_logique1; [valeur_logique2]; …)" en="AND(logical1, [logical2], …)" />
      <Syntax fr="OU(valeur_logique1; [valeur_logique2]; …)" en="OR(logical1, [logical2], …)" />
      <Syntax fr="NON(valeur_logique)" en="NOT(logical)" />
      <P>
        On les place souvent dans le test de <Fn name="IF" /> :{' '}
        <Formula f='=IF(AND(B2>=10,C2>=10),"Validé","À revoir")' />.
      </P>
    </Step>
  );
}
