import { List, P, Step } from '@sdk/content';

export default function SourceTableau() {
  return (
    <Step title="Partir d’un tableau pour ne rien oublier">
      <P>
        La case Tableau/Plage indique ce que le tableau croisé dynamique lit. Une plage comme A1:D13 est figée
        : une vente ajoutée en ligne 14 n’est jamais comptée, même après Actualiser.
      </P>
      <P>
        Si les ventes sont mises sous forme de tableau, la case affiche son nom, ici Ventes. Ce tableau
        s’agrandit dès que tu tapes juste dessous, et Actualiser relit toutes ses lignes.
      </P>
      <List
        ordered
        items={[
          'Clique dans les ventes, puis sur « Tableau croisé dynamique… » : Tableau/Plage affiche Ventes.',
          'Emplacement : F1, Lignes : Région, Valeurs : Montant, puis OK.',
          'Ajoute une vente juste sous les ventes.',
          'Clique dans le tableau croisé dynamique, puis sur Actualiser.',
        ]}
      />
    </Step>
  );
}
