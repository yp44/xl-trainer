// @vitest-environment jsdom
/** Read-only chart previews (docs/MODULE_SDK.md §5). */
import { describe, expect, test } from 'vitest';
import { render, screen, within } from '@testing-library/react';
import axe from 'axe-core';
import { FunctionLanguageProvider } from '../i18n';
import { ChartPreview, chartIssues, niceTicks, type ChartSpec } from '../charts';
import { validateModuleDefinition } from '../validateModule';
import type { QuizExercise } from '../exercises/types';

const ventes: ChartSpec = {
  type: 'column',
  title: 'Ventes par trimestre',
  categories: ['T1', 'T2', 'T3'],
  series: [
    { name: 'Nord', values: [120, 95.5, 140] },
    { name: 'Sud', values: [80, 110, 60] },
  ],
};

const inLang = (lang: 'fr' | 'en', chart: ChartSpec) =>
  render(
    <FunctionLanguageProvider language={lang}>
      <ChartPreview chart={chart} />
    </FunctionLanguageProvider>,
  );

describe('chart previews', () => {
  test('nice ticks', () => {
    expect(niceTicks(0, 140)).toEqual([0, 50, 100, 150]);
    expect(niceTicks(0, 1)).toEqual([0, 0.2, 0.4, 0.6, 0.8, 1]);
    expect(niceTicks(95, 100)).toEqual([95, 96, 97, 98, 99, 100]);
  });

  test('a column chart: figure, legend, data table in the student conventions, accessible', async () => {
    const { container } = inLang('fr', ventes);
    expect(screen.getByRole('img', { name: 'Graphique : Ventes par trimestre' })).toBeInTheDocument();
    expect(screen.getByText(/aperçu simplifié/)).toBeInTheDocument();
    expect(container.querySelectorAll('svg path')).toHaveLength(6);
    const table = screen.getByRole('table');
    expect(within(table).getByText('95,5')).toBeInTheDocument();
    expect(container.querySelector('.sdk-chart-legend')).toHaveTextContent('NordSud');
    const results = await axe.run(container);
    expect(results.violations.map((v) => v.id)).toEqual([]);
  });

  test('English conventions', () => {
    inLang('en', ventes);
    expect(within(screen.getByRole('table')).getByText('95.5')).toBeInTheDocument();
  });

  test('a pie: one slice per category with its percentage, no legend', () => {
    const { container } = inLang('fr', {
      type: 'pie',
      title: 'Budget',
      categories: ['Loyer', 'Courses', 'Loisirs'],
      series: [{ name: 'Montant', values: [600, 300, 100] }],
    });
    expect(container.querySelectorAll('svg path')).toHaveLength(3);
    expect(screen.getByText('Loyer (60 %)')).toBeInTheDocument();
    expect(container.querySelector('.sdk-chart-legend')).toBeNull();
  });

  test('a bar chart draws the first category at the bottom, as Excel', () => {
    const { container } = inLang('fr', {
      type: 'bar',
      title: 'Ventes',
      categories: ['A', 'B'],
      series: [{ name: 'V', values: [1, 2] }],
    });
    const labels = [...container.querySelectorAll('svg text')].filter((t) =>
      /^[AB]$/.test(t.textContent ?? ''),
    );
    const y = (l: string) => Number(labels.find((t) => t.textContent === l)!.getAttribute('y'));
    expect(y('A')).toBeGreaterThan(y('B'));
  });

  test('line and scatter render their points', () => {
    const line = inLang('fr', { ...ventes, type: 'line' });
    expect(line.container.querySelectorAll('svg circle')).toHaveLength(6);
    line.unmount();
    const scatter = inLang('fr', {
      type: 'scatter',
      title: 'Taille et poids',
      categories: [],
      series: [{ name: 'Poids', values: [60, 72, 80], x: [160, 175, 185] }],
      xTitle: 'Taille',
      yTitle: 'Poids',
    });
    expect(scatter.container.querySelectorAll('svg circle')).toHaveLength(3);
    expect(screen.getByRole('columnheader', { name: 'Taille' })).toBeInTheDocument();
  });

  test('chart specs are checked by the module validation', () => {
    expect(chartIssues(ventes)).toEqual([]);
    expect(chartIssues({ ...ventes, categories: ['T1'] }).join()).toMatch(/Nord/);
    expect(chartIssues({ ...ventes, type: 'pie' }).join()).toMatch(/qu’une série/);
    expect(
      chartIssues({
        type: 'pie',
        title: '',
        categories: ['a'],
        series: [{ name: 's', values: [-1] }],
      }).join(),
    ).toMatch(/négatives/);
    expect(chartIssues({ ...ventes, axisMin: 10, axisMax: 5 }).join()).toMatch(/axisMin/);
    const quiz: QuizExercise = {
      type: 'quiz',
      id: 'q',
      title: 'Q',
      question: '?',
      chart: { ...ventes, categories: [] },
      choices: [
        { id: 'a', label: 'a' },
        { id: 'b', label: 'b' },
      ],
      correct: ['a'],
      hints: [],
      solution: { explanation: '.' },
    };
    expect(
      validateModuleDefinition({ steps: [{ kind: 'exercise', id: 'q', exercise: quiz }] }, 'x').join(),
    ).toMatch(/chart/);
  });
});
