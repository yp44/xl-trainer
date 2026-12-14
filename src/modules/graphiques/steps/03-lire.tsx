import { List, Num, P, Step } from '@sdk/content';

export default function Lire() {
  return (
    <Step title="Lire un graphique d’un œil critique">
      <P>Avant de conclure, vérifie :</P>
      <List
        items={[
          'où commence l’axe vertical : s’il ne part pas de zéro, les écarts paraissent plus grands qu’ils ne sont ;',
          'le titre et les unités : euros ou milliers d’euros, pourcentages ou nombres ;',
          'le nombre de secteurs : au-delà de cinq ou six, les parts deviennent difficiles à comparer ;',
          'les effets 3D, qui déforment les tailles.',
        ]}
      />
      <P>
        Les deux aperçus montrent les mêmes valeurs, <Num value={96} /> % et <Num value={99} /> %, avec deux
        axes différents.
      </P>
    </Step>
  );
}
