import { Callout, Err, Fn, Formula, P, Step } from '@sdk/content';

export default function Erreurs() {
  return (
    <Step title="Remplacer une erreur">
      <P>
        Une division par zéro donne <Err code="DIV0" />. <Fn name="IFERROR" /> renvoie le calcul s’il marche,
        sinon une valeur de secours : <Formula f='=IFERROR(B2/C2,"Pas de vente")' />.
      </P>
      <Callout type="attention">
        <Fn name="IFERROR" /> masque toutes les erreurs, y compris celles qui signalent une vraie faute (une
        référence fausse, une fonction mal écrite). Utilise-la seulement pour un cas que tu as prévu.
      </Callout>
    </Step>
  );
}
