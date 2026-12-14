/**
 * Runs one exercise (docs/UX.md §5.2-5.4): sheet, Check, progressive hints, solution, restart,
 * and the sheet draft saved 500 ms after each change.
 */
import { useEffect, useRef, useState, type ReactNode } from 'react';
import { KEYS } from '../../persistence/storage';
import type { Exercise, Feedback, QuizExercise, ValidationResult } from '../../sdk/exercises/types';
import {
  validateChallengeTask,
  validateFormula,
  validateManipulation,
  validateQuiz,
} from '../../sdk/exercises/validate';
import { ModuleHostContext } from '../../sdk/host';
import { RichText } from '../../sdk/richText';
import { ChartPreview } from '../../sdk/charts';
import { applySolution as applySolutionActions } from '../../sdk/exercises/solution';
import { createSheetStore, restoreStore, serializeStore } from '../../sdk/sheet';
import { Spreadsheet } from '../../simulator/Spreadsheet';
import type { WorkbookStore } from '../../workbook/store';
import { useShell } from '../context';
import type { RegistryEntry } from '../registry/registry';
import { withToday } from './sheets';
import { Confirm } from '../Confirm';

const DRAFT_DELAY = 500;

interface Draft {
  moduleVersion: string;
  sheet: unknown;
  /** Challenge tasks already done. */
  tasks?: boolean[];
}

/** Hints of the current challenge task, revealed one by one. */
function TaskHints({ hints }: { hints: string[] }) {
  const [shown, setShown] = useState(0);
  return (
    <div className="exercise-hints">
      {shown > 0 && (
        <ol>
          {hints.slice(0, shown).map((h, i) => (
            <li key={i}>
              <RichText text={h} />
            </li>
          ))}
        </ol>
      )}
      <button type="button" onClick={() => setShown((n) => n + 1)} disabled={shown >= hints.length}>
        💡 Un indice pour cette tâche
      </button>
    </div>
  );
}

const READ_ONLY = {
  edit: false,
  formulas: false,
  fillHandle: false,
  copyPaste: false,
  autosum: false,
  autocomplete: false,
} as const;

function FeedbackList({ items }: { items: Feedback[] }) {
  return (
    <>
      {items.map((f, i) => (
        <p key={i} className={`feedback feedback-${f.kind}`}>
          <span aria-hidden="true">{f.kind === 'success' ? '✔ ' : f.kind === 'error' ? '✗ ' : 'ℹ '}</span>
          <RichText text={f.message} />
        </p>
      ))}
    </>
  );
}

export function ExerciseRunner({ entry, exercise }: { entry: RegistryEntry; exercise: Exercise }) {
  const { storage, progress, language, today } = useShell();
  const moduleId = entry.id;
  const version = entry.manifest.version;
  const draftKey = KEYS.draft(moduleId, exercise.id);
  const hasSheet = exercise.type !== 'quiz' || !!exercise.sheet;
  const editable = exercise.type !== 'quiz';

  // The draft is tied to the module version: a draft of other content is dropped.
  const [initialDraft] = useState((): Draft | undefined => {
    if (!editable) return undefined;
    const d = storage.get(draftKey) as Partial<Draft> | undefined;
    if (d && d.moduleVersion === version && d.sheet !== undefined) return d as Draft;
    if (d !== undefined) storage.remove(draftKey);
    return undefined;
  });

  const makeStore = (withDraft: boolean): WorkbookStore | null => {
    const spec = exercise.type === 'quiz' ? exercise.sheet : exercise.sheet;
    if (!spec) return null;
    const features = exercise.type === 'quiz' ? READ_ONLY : exercise.features;
    const s = createSheetStore(withToday(spec, today), { language, ...(features ? { features } : {}) });
    if (withDraft && initialDraft && !restoreStore(s, initialDraft.sheet)) storage.remove(draftKey);
    return s;
  };

  const [store, setStore] = useState<WorkbookStore | null>(() => makeStore(true));
  const saved = progress.get(moduleId)?.exercises[exercise.id];
  const [result, setResult] = useState<ValidationResult | null>(null);
  const [attempted, setAttempted] = useState((saved?.attempts ?? 0) > 0);
  const [hintsShown, setHintsShown] = useState(Math.min(saved?.hintsUsed ?? 0, exercise.hints.length));
  const [confirm, setConfirm] = useState<'solution' | 'restart' | null>(null);
  const [solution, setSolution] = useState(false);
  const [selected, setSelected] = useState<string[]>([]);
  const [tasksDone, setTasksDone] = useState<boolean[]>(() => {
    if (exercise.type !== 'challenge') return [];
    const fromDraft = initialDraft?.tasks;
    if (fromDraft && fromDraft.length === exercise.tasks.length) return fromDraft.map(Boolean);
    return exercise.tasks.map(() => saved?.status === 'passed');
  });
  // Challenge tasks are done in order: the current task is the first one not done yet.
  const firstUndone = tasksDone.findIndex((d) => !d);
  const taskIndex = firstUndone >= 0 ? firstUndone : Math.max(tasksDone.length - 1, 0);
  const tasksRef = useRef(tasksDone);
  const [answer, setAnswer] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);
  const [attempt, setAttempt] = useState(0);
  // Focus to restore after a confirmation closes (the trigger, or the solution).
  const refocus = useRef<'solution' | 'restart' | 'solution-shown' | null>(null);
  const solutionTrigger = useRef<HTMLButtonElement>(null);
  const restartTrigger = useRef<HTMLButtonElement>(null);
  const solutionHeading = useRef<HTMLHeadingElement>(null);
  useEffect(() => {
    const target = refocus.current;
    if (!target) return;
    refocus.current = null;
    ({ solution: solutionTrigger, restart: restartTrigger, 'solution-shown': solutionHeading })[
      target
    ].current?.focus();
  });

  useEffect(() => store?.setLanguage(language), [store, language]);

  // Draft: saved 500 ms after the last change, and right away when leaving the exercise.
  useEffect(() => {
    if (!store || !editable) return;
    const save = () => {
      timer.current = null;
      const draft: Draft = { moduleVersion: version, sheet: serializeStore(store) };
      if (tasksRef.current.length) draft.tasks = tasksRef.current;
      storage.set(draftKey, draft);
    };
    const unsubscribe = store.subscribeContent(() => {
      if (timer.current) clearTimeout(timer.current);
      timer.current = setTimeout(save, DRAFT_DELAY);
    });
    return () => {
      unsubscribe();
      if (timer.current) {
        clearTimeout(timer.current);
        save();
      }
    };
  }, [store, editable, storage, draftKey, version]);

  // Challenge progress is saved with the draft as soon as a task is done.
  useEffect(() => {
    if (tasksRef.current === tasksDone) return;
    tasksRef.current = tasksDone;
    if (!store) return;
    storage.set(draftKey, { moduleVersion: version, sheet: serializeStore(store), tasks: tasksDone });
  }, [tasksDone, store, storage, draftKey, version]);

  const check = () => {
    let r: ValidationResult;
    let passed: boolean;
    if (exercise.type === 'quiz') {
      r = validateQuiz(exercise, selected);
      if (!selected.length) return setResult(r);
      passed = r.ok;
    } else if (!store) {
      return;
    } else if (exercise.type === 'formula') {
      r = validateFormula(exercise, store, { spec: withToday(exercise.sheet, today) });
      passed = r.ok;
    } else if (exercise.type === 'manipulation') {
      r = validateManipulation(exercise, store);
      passed = r.ok;
    } else {
      const task = exercise.tasks[taskIndex]!;
      r = validateChallengeTask(exercise, taskIndex, store, task.kind === 'answer' ? answer : undefined);
      const done = tasksDone.map((d, i) => d || (i === taskIndex && r.ok));
      setTasksDone(done);
      passed = done.every(Boolean);
      if (r.ok) setAnswer('');
    }
    setResult(r);
    setAttempt((n) => n + 1);
    setAttempted(true);
    progress.recordAttempt(moduleId, version, exercise.id, passed);
  };

  const showHint = () => {
    setHintsShown((n) => Math.min(n + 1, exercise.hints.length));
    progress.recordHint(moduleId, version, exercise.id);
  };

  const showSolution = () => {
    refocus.current = 'solution-shown';
    setConfirm(null);
    setSolution(true);
    progress.recordSolutionViewed(moduleId, version, exercise.id);
  };

  const applySolution = () => {
    if (!store) return;
    const actions = exercise.solution.apply ?? [];
    // Inserting rows or renaming sheets cannot be replayed over the student's own changes: the
    // solution then starts from the exercise's sheet.
    const structural = actions.some((a) => !('set' in a) && !('select' in a) && !('filter' in a));
    const target = structural ? makeStore(false) : store;
    if (!target) return;
    try {
      applySolutionActions(target, actions);
    } catch (e) {
      console.error('Solution', e);
      return;
    }
    if (target !== store) setStore(target);
    if (exercise.type === 'quiz') setSelected(exercise.correct);
  };

  const restart = () => {
    if (timer.current) clearTimeout(timer.current);
    timer.current = null;
    storage.remove(draftKey);
    setStore(makeStore(false));
    setResult(null);
    setSelected([]);
    setAnswer('');
    setConfirm(null);
    refocus.current = 'restart';
    setSolution(false);
    if (exercise.type === 'challenge') {
      setTasksDone(exercise.tasks.map(() => false));
    }
  };

  const canSeeSolution = attempted || (exercise.hints.length > 0 && hintsShown >= exercise.hints.length);
  const host = store ? { highlightCell: (a: string) => void store.goTo(a) } : {};
  const passed = saved?.status === 'passed';

  let body: ReactNode = null;
  let checkLabel = 'Vérifier';
  if (exercise.type === 'formula' || exercise.type === 'manipulation') {
    body = exercise.instructions ? (
      <p className="exercise-instructions">
        <RichText text={exercise.instructions} />
      </p>
    ) : null;
  } else if (exercise.type === 'quiz') {
    body = <QuizChoices exercise={exercise} selected={selected} onChange={setSelected} />;
  } else {
    const task = exercise.tasks[taskIndex]!;
    checkLabel = `Vérifier la tâche ${taskIndex + 1}`;
    body = (
      <>
        <p className="exercise-instructions">
          <RichText text={exercise.context} />
        </p>
        <ol className="challenge-tasks">
          {exercise.tasks.map((t, i) => (
            <li
              key={i}
              aria-current={i === taskIndex ? 'step' : undefined}
              className={tasksDone[i] ? 'task-done' : ''}
            >
              <span aria-hidden="true">{tasksDone[i] ? '✔ ' : i === taskIndex ? '▶ ' : '○ '}</span>
              <RichText text={t.kind === 'answer' ? t.question : t.instructions} />
              {tasksDone[i] && <span className="visually-hidden"> (réussie)</span>}
            </li>
          ))}
        </ol>
        {(task.hints?.length ?? 0) > 0 && !tasksDone[taskIndex] && (
          <TaskHints key={taskIndex} hints={task.hints ?? []} />
        )}
        {task.kind === 'answer' && (
          <label className="challenge-answer">
            Ta réponse{' '}
            <input
              value={answer}
              onChange={(e) => setAnswer(e.target.value)}
              onKeyDown={(e) => {
                if (e.key === 'Enter') check();
              }}
            />
          </label>
        )}
      </>
    );
  }

  const kind = { formula: 'Exercice', manipulation: 'Exercice', challenge: 'Défi', quiz: 'Question' }[
    exercise.type
  ];

  return (
    <ModuleHostContext.Provider value={host}>
      <div className="module-body">
        <div className="module-text exercise">
          <h2>
            <span className="exercise-kind">{kind}</span> {exercise.title}
          </h2>
          {passed && <p className="exercise-passed">✔ Exercice déjà réussi</p>}
          {body}
          <button type="button" className="primary" onClick={check}>
            {checkLabel}
          </button>
          <div data-testid="feedback" aria-live="polite" className="exercise-feedback">
            {/* A new node per check, so a repeated message is announced again. */}
            {result && (
              <div key={attempt}>
                <FeedbackList items={result.feedback} />
              </div>
            )}
          </div>
          {exercise.hints.length > 0 && (
            <div className="exercise-hints">
              {hintsShown > 0 && (
                <ol>
                  {exercise.hints.slice(0, hintsShown).map((h, i) => (
                    <li key={i}>
                      <RichText text={h} />
                    </li>
                  ))}
                </ol>
              )}
              <p>{`Indices utilisés : ${hintsShown}/${exercise.hints.length}`}</p>
              <button type="button" onClick={showHint} disabled={hintsShown >= exercise.hints.length}>
                💡 Un indice
              </button>
            </div>
          )}
          {canSeeSolution && !solution && confirm !== 'solution' && (
            <button ref={solutionTrigger} type="button" onClick={() => setConfirm('solution')}>
              Voir la solution
            </button>
          )}
          {confirm === 'solution' && (
            <Confirm
              question="Tu veux vraiment voir la solution ? Tu pourras refaire l'exercice ensuite."
              yes="Oui, voir la solution"
              onYes={showSolution}
              onNo={() => {
                refocus.current = 'solution';
                setConfirm(null);
              }}
            />
          )}
          {solution && (
            <div className="exercise-solution">
              <h3 ref={solutionHeading} tabIndex={-1}>
                Solution
              </h3>
              <p>
                <RichText text={exercise.solution.explanation} />
              </p>
              {((exercise.solution.apply?.length ?? 0) > 0 || exercise.type === 'quiz') && (
                <button type="button" onClick={applySolution}>
                  {exercise.type === 'quiz' ? 'Cocher la bonne réponse' : 'Appliquer dans la feuille'}
                </button>
              )}
            </div>
          )}
          <div className="exercise-restart">
            {confirm === 'restart' ? (
              <Confirm
                question="Recommencer l'exercice ? La feuille reprend son état de départ."
                yes="Oui, recommencer"
                onYes={restart}
                onNo={() => {
                  refocus.current = 'restart';
                  setConfirm(null);
                }}
              />
            ) : (
              <button ref={restartTrigger} type="button" onClick={() => setConfirm('restart')}>
                ↺ Recommencer l'exercice
              </button>
            )}
          </div>
        </div>
        {hasSheet && store && (
          <div className="module-sheet">
            <Spreadsheet
              store={store}
              label={`Feuille de l'exercice : ${exercise.title}`}
              marked={result?.wrongCells ?? []}
            />
          </div>
        )}
      </div>
    </ModuleHostContext.Provider>
  );
}

function QuizChoices({
  exercise,
  selected,
  onChange,
}: {
  exercise: QuizExercise;
  selected: string[];
  onChange: (ids: string[]) => void;
}) {
  const [order] = useState(() => {
    const ids = exercise.choices.map((c) => c.id);
    if (!exercise.shuffle) return ids;
    for (let i = ids.length - 1; i > 0; i--) {
      const j = Math.floor(Math.random() * (i + 1));
      [ids[i], ids[j]] = [ids[j]!, ids[i]!];
    }
    return ids;
  });
  const qid = `quiz-${exercise.id}`;
  return (
    <>
      <p id={qid} className="exercise-instructions">
        <RichText text={exercise.question} />
      </p>
      {exercise.chart && <ChartPreview chart={exercise.chart} />}
      <div role={exercise.multiple ? 'group' : 'radiogroup'} aria-labelledby={qid} className="quiz-choices">
        {order.map((id) => {
          const c = exercise.choices.find((x) => x.id === id)!;
          const checked = selected.includes(id);
          return (
            <label key={id} className="quiz-choice">
              <input
                type={exercise.multiple ? 'checkbox' : 'radio'}
                name={qid}
                checked={checked}
                onChange={() =>
                  onChange(
                    exercise.multiple
                      ? checked
                        ? selected.filter((s) => s !== id)
                        : [...selected, id]
                      : [id],
                  )
                }
              />{' '}
              <RichText text={c.label} />
            </label>
          );
        })}
      </div>
    </>
  );
}
