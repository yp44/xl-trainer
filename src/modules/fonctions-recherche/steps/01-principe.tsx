import { Fn, Formula, P, Step } from '@sdk/content';

export default function Principe() {
  return (
    <Step title="Chercher dans une table">
      <P>
        Une fonction de recherche retrouve une information à partir d’une clé, comme le prix d’un produit à
        partir de sa référence. Il lui faut trois choses : la <strong>valeur cherchée</strong>, la plage où la
        chercher et la plage à renvoyer.
      </P>
      <P>
        Avec <Fn name="XLOOKUP" /> : <Formula f="=XLOOKUP(F2,A2:A9,C2:C9)" /> cherche F2 dans A2:A9 et renvoie
        la valeur de C2:C9 sur la même ligne. La table n’a pas besoin d’être triée.
      </P>
    </Step>
  );
}
