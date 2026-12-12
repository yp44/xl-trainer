import { Bool, Fn, Formula, P, Step } from '@sdk/content';

export default function Bareme() {
  return (
    <Step title="Chercher dans un barème">
      <P>
        Pour un barème (tranches de remise, de prix, de notes), la recherche approximative est justement ce
        qu’il faut. Le barème doit être trié par ordre croissant : la fonction prend la dernière ligne
        inférieure ou égale à la valeur cherchée.
      </P>
      <P>
        Avec <Fn name="VLOOKUP" /> et <Bool value /> en 4e argument :{' '}
        <Formula f="=VLOOKUP(A2,$E$2:$F$5,2,TRUE)" />. Avec <Fn name="XLOOKUP" />, le mode -1 fait la même
        chose : <Formula f="=XLOOKUP(A2,$E$2:$E$5,$F$2:$F$5,,-1)" />.
      </P>
    </Step>
  );
}
