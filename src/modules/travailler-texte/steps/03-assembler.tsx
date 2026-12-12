import { Fn, Formula, Num, P, Step } from '@sdk/content';

export default function Assembler() {
  return (
    <Step title="Assembler des textes">
      <P>
        L’opérateur <strong>&amp;</strong> colle des textes : <Formula f='=A1&" "&B1' /> met un espace entre
        le prénom et le nom. <Fn name="CONCAT" /> fait de même avec une liste d’arguments ou une plage.
      </P>
      <P>
        <Fn name="TEXTJOIN" /> assemble une plage avec un séparateur et peut ignorer les cellules vides :{' '}
        <Formula f='=TEXTJOIN(", ",TRUE,A1:A5)' />.
      </P>
      <P>
        Un nombre assemblé à un texte s’écrit au format Standard : un prix affiché au format Monétaire devient
        « <Num value={12.5} /> », sans symbole ni zéro final.
      </P>
    </Step>
  );
}
