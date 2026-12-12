import { Bool, Callout, Err, Formula, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Les pièges">
      <P>
        Un texte s’écrit entre guillemets. <Formula f='=IF(B2>=10,Admis,"Refusé")' /> renvoie{' '}
        <Err code="NAME" /> : sans guillemets, Excel cherche un nom « Admis » qui n’existe pas.
      </P>
      <P>
        Sans troisième argument, un test faux renvoie <Bool value={false} /> :{' '}
        <Formula f='=IF(B2>=10,"Admis")' /> affiche <Bool value={false} /> pour une note de 8. Pour une
        cellule qui paraît vide, écris <Formula f='=IF(B2>=10,"Admis","")' />.
      </P>
      <Callout type="attention">
        Un nombre ne s’écrit pas entre guillemets : <Formula f='=IF(A1>"10",1,0)' /> compare A1 à un texte.
      </Callout>
    </Step>
  );
}
