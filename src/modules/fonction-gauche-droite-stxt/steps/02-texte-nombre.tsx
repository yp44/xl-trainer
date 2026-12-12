import { Bool, Callout, Fn, Formula, P, Step } from '@sdk/content';

export default function TexteNombre() {
  return (
    <Step title="Du texte, même avec des chiffres">
      <P>
        Le résultat de ces fonctions est toujours du <strong>texte</strong>, même s’il ne contient que des
        chiffres : « 2026 » n’est pas le nombre 2026. Il s’aligne à gauche, et{' '}
        <Formula f='=LEFT("2026-A",4)=2026' /> renvoie <Bool value={false} />.
      </P>
      <P>
        Pour obtenir un nombre, convertis le résultat : <Formula f="=VALUE(MID(A2,5,4))" />, ou{' '}
        <Formula f="=MID(A2,5,4)+0" />.
      </P>
      <Callout type="astuce">
        <Fn name="MID" /> au-delà de la fin du texte ne donne pas d’erreur : il renvoie ce qui reste, ou un
        texte vide.
      </Callout>
    </Step>
  );
}
