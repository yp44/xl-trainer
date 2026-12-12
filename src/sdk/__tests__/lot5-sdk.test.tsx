// @vitest-environment jsdom
/** SDK additions for the function sheets (docs/CATALOGUE.md §4). */
import { describe, expect, test } from 'vitest';
import { render } from '@testing-library/react';
import { Syntax } from '../content';
import { FunctionLanguageProvider } from '../i18n';

describe('<Syntax> shows both languages, the current one first', () => {
  test.each([
    ['fr', ['SOMME(nombre1; …)', 'SUM(number1, …)']],
    ['en', ['SUM(number1, …)', 'SOMME(nombre1; …)']],
  ] as const)('%s', (lang, order) => {
    const { container } = render(
      <FunctionLanguageProvider language={lang}>
        <Syntax fr="SOMME(nombre1; …)" en="SUM(number1, …)" />
      </FunctionLanguageProvider>,
    );
    expect([...container.querySelectorAll('dd')].map((d) => d.textContent)).toEqual(order);
  });
});
