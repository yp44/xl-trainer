import { Callout, Err, Formula, P, Step } from '@sdk/content';

export default function Piege() {
  return (
    <Step title="Le piège du taux unique">
      <P>
        Ici, le taux de TVA est dans une seule cellule, B1. En B4, <Formula f="=A4*(1+B1)" /> donne le bon
        résultat. Mais recopiée vers le bas, elle devient <Formula f="=A5*(1+B2)" /> puis{' '}
        <Formula f="=A6*(1+B3)" /> : B2 est vide et B3 contient du texte, d’où un prix sans TVA puis{' '}
        <Err code="VALUE" />.
      </P>
      <Callout type="astuce">Clique sur B5 et B6 pour voir leurs formules dans la barre de formule.</Callout>
    </Step>
  );
}
