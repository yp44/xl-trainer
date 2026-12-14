/** Module page (docs/UX.md §5): one step at a time, explanation or exercise. */
import { useEffect, useState } from 'react';
import { majorVersion } from '../../sdk/manifest';
import { moduleStatus } from '../../persistence/progress';
import type { StepDefinition } from '../../sdk/module';
import { DemoSheet, OpenSandbox } from '../../sdk/content';
import { ChartPreview } from '../../sdk/charts';
import { ModuleHostContext } from '../../sdk/host';
import { useShell } from '../context';
import type { RegistryEntry } from '../registry/registry';
import { href, navigate } from '../router';
import { ErrorBoundary } from './ErrorBoundary';
import { ExerciseRunner } from './ExerciseRunner';
import { useModule } from './useModule';
import { withToday } from './sheets';

export function ModuleError({ title, problems }: { title: string; problems?: string[] }) {
  return (
    <div className="module-error" role="alert">
      <p>{`Le module « ${title} » a rencontré un problème. Ta progression est conservée.`}</p>
      {import.meta.env.DEV && problems && problems.length > 0 && (
        <ul className="module-problems">
          {problems.map((p, i) => (
            <li key={i}>{p}</li>
          ))}
        </ul>
      )}
      <a href={href.catalogue()}>Retour au catalogue</a>
    </div>
  );
}

export function ModuleNotFound() {
  return (
    <main className="app-main">
      <h1>Module introuvable</h1>
      <p>
        Ce module n'existe pas ou a été retiré. <a href={href.catalogue()}>Retour au catalogue</a>
      </p>
    </main>
  );
}

export function ModulePage({ id, step }: { id: string; step?: number }) {
  const { registry } = useShell();
  const entry = registry.modules.find((e) => e.id === id);
  if (!entry) return <ModuleNotFound />;
  return <LoadedModulePage entry={entry} {...(step ? { step } : {})} />;
}

function LoadedModulePage({ entry, step }: { entry: RegistryEntry; step?: number }) {
  const { registry, progress } = useShell();
  const m = entry.manifest;
  const state = useModule(entry);
  const [prereqDismissed, setPrereqDismissed] = useState(false);
  const total = state.status === 'ready' ? state.def.steps.length : 0;
  const saved = progress.get(m.id);
  const resumeIndex =
    saved && majorVersion(saved.version) === majorVersion(m.version) ? saved.currentStep : 0;
  const index = total ? Math.min(Math.max((step ?? resumeIndex + 1) - 1, 0), total - 1) : 0;

  useEffect(() => {
    if (total) progress.visitStep(m.id, m.version, index, total);
  }, [progress, m.id, m.version, index, total]);

  const missing = m.prerequisites
    .filter(
      (p) =>
        moduleStatus(progress.get(p), registry.modules.find((e) => e.id === p)?.manifest.version ?? '1.0.0')
          .state !== 'done',
    )
    .map((p) => registry.modules.find((e) => e.id === p))
    .filter((e): e is RegistryEntry => !!e);

  return (
    <main className="app-main module-page">
      <div className="module-head">
        <h1>{m.title}</h1>
        {total > 0 && (
          <div className="module-progress">
            <span>{`Étape ${index + 1} sur ${total}`}</span>
            <div
              role="progressbar"
              aria-label="Progression dans le module"
              aria-valuemin={1}
              aria-valuemax={total}
              aria-valuenow={index + 1}
              className="module-progressbar"
            >
              <div style={{ width: `${((index + 1) / total) * 100}%` }} />
            </div>
          </div>
        )}
      </div>
      {missing.length > 0 && !prereqDismissed && (
        <div className="app-banner app-banner-info">
          <p>{`Ce module suppose que tu connais : ${missing.map((e) => e.manifest.title).join(', ')}.`}</p>
          <a href={href.module(missing[0]!.id)}>Voir ce module</a>
          <button type="button" onClick={() => setPrereqDismissed(true)}>
            Continuer quand même
          </button>
        </div>
      )}
      {state.status === 'loading' && <p role="status">Chargement du module…</p>}
      {state.status === 'error' && <ModuleError title={m.title} problems={state.problems} />}
      {state.status === 'ready' && (
        <>
          <ErrorBoundary key={state.def.steps[index]!.id} fallback={<ModuleError title={m.title} />}>
            <StepView entry={entry} step={state.def.steps[index]!} hasSandbox={!!state.def.sandbox} />
          </ErrorBoundary>
          <nav className="module-nav" aria-label="Étapes">
            {index > 0 ? (
              <button type="button" onClick={() => navigate(href.module(m.id, index))}>
                ← Précédent
              </button>
            ) : (
              <span />
            )}
            {index < total - 1 ? (
              <button
                type="button"
                className="primary"
                onClick={() => navigate(href.module(m.id, index + 2))}
              >
                Suivant →
              </button>
            ) : (
              <button
                type="button"
                className="primary"
                onClick={() => {
                  progress.completeModule(m.id, m.version);
                  navigate(href.moduleEnd(m.id));
                }}
              >
                Terminer
              </button>
            )}
          </nav>
        </>
      )}
    </main>
  );
}

function StepView({
  entry,
  step,
  hasSandbox,
}: {
  entry: RegistryEntry;
  step: StepDefinition;
  hasSandbox: boolean;
}) {
  const { today } = useShell();
  const host = { openSandbox: () => navigate(href.sandbox(entry.id)) };
  if (step.kind === 'exercise')
    return <ExerciseRunner key={step.exercise.id} entry={entry} exercise={step.exercise} />;
  const { Component } = step;
  return (
    <ModuleHostContext.Provider value={host}>
      <div className="module-body">
        <div className="module-text">
          <Component />
          {hasSandbox && <OpenSandbox />}
        </div>
        {(step.demo || step.charts?.length) && (
          <div className="module-sheet">
            {step.demo && <DemoSheet spec={withToday(step.demo, today)} />}
            {step.charts?.map((c, i) => (
              <ChartPreview key={i} chart={c} />
            ))}
          </div>
        )}
      </div>
    </ModuleHostContext.Provider>
  );
}
