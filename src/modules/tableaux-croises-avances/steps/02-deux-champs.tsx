import { CellRef, List, P, Step, Strong } from '@sdk/content';

export default function DeuxChamps() {
  return (
    <Step title="Détailler les régions par vendeur">
      <P>
        Ici, Région et Vendeur sont tous deux en lignes. Chaque région apparaît <Strong>en gras</Strong>, avec
        son total : Nord fait 550 en <CellRef a="G4" />. Ses vendeurs suivent, <Strong>en retrait</Strong> :
        Alice 280 et David 270. On vérifie : 280 + 270 = 550.
      </P>
      <P>L’ordre des champs compte : le premier regroupe, le second détaille.</P>
      <List
        ordered
        items={[
          'Clique dans le tableau croisé dynamique.',
          'Clique sur « Champs du tableau croisé… ».',
          'Dans « Lignes, second champ », choisis Vendeur.',
          'Valide avec OK.',
        ]}
      />
    </Step>
  );
}
