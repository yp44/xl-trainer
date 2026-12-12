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
import { applyCells, createSheetStore, restoreWorkbook, serializeWorkbook } from '../../sdk/sheet';
import { Spreadsheet } from '../../simulator/Spreadsheet';
import type { WorkbookStore } from '../../workbook/store';
import { useShell } from '../context';
import type { RegistryEntry } from '../registry/registry';
import { withToday } from './sheets';

const DRAFT_DELAY = 500;

const READ_ONLY = {
  edit: false,
  formulas: false,
  fillHandle: false,
  copyPaste: false,
  autosum: false,
  autocomplete: false,
} as const;

function Confirm({
  question,
  yes,
  onYes,
  onNo,
}: {
  question: string;
  yes: string;
  onYes: () => void;
  onNo: () => void;
}) {
  return (
    <div className="confirm" role="group" aria-label={question}>
      <p>{question}</p>
      <button type="button" className="primary" onClick={onYes}>
        {yes}
      </button>{' '}
      <button type="button" onClick={onNo}>
        Annuler
      </button>
    </div>
  );
}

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

  const makeStore = (withDraft: boolean): WorkbookStore | null => {
    const spec = exercise.type === 'quiz' ? exercise.sheet : exercise.sheet;
    if (!spec) return null;
    const features = exercise.type === 'quiz' ? READ_ONLY : exercise.features;
    const s = createSheetStore(withToday(spec, today), { language, ...(features ? { features } : {}) });
    if (withDraft && editable) {
      const draft = storage.get(draftKey);
      if (draft !== undefined && !restoreWorkbook(s.wb, draft)) storage.remove(draftKey);
    }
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
  const [taskIndex, setTaskIndex] = useState(0);
  const [tasksDone, setTasksDone] = useState<boolean[]>(() =>
    exercise.type === 'challenge' ? exercise.tasks.map(() => saved?.status === 'passed') : [],
  );
  const [answer, setAnswer] = useState('');
  const timer = useRef<ReturnType<typeof setTimeout> | null>(null);

  useEffect(() => store?.setLanguage(language), [store, language]);

  // Draft: saved 500 ms after the last change, and right away when leaving the exercise.
  useEffect(() => {
    if (!store || !editable) return;
    const save = () => {
      timer.current = null;
      storage.set(draftKey, serializeWorkbook(store.wb));
    };
    const unsubscribe = store.wb.subscribe(() => {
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
  }, [store, editable, storage, draftKey]);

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
      r = validateFormula(exercise, store);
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
      if (r.ok) {
        const next = done.findIndex((d, i) => !d && i > taskIndex);
        const first = done.findIndex((d) => !d);
        if (next >= 0 || first >= 0) {
          setTaskIndex(next >= 0 ? next : first);
          setAnswer('');
        }
      }
    }
    setResult(r);
    setAttempted(true);
    progress.recordAttempt(moduleId, version, exercise.id, passed);
  };

  const showHint = () => {
    setHintsShown((n) => Math.min(n + 1, exercise.hints.length));
    progress.recordHint(moduleId, version, exercise.id);
  };

  const showSolution = () => {
    setConfirm(null);
    setSolution(true);
    progress.recordSolutionViewed(moduleId, version, exercise.id);
  };

  const applySolution = () => {
    if (!store) return;
    for (const a of exercise.solution.apply ?? []) {
      if ('set' in a) applyCells(store.wb, store.sheet, a.set);
      else store.goTo(a.select);
    }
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
    setSolution(false);
    if (exercise.type === 'challenge') {
      setTasksDone(exercise.tasks.map(() => false));
      setTaskIndex(0);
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
              <button type="button" className="link" onClick={() => setTaskIndex(i)}>
                <RichText text={t.kind === 'answer' ? t.question : t.instructions} />
              </button>
              {tasksDone[i] && <span className="visually-hidden"> (réussie)</span>}
            </li>
          ))}
        </ol>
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
            {result && <FeedbackList items={result.feedback} />}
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
            <button type="button" onClick={() => setConfirm('solution')}>
              Voir la solution
            </button>
          )}
          {confirm === 'solution' && (
            <Confirm
              question="Tu veux vraiment voir la solution ? Tu pourras refaire l'exercice ensuite."
              yes="Oui, voir la solution"
              onYes={showSolution}
              onNo={() => setConfirm(null)}
            />
          )}
          {solution && (
            <div className="exercise-solution">
              <h3>Solution</h3>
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
                onNo={() => setConfirm(null)}
              />
            ) : (
              <button type="button" onClick={() => setConfirm('restart')}>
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
