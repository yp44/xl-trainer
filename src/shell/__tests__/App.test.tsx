// @vitest-environment jsdom
/** The application shell: header, catalogue, module page, exercises, sandbox, progress. */
import { afterEach, beforeEach, describe, expect, test } from 'vitest';
import { act, fireEvent, render, screen, waitFor, within } from '@testing-library/react';
import userEvent from '@testing-library/user-event';
import axe from 'axe-core';
import { App } from '../App';
import { buildRegistry } from '../registry/registry';
import { createStorage, memoryBackend, KEYS } from '../../persistence/storage';
import { defineModule } from '../../sdk/module';
import { Formula, P, Step } from '../../sdk/content';

const manifest = (id: string, patch: Record<string, unknown> = {}) => ({
  id,
  title: `Module ${id}`,
  description: 'Une description de module.',
  level: 'debutant',
  path: 'debutant',
  order: 1,
  durationMinutes: 15,
  version: '1.0.0',
  ...patch,
});

function Intro() {
  return (
    <Step title="Additionner">
      <P>
        Exemple : <Formula f="=SUM(A1:A3)" />
      </P>
    </Step>
  );
}

const demo = defineModule({
  id: 'demo',
  steps: [
    {
      kind: 'explanation',
      id: 'intro',
      title: 'Additionner',
      Component: Intro,
      demo: { rows: 4, cols: 3, cells: { A1: 1 } },
    },
    {
      kind: 'exercise',
      id: 'total',
      exercise: {
        type: 'formula',
        id: 'total',
        title: 'Le total',
        instructions: 'En {cell:A4}, calcule la somme de A1:A3 avec {fn:SUM}.',
        hints: ['Utilise {fn:SUM}.', 'La plage est A1:A3.'],
        solution: { explanation: 'La formule est {f:=SUM(A1:A3)}.', apply: [{ set: { A4: '=SUM(A1:A3)' } }] },
        sheet: { rows: 6, cols: 3, cells: { A1: 1, A2: 2, A3: 3 } },
        target: 'A4',
        expected: { formula: '=SUM(A1:A3)' },
        rules: { requireFunctions: ['SUM'] },
      },
    },
    {
      kind: 'exercise',
      id: 'quiz',
      exercise: {
        type: 'quiz',
        id: 'quiz',
        title: 'Une question',
        question: 'Que vaut {f:=-2^2} ?',
        hints: [],
        solution: { explanation: 'Le signe moins passe en premier.' },
        choices: [
          { id: 'a', label: '-4', feedback: 'Non : le signe moins passe avant la puissance.' },
          { id: 'b', label: '4' },
        ],
        correct: ['b'],
        shuffle: false,
      },
    },
  ],
  sandbox: { rows: 5, cols: 3, cells: { A1: 42 } },
});

const defi = defineModule({
  id: 'defi',
  steps: [
    {
      kind: 'exercise',
      id: 'defi',
      exercise: {
        type: 'challenge',
        id: 'defi',
        title: 'Le défi',
        context: 'Tu prépares un petit bilan.',
        hints: [],
        solution: { explanation: '' },
        sheet: { rows: 6, cols: 3, cells: { A1: 1, A2: 2 } },
        tasks: [
          {
            kind: 'formula',
            instructions: 'Total en A3.',
            hints: ['Utilise {fn:SUM}.'],
            target: 'A3',
            expected: { formula: '=SUM(A1:A2)' },
          },
          { kind: 'answer', question: 'Combien vaut A3 ?', answer: 3 },
        ],
      },
    },
  ],
});

function Crash(): never {
  throw new Error('boom');
}
const crashing = defineModule({
  id: 'casse',
  steps: [{ kind: 'explanation', id: 'x', title: 'X', Component: Crash }],
});

function registry() {
  return buildRegistry([
    {
      folder: 'demo',
      manifest: manifest('demo', { functionsCovered: ['SUM'], tags: ['formules'] }),
      load: () => Promise.resolve({ default: demo }),
    },
    {
      folder: 'suite',
      manifest: manifest('suite', {
        order: 2,
        prerequisites: ['demo'],
        level: 'intermediaire',
        path: 'intermediaire',
        title: 'Module suivant',
      }),
      load: () => Promise.resolve({ default: { ...demo, id: 'suite' } }),
    },
    {
      folder: 'casse',
      manifest: manifest('casse', { order: 3 }),
      load: () => Promise.resolve({ default: crashing }),
    },
    {
      folder: 'introuvable',
      manifest: manifest('introuvable', { order: 4 }),
      load: () => Promise.reject(new Error('404')),
    },
    {
      folder: 'defi',
      manifest: manifest('defi', {
        order: 9,
        path: 'fonctions',
        level: 'intermediaire',
        prerequisites: ['inexistant'],
      }),
      load: () => Promise.resolve({ default: defi }),
    },
    { folder: 'invalide', manifest: { id: 'invalide' }, load: () => Promise.resolve({ default: {} }) },
  ]);
}

function setup(hash = '#/', backend = memoryBackend()) {
  window.location.hash = hash;
  const storage = createStorage(backend);
  const user = userEvent.setup();
  const utils = render(<App registry={registry()} storage={storage} today="2026-03-15" />);
  return { user, storage, backend, ...utils };
}

beforeEach(() => {
  window.location.hash = '#/';
});
afterEach(() => {
  window.location.hash = '';
});

describe('header', () => {
  test('links and the function language radio group', async () => {
    const { user, backend } = setup();
    expect(screen.getByRole('link', { name: 'Bac à sable' })).toHaveAttribute('href', '#/bac-a-sable');
    expect(screen.getByRole('link', { name: 'Ma progression' })).toHaveAttribute('href', '#/progression');
    expect(screen.queryByRole('link', { name: '← Catalogue' })).toBeNull();
    const group = screen.getByRole('radiogroup', { name: 'Langue des fonctions Excel' });
    expect(within(group).getByRole('radio', { name: 'FR' })).toHaveAttribute('aria-checked', 'true');
    await user.click(within(group).getByRole('radio', { name: 'EN' }));
    expect(within(group).getByRole('radio', { name: 'EN' })).toHaveAttribute('aria-checked', 'true');
    expect(screen.getByText(/Fonctions affichées en anglais/)).toBeInTheDocument();
    expect(JSON.parse(backend.getItem(KEYS.prefs)!).functionLanguage).toBe('en');
  });
  test('degraded storage banner', () => {
    window.location.hash = '#/';
    const broken = {
      getItem: () => null,
      setItem: () => {
        throw new Error('x');
      },
      removeItem: () => {},
      key: () => null,
      length: 0,
    };
    render(<App registry={registry()} storage={createStorage(broken)} today="2026-03-15" />);
    expect(screen.getByText(/ne pourra pas être enregistrée/)).toBeInTheDocument();
  });
});

describe('catalogue', () => {
  test('cards grouped by path, invalid modules excluded', () => {
    setup();
    expect(screen.getByRole('heading', { name: /Parcours Débutant/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: /Module demo/ })).toHaveAttribute('href', '#/module/demo');
    expect(screen.queryByText(/Module invalide/)).toBeNull();
  });
  test('functions covered follow the language', async () => {
    const { user } = setup();
    expect(screen.getByRole('link', { name: /Module demo/ })).toHaveTextContent('SOMME');
    await user.click(screen.getByRole('radio', { name: 'EN' }));
    expect(screen.getByRole('link', { name: /Module demo/ })).toHaveTextContent('SUM');
  });
  test('search and the module counter', async () => {
    const { user } = setup();
    await user.type(screen.getByRole('searchbox', { name: /Rechercher/ }), 'suivant');
    expect(screen.getByText('1 module')).toBeInTheDocument();
    expect(screen.queryByRole('link', { name: /Module demo/ })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Effacer les filtres' }));
    expect(screen.getByRole('link', { name: /Module demo/ })).toBeInTheDocument();
  });
  test('prerequisite warning on the card', () => {
    setup();
    // A prerequisite that is not in the catalogue is ignored (it cannot be done).
    expect(screen.getByRole('link', { name: /^Module defi/ })).not.toHaveTextContent('Prérequis');
    expect(screen.getByRole('link', { name: /Module suivant/ })).toHaveTextContent('Prérequis non terminés');
  });
  test('state from saved progress and the resume link', () => {
    const backend = memoryBackend();
    backend.setItem(
      KEYS.progress,
      JSON.stringify({
        modules: {
          demo: {
            version: '1.0.0',
            currentStep: 1,
            totalSteps: 3,
            startedAt: '',
            updatedAt: '',
            exercises: {},
          },
        },
      }),
    );
    setup('#/', backend);
    // The resume link also contains the title: the card's accessible name starts with it.
    expect(screen.getByRole('link', { name: /^Module demo/ })).toHaveTextContent('En cours 2/3');
    expect(screen.getByRole('link', { name: /Reprendre : Module demo/ })).toHaveAttribute(
      'href',
      '#/module/demo/etape/2',
    );
  });
});

describe('module page', () => {
  test('explanation step with demo sheet, then navigation', async () => {
    const { user } = setup('#/module/demo');
    expect(await screen.findByRole('heading', { name: 'Module demo' })).toBeInTheDocument();
    expect(screen.getByText('Étape 1 sur 3')).toBeInTheDocument();
    expect(screen.getByRole('progressbar')).toHaveAttribute('aria-valuenow', '1');
    expect(screen.getByText('=SOMME(A1:A3)')).toBeInTheDocument();
    expect(screen.getByRole('grid')).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Catalogue' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Suivant →' }));
    expect(window.location.hash).toBe('#/module/demo/etape/2');
    expect(await screen.findByText('Le total')).toBeInTheDocument();
  });
  test('formula exercise: failure, diagnostic, success, progress saved', async () => {
    const { user, backend } = setup('#/module/demo/etape/2');
    await screen.findByText('Le total');
    const cell = screen.getByRole('gridcell', { name: /^A4,/ });
    await user.click(cell);
    await user.keyboard('=A1+A2+A3{Enter}');
    await user.click(screen.getByRole('button', { name: 'Vérifier' }));
    const live = screen.getByTestId('feedback');
    expect(live).toHaveAttribute('aria-live', 'polite');
    expect(live).toHaveTextContent('Utilise la fonction SOMME');
    await user.click(screen.getByRole('gridcell', { name: /^A4,/ }));
    await user.keyboard('=SOMME(A1:A3){Enter}');
    await user.click(screen.getByRole('button', { name: 'Vérifier' }));
    expect(live).toHaveTextContent('Bravo');
    const saved = JSON.parse(backend.getItem(KEYS.progress)!);
    expect(saved.modules.demo.exercises.total).toMatchObject({ status: 'passed', attempts: 2 });
  });
  test('hints are progressive and counted', async () => {
    const { user } = setup('#/module/demo/etape/2');
    await screen.findByText('Le total');
    await user.click(screen.getByRole('button', { name: /Un indice/ }));
    expect(screen.getByText('Indices utilisés : 1/2')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Un indice/ }));
    expect(screen.getByText('La plage est A1:A3.')).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Un indice/ })).toBeDisabled();
  });
  test('the solution needs an attempt or all hints, a confirmation, and can be applied', async () => {
    const { user } = setup('#/module/demo/etape/2');
    await screen.findByText('Le total');
    expect(screen.queryByRole('button', { name: 'Voir la solution' })).toBeNull();
    await user.click(screen.getByRole('button', { name: 'Vérifier' }));
    await user.click(screen.getByRole('button', { name: 'Voir la solution' }));
    await user.click(screen.getByRole('button', { name: 'Oui, voir la solution' }));
    expect(screen.getByText('=SOMME(A1:A3)')).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Appliquer dans la feuille' }));
    expect(screen.getByRole('gridcell', { name: /^A4, 6/ })).toBeInTheDocument();
  });
  test('restart the exercise with confirmation', async () => {
    const { user } = setup('#/module/demo/etape/2');
    await screen.findByText('Le total');
    await user.click(screen.getByRole('gridcell', { name: /^A4,/ }));
    await user.keyboard('5{Enter}');
    await user.click(screen.getByRole('button', { name: /Recommencer/ }));
    await user.click(screen.getByRole('button', { name: 'Oui, recommencer' }));
    expect(screen.getByRole('gridcell', { name: /^A4, vide/ })).toBeInTheDocument();
  });
  test('the sheet draft is kept after leaving the page', async () => {
    const { user, backend } = setup('#/module/demo/etape/2');
    await screen.findByText('Le total');
    await user.click(screen.getByRole('gridcell', { name: /^A4,/ }));
    await user.keyboard('7{Enter}');
    await waitFor(() => expect(backend.getItem(KEYS.draft('demo', 'total'))).not.toBeNull(), {
      timeout: 2000,
    });
  });
  test('quiz', async () => {
    const { user } = setup('#/module/demo/etape/3');
    await screen.findByText('Une question');
    const group = screen.getByRole('radiogroup', { name: /Que vaut/ });
    await user.click(within(group).getByRole('radio', { name: '-4' }));
    await user.click(screen.getByRole('button', { name: 'Vérifier' }));
    expect(screen.getByTestId('feedback')).toHaveTextContent('passe avant la puissance');
    await user.click(within(group).getByRole('radio', { name: '4' }));
    await user.click(screen.getByRole('button', { name: 'Vérifier' }));
    expect(screen.getByTestId('feedback')).toHaveTextContent('Bravo');
  });
  test('end of module after the last step', async () => {
    const { user, backend } = setup('#/module/demo/etape/3');
    await screen.findByText('Une question');
    await user.click(screen.getByRole('button', { name: 'Terminer' }));
    expect(await screen.findByRole('heading', { name: /Module terminé/ })).toBeInTheDocument();
    expect(JSON.parse(backend.getItem(KEYS.progress)!).modules.demo.completedAt).toBeTruthy();
  });
  test('prerequisite banner is not blocking', async () => {
    const { user } = setup('#/module/suite');
    expect(await screen.findByText(/Ce module suppose que tu connais/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Continuer quand même' }));
    expect(screen.queryByText(/Ce module suppose que tu connais/)).toBeNull();
  });
  test('a crashing module shows an error and a way back', async () => {
    setup('#/module/casse');
    expect(await screen.findByText(/a rencontré un problème/)).toBeInTheDocument();
    expect(screen.getByRole('link', { name: 'Retour au catalogue' })).toBeInTheDocument();
  });
  test('a module that cannot load', async () => {
    setup('#/module/introuvable');
    expect(await screen.findByText(/a rencontré un problème/)).toBeInTheDocument();
  });
  test('unknown module', () => {
    setup('#/module/nimporte');
    expect(screen.getByText(/introuvable/i)).toBeInTheDocument();
  });
  test('language switch converts the step formulas', async () => {
    const { user } = setup('#/module/demo');
    await screen.findByText('=SOMME(A1:A3)');
    await user.click(screen.getByRole('radio', { name: 'EN' }));
    expect(screen.getByText('=SUM(A1:A3)')).toBeInTheDocument();
  });
});

describe('sandbox', () => {
  test('empty sandbox with every feature', () => {
    setup('#/bac-a-sable');
    expect(screen.getByRole('heading', { name: /Bac à sable/ })).toBeInTheDocument();
    expect(screen.getByRole('button', { name: 'Trier…' })).toBeEnabled();
    expect(screen.getAllByRole('columnheader').length).toBe(27);
  });
  test('module data, autosave and reset', async () => {
    const { user, backend } = setup('#/bac-a-sable/demo');
    expect(await screen.findByRole('gridcell', { name: /^A1, 42/ })).toBeInTheDocument();
    expect(screen.getByRole('link', { name: '← Revenir au module' })).toHaveAttribute(
      'href',
      '#/module/demo',
    );
    await user.click(screen.getByRole('gridcell', { name: /^B1,/ }));
    await user.keyboard('9{Enter}');
    await waitFor(() => expect(backend.getItem(KEYS.sandbox('demo'))).not.toBeNull(), { timeout: 2000 });
    await user.click(screen.getByRole('button', { name: /Réinitialiser/ }));
    await user.click(screen.getByRole('button', { name: 'Oui, réinitialiser' }));
    expect(screen.getByRole('gridcell', { name: /^B1, vide/ })).toBeInTheDocument();
  });
});

describe('progress page', () => {
  test('summary, export and import with merge', async () => {
    const { user, backend } = setup('#/progression');
    expect(screen.getByRole('heading', { name: 'Ma progression' })).toBeInTheDocument();
    expect(screen.getByText(/Débutant 0\/3/)).toBeInTheDocument();
    expect(screen.getByRole('button', { name: /Exporter ma progression/ })).toBeInTheDocument();
    const data = {
      format: 'xltrainer-progress',
      schemaVersion: 1,
      exportedAt: '2026-03-15T00:00:00Z',
      prefs: { functionLanguage: 'fr' },
      progress: {
        modules: {
          demo: {
            version: '1.0.0',
            currentStep: 2,
            totalSteps: 3,
            startedAt: '',
            updatedAt: '',
            completedAt: '2026-03-15T00:00:00Z',
            exercises: { total: { status: 'passed', attempts: 1, hintsUsed: 0, solutionViewed: false } },
          },
        },
      },
    };
    const file = new File([JSON.stringify(data)], 'p.json', { type: 'application/json' });
    await user.upload(screen.getByLabelText(/Importer une progression/), file);
    expect(await screen.findByText(/1 module, 1 exercice réussi/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: 'Importer' }));
    expect(await screen.findByText(/Débutant 1\/3/)).toBeInTheDocument();
    expect(JSON.parse(backend.getItem(KEYS.progress)!).modules.demo.completedAt).toBeTruthy();
  });
  test('an invalid file shows a message', async () => {
    const { user } = setup('#/progression');
    await user.upload(screen.getByLabelText(/Importer une progression/), new File(['{'], 'p.json'));
    expect(await screen.findByRole('alert')).toHaveTextContent(/fichier/);
  });
  test('erase everything with confirmation', async () => {
    const backend = memoryBackend();
    backend.setItem(
      KEYS.progress,
      JSON.stringify({
        modules: {
          demo: {
            version: '1.0.0',
            currentStep: 0,
            totalSteps: 3,
            startedAt: '',
            updatedAt: '',
            exercises: {},
            completedAt: 'x',
          },
        },
      }),
    );
    const { user } = setup('#/progression', backend);
    expect(screen.getByText(/Débutant 1\/3/)).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Tout effacer/ }));
    await user.click(screen.getByRole('button', { name: 'Oui, tout effacer' }));
    expect(screen.getByText(/Débutant 0\/3/)).toBeInTheDocument();
  });
});

describe('routing', () => {
  test('hash changes switch screens', async () => {
    setup('#/');
    act(() => {
      window.location.hash = '#/progression';
      fireEvent(window, new HashChangeEvent('hashchange'));
    });
    expect(await screen.findByRole('heading', { name: 'Ma progression' })).toBeInTheDocument();
  });
});

describe('accessibility', () => {
  test.each([
    ['catalogue', '#/', /Parcours Débutant/],
    ['explanation step', '#/module/demo', /Additionner/],
    ['exercise step', '#/module/demo/etape/2', /Le total/],
    ['quiz step', '#/module/demo/etape/3', /Une question/],
    ['progress page', '#/progression', /Ma progression/],
  ])('no axe violations on the %s', async (_, hash, heading) => {
    const { container } = setup(hash);
    await screen.findByRole('heading', { name: heading });
    const results = await axe.run(container, { rules: { 'color-contrast': { enabled: false } } });
    expect(
      results.violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target.join(' ')).join(', ')}`),
    ).toEqual([]);
  });
});

describe('review fixes (PR 4)', () => {
  test('focus moves into a confirmation and back to its trigger on cancel (finding 11)', async () => {
    const { user } = setup('#/module/demo/etape/2');
    await screen.findByText('Le total');
    await user.click(screen.getByRole('button', { name: /Recommencer/ }));
    expect(screen.getByRole('button', { name: 'Oui, recommencer' })).toHaveFocus();
    await user.click(screen.getByRole('button', { name: 'Non, garder' }));
    expect(screen.getByRole('button', { name: /Recommencer/ })).toHaveFocus();
  });
  test('the same feedback twice is announced again (finding 12)', async () => {
    const { user } = setup('#/module/demo/etape/2');
    await screen.findByText('Le total');
    await user.click(screen.getByRole('button', { name: 'Vérifier' }));
    const first = screen.getByTestId('feedback').firstElementChild;
    await user.click(screen.getByRole('button', { name: 'Vérifier' }));
    expect(screen.getByTestId('feedback').firstElementChild).not.toBe(first);
  });
  test('a draft from another module version is not restored (finding 14)', async () => {
    const backend = memoryBackend();
    backend.setItem(
      KEYS.draft('demo', 'total'),
      JSON.stringify({
        moduleVersion: '0.9.0',
        sheet: { version: 1, sheets: { Feuil1: { A4: { v: 99 } } } },
      }),
    );
    setup('#/module/demo/etape/2', backend);
    await screen.findByText('Le total');
    expect(screen.getByRole('gridcell', { name: /^A4, vide/ })).toBeInTheDocument();
  });
  test('a draft of the current version is restored', async () => {
    const backend = memoryBackend();
    backend.setItem(
      KEYS.draft('demo', 'total'),
      JSON.stringify({
        moduleVersion: '1.0.0',
        sheet: { version: 1, sheets: { Feuil1: { A4: { v: 99 } } } },
      }),
    );
    setup('#/module/demo/etape/2', backend);
    await screen.findByText('Le total');
    expect(screen.getByRole('gridcell', { name: /^A4, 99/ })).toBeInTheDocument();
  });
  test('"Refaire les exercices" clears the module drafts (finding 14)', async () => {
    const backend = memoryBackend();
    backend.setItem(KEYS.draft('demo', 'total'), JSON.stringify({ moduleVersion: '1.0.0', sheet: {} }));
    const { user } = setup('#/module/demo/fin', backend);
    await user.click(screen.getByRole('button', { name: 'Refaire les exercices' }));
    expect(backend.getItem(KEYS.draft('demo', 'total'))).toBeNull();
    expect(window.location.hash).toBe('#/module/demo/etape/1');
  });
  test('progress written by another tab is picked up (finding 5)', () => {
    const { backend } = setup('#/progression');
    expect(screen.getByText(/Débutant 0\/3/)).toBeInTheDocument();
    const data = {
      modules: {
        demo: {
          version: '1.0.0',
          currentStep: 0,
          totalSteps: 3,
          startedAt: '',
          updatedAt: '',
          exercises: {},
          completedAt: 'x',
        },
      },
    };
    backend.setItem(KEYS.progress, JSON.stringify(data));
    act(() => {
      window.dispatchEvent(new StorageEvent('storage', { key: KEYS.progress }));
    });
    expect(screen.getByText(/Débutant 1\/3/)).toBeInTheDocument();
  });
  test('challenge: tasks in order, per-task hints, progress kept after reload (finding 15)', async () => {
    const { user, backend, unmount } = setup('#/module/defi');
    await screen.findByText('Le défi');
    expect(screen.getByRole('button', { name: 'Vérifier la tâche 1' })).toBeInTheDocument();
    await user.click(screen.getByRole('button', { name: /Un indice pour cette tâche/ }));
    expect(screen.getByText('SOMME')).toBeInTheDocument();
    await user.click(screen.getByRole('gridcell', { name: /^A3,/ }));
    await user.keyboard('=SOMME(A1:A2){Enter}');
    await user.click(screen.getByRole('button', { name: 'Vérifier la tâche 1' }));
    expect(screen.getByRole('button', { name: 'Vérifier la tâche 2' })).toBeInTheDocument();
    unmount();
    setup('#/module/defi', backend);
    await screen.findByText('Le défi');
    expect(screen.getByRole('button', { name: 'Vérifier la tâche 2' })).toBeInTheDocument();
    await user.type(screen.getByLabelText(/Ta réponse/), '3');
    await user.click(screen.getByRole('button', { name: 'Vérifier la tâche 2' }));
    expect(screen.getByTestId('feedback')).toHaveTextContent('Bravo');
    expect(JSON.parse(backend.getItem(KEYS.progress)!).modules.defi.exercises.defi.status).toBe('passed');
  });
});
