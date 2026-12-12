// Deuxième étape d'explication. <Fn name="SUM" /> affiche SOMME en français et SUM en anglais.
import { Fn, Formula, Kbd, P, Step } from '@sdk/content';

export default function Total() {
  return (
    <Step title="Recopier et additionner">
      <P>
        Pour calculer les autres montants, inutile de tout retaper : recopie la formule vers le bas avec la
        poignée de recopie. Excel décale les références à chaque ligne : <Formula f="=B3*C3" />,{' '}
        <Formula f="=B4*C4" />…
      </P>
      <P>
        La fonction <Fn name="SUM" /> additionne ensuite tous les montants : <Formula f="=SUM(D2:D6)" />.
        Valide avec <Kbd>Entrée</Kbd>.
      </P>
    </Step>
  );
}
