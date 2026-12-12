import { Callout, Err, Kbd, P, Step } from '@sdk/content';

export default function Gestionnaire() {
  return (
    <Step title="Le gestionnaire de noms">
      <P>
        Le bouton Noms… (dans Excel : Formules, Gestionnaire de noms, ou <Kbd>Ctrl</Kbd>+<Kbd>F3</Kbd>) liste
        les noms du classeur et la plage de chacun. Il permet aussi d’en créer et d’en supprimer.
      </P>
      <P>
        Si tu supprimes un nom encore utilisé, les formules qui l’emploient affichent <Err code="NAME" />.
      </P>
      <P>
        Un nom créé dans la zone Nom vaut pour tout le classeur : on peut l’utiliser depuis n’importe quelle
        feuille. C’est sa portée.
      </P>
      <Callout type="excel">
        Excel permet aussi de limiter un nom à une seule feuille. Le simulateur ne propose que la portée
        Classeur.
      </Callout>
    </Step>
  );
}
