/**
 * Defined names (docs/FONCTIONS.md §7.9): the rules Excel applies to a new name.
 */
import { parseAddress } from '../engine/address';

export const NAME_RULES =
  'Un nom commence par une lettre, « _ » ou « \\ », ne contient ni espace ni caractère spécial (ensuite : lettres, chiffres, « _ » et « . » seulement), et ne ressemble pas à une référence de cellule (B1, R1C1).';

/** Why `name` cannot be a defined name, or null. */
export function nameError(name: string): string | null {
  if (name === '' || name.length > 255) return NAME_RULES;
  if (!/^[A-Za-z_\\À-ÖØ-öø-ɏ][A-Za-z0-9_.À-ÖØ-öø-ɏ]*$/.test(name)) return NAME_RULES;
  // Looks like a cell (B1, XFD1048576) or an R1C1 reference (R, C, R1, C2, R1C1)
  if (/^[A-Za-z]{1,3}\d+$/.test(name) && parseAddress(name)) return NAME_RULES;
  if (/^(R|C|R\d*C\d*|R\d+|C\d+)$/i.test(name)) return NAME_RULES;
  // French Excel uses L1C1: refused in both languages (a valid English name is merely unavailable)
  if (/^(L|L\d*C\d*|L\d+)$/i.test(name)) return NAME_RULES;
  if (/^(TRUE|FALSE|VRAI|FAUX)$/i.test(name)) return NAME_RULES;
  return null;
}
