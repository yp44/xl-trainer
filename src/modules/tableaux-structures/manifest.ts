import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'tableaux-structures',
  title: 'Tableaux structurés',
  description:
    'Mettre une plage sous forme de tableau, le nommer, écrire des formules avec des références structurées comme [@Prix] et Ventes[Montant], et profiter de l’extension automatique.',
  level: 'intermediaire',
  path: 'intermediaire',
  order: 10,
  durationMinutes: 35,
  prerequisites: ['calculs-conditionnels', 'trier-filtrer'],
  tags: ['tableaux', 'références structurées', 'colonnes calculées'],
  functionsCovered: ['SUM'],
  version: '1.0.0',
});
