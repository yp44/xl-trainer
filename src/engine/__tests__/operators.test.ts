/**
 * Operators, precedence, coercion and comparison rules (docs/FONCTIONS.md §2 and §5.1).
 * Source: Microsoft, "Calculation operators and precedence in Excel".
 */
import { describe } from 'vitest';
import { E, excelCases } from './helpers';

describe('precedence', () => {
  excelCases({}, [
    ['=-2^2', 4, 'negation before ^'],
    ['=0-2^2', -4],
    ['=2+3*4', 14],
    ['=(2+3)*4', 20],
    ['=2^3^2', 64, 'UNVERIFIED #9: ^ is left-associative'],
    ['=50%', 0.5],
    ['=10+50%', 10.5],
    ['=2^50%', Math.SQRT2, 'UNVERIFIED #10'],
    ['=200%%', 0.02],
    ['=1+2&3', '33'],
    ['=1+2=3', true],
    ['=--"5"', 5],
    ['=-(-3)', 3],
    ['=+5', 5],
    ['=10/4', 2.5],
    ['=7-2-1', 4],
    ['=12/3/2', 2],
  ]);
});

describe('arithmetic coercion', () => {
  excelCases({ A1: null, B1: 'abc', C1: true, D1: '12' }, [
    ['="2"+3', 5],
    ['="abc"+1', E.VALUE],
    ['=TRUE+1', 2],
    ['=FALSE*5', 0],
    ['=A1+1', 1, 'empty cell is 0'],
    ['=A1*5', 0],
    ['=B1+1', E.VALUE],
    ['=C1+1', 2],
    ['=D1*2', 24, 'number stored as text is converted'],
    ['=1/0', E.DIV0],
    ['=1/A1', E.DIV0, 'division by an empty cell'],
    ['=0^0', E.NUM],
    ['=(-8)^(1/3)', E.NUM],
    ['=0^-1', E.DIV0],
    ['="1e3"+0', 1000],
    ['="50%"*2', 1, 'UNVERIFIED #11'],
    ['=" 2 "+1', 3, 'UNVERIFIED #11'],
  ]);
});

describe('concatenation', () => {
  excelCases({ A1: null, B1: 0.5, C1: true }, [
    ['="a"&"b"', 'ab'],
    ['=A1&"x"', 'x', 'empty cell is "" in text'],
    ['=1&2', '12'],
    [
      '=1/3&""',
      { en: '0.333333333333333', fr: '0,333333333333333' },
      'number to text: 15 significant digits (point in EN)',
    ],
  ]);
});

describe('comparisons', () => {
  excelCases({ A1: null, B1: 'abc', C1: 0 }, [
    ['="a"="A"', true, 'case-insensitive'],
    ['="abc"<"abd"', true],
    ['="a"<"B"', true],
    ['="1"=1', false, 'no text/number coercion in comparisons'],
    ['="z"<1', false, 'numbers < text'],
    ['=1<"a"', true],
    ['="z"<TRUE', true, 'text < logical'],
    ['=FALSE<TRUE', true],
    ['=A1=0', true, 'empty = 0'],
    ['=A1=""', true, 'empty = ""'],
    ['=A1=FALSE', true, 'empty = FALSE'],
    ['=C1=""', false],
    ['=B1<>"ABC"', false],
    ['=2>=2', true],
    ['=2<=1', false],
    ['=1/0=1', E.DIV0, 'errors propagate'],
  ]);
});

describe('error propagation', () => {
  excelCases({ A1: E.NA, B1: E.DIV0 }, [
    ['=A1+B1', E.NA, 'leftmost error wins'],
    ['=B1+A1', E.DIV0],
    ['=A1&"x"', E.NA],
    ['=-B1', E.DIV0],
  ]);
});
