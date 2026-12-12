// GABARIT-DEBUT
// GABARIT de module. Ne le modifie pas ici : crée ton module avec
//   npm run new-module <identifiant>
// La commande copie ce dossier dans src/modules/<identifiant>/, remplace l'identifiant
// et retire ce bloc. Guide complet : docs/CREER_UN_MODULE.md.
// GABARIT-FIN
//
// Manifeste : les métadonnées du module, chargées au démarrage pour le catalogue.
// Il doit rester léger (pas d'import de composants) : le reste du module est chargé à la demande.
// Référence des champs : docs/MODULE_SDK.md §2.
import { defineManifest } from '@sdk/manifest';

export default defineManifest({
  // Identifiant en kebab-case, égal au nom du dossier. Ne le change plus après publication :
  // c'est la clé de la progression enregistrée chez l'élève.
  id: 'mon-module',
  // Titre et description en français, affichés tels quels dans le catalogue. Remplace-les.
  title: 'Mon module : le total d’une liste de courses',
  description: 'Exemple à remplacer : calculer des montants, recopier une formule et faire un total.',
  // 'debutant' ou 'intermediaire'.
  level: 'debutant',
  // Parcours du catalogue : 'debutant', 'intermediaire' ou 'fonctions'.
  path: 'debutant',
  // Position dans le parcours (les modules sont triés par ordre croissant).
  order: 99,
  durationMinutes: 15,
  // Identifiants des modules à faire avant. Ils doivent exister (un test le vérifie).
  prerequisites: [],
  // Mots-clés pour la recherche du catalogue.
  tags: ['exemple', 'formules'],
  // Fonctions enseignées, en noms canoniques anglais (la recherche trouve aussi le nom français).
  // Un nom inconnu du moteur rend le module invalide.
  functionsCovered: ['SUM'],
  // Version semver. Change la majeure (2.0.0) si tu modifies les exercices de façon incompatible :
  // l'ancienne progression est alors archivée (docs/ARCHITECTURE.md §9).
  version: '1.0.0',
});
