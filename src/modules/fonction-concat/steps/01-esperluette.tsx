import { Callout, Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Esperluette() {
  return (
    <Step title="Coller des textes">
      <P>
        L’opérateur <strong>&amp;</strong> colle deux valeurs : <Formula f={'=B2&" "&A2'} /> donne « Léa
        Martin ». Les espaces et la ponctuation s’écrivent entre guillemets.
      </P>
      <P>
        <Fn name="CONCAT" /> fait la même chose avec une liste d’arguments, et accepte des plages.
      </P>
      <Syntax fr="CONCAT(texte1; [texte2]; …)" en="CONCAT(text1, [text2], …)" />
      <P>
        <Formula f="=CONCAT(A2:C2)" /> colle A2, B2 et C2, sans séparateur.
      </P>
      <Callout type="excel">
        L’ancienne <Fn name="CONCATENATE" /> existe toujours, mais ne colle pas les cellules d’une plage en un
        seul texte : préfère <Fn name="CONCAT" /> ou &amp;.
      </Callout>
    </Step>
  );
}
