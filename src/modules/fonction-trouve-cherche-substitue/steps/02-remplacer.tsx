import { Fn, Formula, P, Step, Syntax } from '@sdk/content';

export default function Remplacer() {
  return (
    <Step title="Remplacer">
      <Syntax
        fr="SUBSTITUE(texte; ancien_texte; nouveau_texte; [no_position])"
        en="SUBSTITUTE(text, old_text, new_text, [instance_num])"
      />
      <P>
        <Fn name="SUBSTITUTE" /> remplace un texte par un autre, partout où il apparaît :{' '}
        <Formula f='=SUBSTITUTE("01.45.67",".","-")' /> donne « 01-45-67 ». Le 4e argument limite le
        remplacement à une seule occurrence. Elle respecte la casse.
      </P>
      <Syntax
        fr="REMPLACER(ancien_texte; no_départ; no_car; nouveau_texte)"
        en="REPLACE(old_text, start_num, num_chars, new_text)"
      />
      <P>
        <Fn name="REPLACE" /> remplace selon la <strong>position</strong>, quel que soit le contenu :{' '}
        <Formula f='=REPLACE("FR-2025-A",4,4,"2026")' /> donne « FR-2026-A ».
      </P>
    </Step>
  );
}
