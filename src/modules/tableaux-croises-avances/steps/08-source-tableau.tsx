import { List, P, Step, Strong } from '@sdk/content';

export default function SourceTableau() {
  return (
    <Step title="Partir d’un tableau pour ne rien oublier">
      <P>
        Une source écrite comme une plage, A1:D13, ne bouge pas : une vente ajoutée en ligne 14 n’est jamais
        comptée, même après Actualiser.
      </P>
      <P>
        Si les ventes sont un <Strong>tableau</Strong> (Mettre sous forme de tableau), le tableau croisé
        dynamique le désigne par son nom, ici Ventes. Le tableau grandit quand on tape juste dessous, et
        Actualiser relit toutes ses lignes.
      </P>
      <List
        ordered
        items={[
          'Clique dans les ventes, puis sur « Tableau croisé dynamique… » : Excel propose le nom Ventes.',
          'Ajoute une vente sous le tableau.',
          'Clique dans le tableau croisé dynamique, puis sur Actualiser.',
        ]}
      />
    </Step>
  );
}
