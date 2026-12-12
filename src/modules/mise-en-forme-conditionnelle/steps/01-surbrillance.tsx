import { Callout, Num, P, Step } from '@sdk/content';

export default function Surbrillance() {
  return (
    <Step title="Mettre des valeurs en évidence">
      <P>
        Sélectionne la plage, puis Mise en forme conditionnelle, et choisis une règle : Supérieur à…,
        Inférieur à…, Entre…, Égal à… ou Texte qui contient… Indique la valeur et la mise en forme, par
        exemple « Remplissage rouge clair avec texte rouge foncé ».
      </P>
      <P>
        La couleur suit les données : si une note passe de <Num value={12} /> à <Num value={8} />, la règle «
        Inférieur à <Num value={10} /> » la colore aussitôt.
      </P>
      <Callout type="attention">
        Excel compare comme dans une formule : une cellule vide compte comme <Num value={0} />, donc elle est
        « inférieure à <Num value={10} /> ».
      </Callout>
      <Callout type="excel">
        Dans Excel : Accueil, Mise en forme conditionnelle, Règles de mise en surbrillance des cellules.
      </Callout>
    </Step>
  );
}
