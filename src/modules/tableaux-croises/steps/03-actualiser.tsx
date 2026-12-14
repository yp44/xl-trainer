import { Callout, P, Step } from '@sdk/content';

export default function Actualiser() {
  return (
    <Step title="Actualiser">
      <P>
        Un tableau croisé dynamique ne se recalcule pas quand la source change : ses cellules gardent leurs
        valeurs jusqu’à ce que tu cliques dedans puis sur Actualiser.
      </P>
      <P>
        La source est une plage fixe : une vente ajoutée juste en dessous n’est pas lue. Dans Excel, on évite
        ce piège en créant le tableau croisé dynamique à partir d’un tableau, qui s’agrandit tout seul.
      </P>
      <P>On ne peut pas taper dans un tableau croisé dynamique : on change ses champs, ou sa source.</P>
      <Callout type="excel">
        Analyse du tableau croisé dynamique, Actualiser, ou Alt+F5. Désigner une de ses cellules dans une
        formule écrit LIREDONNEESTABCROISDYNAMIQUE ; le simulateur demande de taper l’adresse.
      </Callout>
    </Step>
  );
}
