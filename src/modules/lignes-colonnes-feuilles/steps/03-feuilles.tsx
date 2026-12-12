import { Callout, Formula, Kbd, P, Step } from '@sdk/content';

export default function Feuilles() {
  return (
    <Step title="Les onglets des feuilles">
      <P>
        Un classeur peut contenir plusieurs feuilles, une par onglet en bas. Le bouton + en ajoute une.
        Double-clique sur un onglet pour le renommer, puis valide avec <Kbd>Entrée</Kbd>. Fais glisser un
        onglet pour le déplacer, ou fais un clic droit, puis « Déplacer… » (dans Excel : « Déplacer ou copier…
        »).
      </P>
      <P>
        Un nom de feuille compte au plus 31 caractères, sans deux-points ni \ / ? * [ ], et deux feuilles ne
        peuvent pas porter le même nom.
      </P>
      <P>
        Les formules qui lisent une feuille renommée suivent : <Formula f="=Feuil1!B6" /> devient{' '}
        <Formula f="=Janvier!B6" />.
      </P>
      <Callout type="attention">
        Renommer ou déplacer une feuille ne s’annule pas avec <Kbd>Ctrl</Kbd>+<Kbd>Z</Kbd>, et efface
        l’historique des annulations.
      </Callout>
    </Step>
  );
}
