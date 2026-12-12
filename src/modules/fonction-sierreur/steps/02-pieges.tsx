import { Callout, Err, Fn, Formula, P, Step } from '@sdk/content';

export default function Pieges() {
  return (
    <Step title="Ne pas tout cacher">
      <P>
        <Fn name="IFERROR" /> cache <strong>toutes</strong> les erreurs, même celles qui signalent une vraie
        faute : <Formula f="=IFERROR(SUMM(B2:B9),0)" /> affiche 0 au lieu de <Err code="NAME" />, et la faute
        de frappe passe inaperçue.
      </P>
      <P>
        Pour une recherche, préfère <Fn name="IFNA" /> : elle remplace « introuvable » mais laisse voir une{' '}
        <Err code="REF" /> ou une <Err code="VALUE" />.
      </P>
      <Callout type="astuce">
        Écris et vérifie d’abord ta formule, puis entoure-la de la fonction de secours.
      </Callout>
    </Step>
  );
}
