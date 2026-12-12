import { Callout, List, P, Step } from '@sdk/content';

export default function Projet() {
  return (
    <Step title="Le projet">
      <P>Tu vas construire le budget de ton premier trimestre, en réutilisant tout le parcours :</P>
      <List
        ordered
        items={[
          'trier les postes de dépense par ordre alphabétique ;',
          'calculer le total de chaque poste et de chaque mois ;',
          'calculer la part de chaque poste dans le total, avec une référence absolue ;',
          'afficher les montants en euros et les parts en pourcentage ;',
          'lire le résultat dans le tableau.',
        ]}
      />
      <Callout type="astuce">
        Trie d’abord : le tri d’une plage qui contient des formules n’est pas encore disponible dans le
        simulateur.
      </Callout>
    </Step>
  );
}
