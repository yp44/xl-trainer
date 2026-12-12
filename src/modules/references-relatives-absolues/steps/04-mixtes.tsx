import { Formula, P, Step } from '@sdk/content';

export default function Mixtes() {
  return (
    <Step title="Les références mixtes">
      <P>
        Un seul $ suffit parfois. Dans <Formula f="=$A2" />, la colonne A est bloquée mais la ligne peut
        changer. Dans <Formula f="=B$1" />, c’est l’inverse : la ligne 1 est bloquée.
      </P>
      <P>
        C’est utile pour un tableau à double entrée. Dans la feuille ci-contre, B2 contient{' '}
        <Formula f="=$A2*B$1" /> : recopiée vers la droite et vers le bas, elle multiplie toujours le nombre
        de la colonne A par celui de la ligne 1.
      </P>
    </Step>
  );
}
