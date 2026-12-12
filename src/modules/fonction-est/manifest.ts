import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  id: 'fonction-est',
  title: 'Les fonctions ESTVIDE, ESTNUM, ESTTEXTE, ESTERREUR et ESTNA',
  description: 'Tester le type d’une valeur : vide, nombre, texte ou erreur.',
  level: 'intermediaire',
  path: 'fonctions',
  order: 27,
  durationMinutes: 15,
  prerequisites: ['fonction-si'],
  tags: ['fiche', 'logique', 'erreurs'],
  functionsCovered: ['ISBLANK', 'ISNUMBER', 'ISTEXT', 'ISERROR', 'ISNA'],
  version: '1.0.0',
});
