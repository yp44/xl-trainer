import { Err, Fn, Formula, P, Step } from '@sdk/content';

export default function Introuvable() {
  return (
    <Step title="Quand rien n’est trouvé">
      <P>
        Si la valeur cherchée n’existe pas, <Fn name="XLOOKUP" /> renvoie <Err code="NA" /> (« non disponible
        »). C’est utile : tu sais que la référence est inconnue.
      </P>
      <P>
        Pour afficher un message à la place, donne un 4e argument :{' '}
        <Formula f='=XLOOKUP(F2,A2:A9,C2:C9,"Introuvable")' />.
      </P>
    </Step>
  );
}
