/** Short French explanations of error values, shown on the active cell (docs/UX.md §8.1). */
import { errorToText } from '../engine/locale/errors';
import type { Locale } from '../engine/locale/locale';
import type { ErrorCode } from '../engine/values';

const HELP: Record<ErrorCode, string> = {
  DIV0: 'tu divises par zéro ou par une cellule vide.',
  NA: "la valeur cherchée n'a pas été trouvée.",
  NAME: 'Excel ne reconnaît pas un nom dans la formule : fonction mal orthographiée, nom non défini ou texte sans guillemets.',
  VALUE: "un argument n'a pas le bon type, par exemple du texte là où un nombre est attendu.",
  REF: "la formule fait référence à une cellule qui n'existe pas ou plus.",
  NUM: 'le calcul donne un nombre impossible ou trop grand.',
  NULL: 'les plages indiquées ne se croisent pas.',
  SPILL: 'le résultat doit déborder sur des cellules qui ne sont pas vides.',
  CALC: 'le calcul donne un résultat vide, par exemple un filtre qui ne garde aucune ligne.',
};

export function explainError(code: ErrorCode, locale: Locale = 'fr'): string {
  return `${errorToText(code, locale)} : ${HELP[code]}`;
}
