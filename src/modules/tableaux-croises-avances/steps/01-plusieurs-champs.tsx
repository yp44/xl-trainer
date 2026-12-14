import { Callout, List, P, Step } from '@sdk/content';

export default function PlusieursChamps() {
  return (
    <Step title="Plusieurs champs dans une zone">
      <P>Une zone peut recevoir plusieurs champs :</P>
      <List
        items={[
          'deux champs en lignes : chaque région, en gras avec son sous-total, puis ses vendeurs en retrait ;',
          'plusieurs valeurs côte à côte : la somme, la moyenne et le plus grand montant, par exemple.',
        ]}
      />
      <P>
        Synthèse des valeurs par : Somme, Nombre, Moyenne, Max ou Min. Les totaux recalculent à partir des
        lignes de la source : la moyenne du total général est celle de toutes les ventes.
      </P>
      <Callout type="attention">
        Le simulateur propose deux champs en lignes, un en colonnes et trois valeurs, une seule quand un champ
        est en colonnes.
      </Callout>
    </Step>
  );
}
