import { Fn, Formula, List, Num, P, Step } from '@sdk/content';

export default function Modes() {
  return (
    <Step title="Les modes">
      <P>
        Le 5e argument, <strong>mode_correspondance</strong>, dit quoi faire si la valeur exacte n’existe pas
        :
      </P>
      <List
        items={[
          <>
            <Num value={0} /> (par défaut) : exacte seulement.
          </>,
          <>
            <Num value={-1} /> : exacte, sinon la valeur immédiatement <strong>inférieure</strong>.
          </>,
          <>
            <Num value={1} /> : exacte, sinon la valeur immédiatement <strong>supérieure</strong>.
          </>,
        ]}
      />
      <P>
        Contrairement à <Fn name="VLOOKUP" />, ces modes marchent même sur des données non triées.
      </P>
      <P>
        Le 6e argument, <strong>mode_recherche</strong>, peut valoir <Num value={1} /> (du haut vers le bas)
        ou <Num value={-1} /> (du bas vers le haut) : <Formula f="=XLOOKUP(F1,A2:A9,C2:C9,,0,-1)" /> renvoie
        la dernière ligne qui correspond.
      </P>
    </Step>
  );
}
