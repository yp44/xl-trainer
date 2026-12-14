// @vitest-environment jsdom
/** Read-only chart previews (docs/MODULE_SDK.md §5). */
import { describe, expect, test, vi } from 'vitest';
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

  test('after the code review: negative values, single slices, keys, axis bounds', async () => {
    const errors = vi.spyOn(console, 'error').mockImplementation(() => undefined);
    // Negative values: bars go down from zero
    const col = inLang('fr', {
      type: 'column',
      title: 'Écarts',
      categories: ['A', 'B', 'C'],
      series: [{ name: 'Écart', values: [-5, 10, 0] }],
    });
    const paths = [...col.container.querySelectorAll('svg path')];
    const base = Number(col.container.querySelector('line.sdk-chart-axis')!.getAttribute('y1'));
    const ys = (d: string) => [...d.matchAll(/[ML]\S*?,(-?[\d.]+)/g)].map((m) => Number(m[1]));
    expect(Math.max(...ys(paths[0]!.getAttribute('d')!))).toBeGreaterThan(base);
    expect(Math.min(...ys(paths[1]!.getAttribute('d')!))).toBeLessThan(base);
    expect(paths[2]!.getAttribute('d')).toBe('');
    col.unmount();
    // All negative: zero stays on the axis
    const neg = inLang('fr', {
      type: 'bar',
      title: 'Pertes',
      categories: ['A', 'B'],
      series: [
        { name: 'X', values: [-2, -8] },
        { name: 'Y', values: [-1, -3] },
      ],
    });
    expect(within(neg.container).getAllByText('0').length).toBeGreaterThan(0);
    expect((await axe.run(neg.container)).violations.map((v) => v.id)).toEqual([]);
    neg.unmount();
    // A single slice of 100 %
    const pie = inLang('fr', {
      type: 'pie',
      title: 'Tout',
      categories: ['Seul', 'Rien'],
      series: [{ name: 'V', values: [5, 0] }],
    });
    expect(pie.container.querySelectorAll('svg path')).toHaveLength(1);
    expect(pie.container.querySelector('svg path')!.getAttribute('d')).toMatch(/A.*A/);
    expect(screen.getByText('Seul (100 %)')).toBeInTheDocument();
    expect((await axe.run(pie.container)).violations.map((v) => v.id)).toEqual([]);
    pie.unmount();
    // The scatter of the module: no duplicate keys
    const sc = inLang('fr', {
      type: 'scatter',
      title: 'Nuage',
      categories: [],
      series: [{ name: 'N', values: [8, 10, 17], x: [1, 2, 6] }],
    });
    expect((await axe.run(sc.container)).violations.map((v) => v.id)).toEqual([]);
    sc.unmount();
    // Axis bounds set by the module are given to screen readers
    inLang('fr', { ...ventes, axisMin: 50 });
    expect(screen.getByRole('img', { name: /axe des valeurs de 50 à 140/ })).toBeInTheDocument();
    expect(errors).not.toHaveBeenCalled();
    errors.mockRestore();
  });

  test('more invalid specs', () => {
    expect(chartIssues({ ...ventes, categories: [], series: [{ name: 'a', values: [] }] }).join()).toMatch(
      /aucune valeur/,
    );
    expect(chartIssues({ ...ventes, series: [ventes.series[0]!, ventes.series[0]!] }).join()).toMatch(
      /deux séries/,
    );
    expect(chartIssues({ ...ventes, axisMax: -10 }).join()).toMatch(/axisMin/);
    expect(
      chartIssues({
        type: 'pie',
        title: '',
        categories: ['a', 'b'],
        series: [{ name: 's', values: [0, 0] }],
      }).join(),
    ).toMatch(/positif/);
    expect(chartIssues({ ...ventes, type: 'bar', yTitle: 'x' }).join()).toMatch(/yTitle/);
    expect(chartIssues({ ...ventes, series: 'x' } as unknown as ChartSpec).join()).toMatch(/listes/);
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
