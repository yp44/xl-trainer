import { defineModule } from '@sdk/module';
import Projet from './steps/01-projet';
import { suivi } from './data';
import { regionManquante, suiviCommercial } from './exercises';

export default defineModule({
  id: 'projet-final',
  steps: [
    { kind: 'explanation', id: 'projet', title: 'Le suivi commercial', Component: Projet, demo: suivi() },
    { kind: 'exercise', id: 'region-manquante', exercise: regionManquante },
    { kind: 'exercise', id: 'suivi-commercial', exercise: suiviCommercial },
  ],
  sandbox: { ...suivi(), rows: 50, cols: 26, locked: [] },
});
