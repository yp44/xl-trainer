/**
 * Checks a module definition when the module is loaded (docs/MODULE_SDK.md §7, step 5). Every
 * canonical formula of the module is parsed: one error makes the whole module invalid.
 */
import { buildValidation, type DvInput } from '../workbook/validation';
import { buildRule, CF_KINDS, CF_STYLES, type CfKind, type CfStyleId } from '../workbook/conditional';
import { formatAddress, parseAddress, parseArea } from '../engine/address';
import { parseFormula } from '../engine/formula';
import { lookupFunction } from '../engine/locale/functions';
import { chartIssues, type ChartSpec } from './charts';
import type { ChallengeTask, Exercise, FormulaTask, SheetCheck, SolutionAction } from './exercises/types';
import { createSheetStore, type CellSpec, type SheetSpec } from './sheet';

const isObject = (x: unknown): x is Record<string, unknown> => typeof x === 'object' && x !== null;

class Checker {
  problems: string[] = [];

  add(where: string, message: string): void {
    this.problems.push(`${where} : ${message}`);
  }

  formula(where: string, f: unknown): void {
    if (typeof f !== 'string' || !f.startsWith('=')) {
      this.add(where, `formule attendue (commençant par « = »), reçu ${JSON.stringify(f)}`);
      return;
    }
    const r = parseFormula(f, 'en');
    if (!r.ok) this.add(where, `formule canonique invalide ${f} (${r.error.hint ?? r.error.message})`);
  }

  cell(where: string, addr: string, spec: CellSpec): void {
    if (!parseAddress(addr)) this.add(where, `adresse invalide ${addr}`);
    const v = isObject(spec) ? spec.v : spec;
    if (typeof v === 'string' && v.startsWith('=')) this.formula(`${where} ${addr}`, v);
    if (isObject(spec) && spec.en !== undefined) {
      if (typeof spec.en === 'string' && spec.en.startsWith('='))
        this.add(`${where} ${addr}`, 'en ne peut pas être une formule (les formules sont canoniques)');
      else if (typeof spec.en !== typeof v || (typeof v === 'string' && v.startsWith('=')))
        this.add(`${where} ${addr}`, 'en doit avoir le même type de valeur que v');
    }
  }

  cells(where: string, cells: unknown): void {
    if (!isObject(cells)) return this.add(where, 'cellules manquantes');
    for (const [addr, spec] of Object.entries(cells)) this.cell(where, addr, spec as CellSpec);
  }

  address(where: string, a: unknown): void {
    if (typeof a !== 'string' || !parseAddress(a.replace(/\$/g, '')))
      this.add(where, `adresse invalide ${String(a)}`);
  }

  range(where: string, a: unknown): void {
    if (typeof a !== 'string' || !parseArea(a.replace(/\$/g, '')))
      this.add(where, `plage invalide ${String(a)}`);
  }

  functionName(where: string, name: unknown): void {
    if (typeof name !== 'string' || lookupFunction(name, 'en').status === 'unknown')
      this.add(where, `fonction inconnue ${String(name)} (nom canonique anglais attendu)`);
  }

  sheet(where: string, spec: unknown): void {
    if (!isObject(spec)) return this.add(where, 'feuille manquante');
    const s = spec as unknown as SheetSpec;
    const before = this.problems.length;
    if (!Number.isInteger(s.rows) || s.rows < 1 || !Number.isInteger(s.cols) || s.cols < 1)
      this.add(where, 'taille de grille invalide');
    this.cells(where, s.cells);
    if (isObject(s.cells))
      for (const addr of Object.keys(s.cells)) {
        const p = parseAddress(addr);
        if (p && (p.row >= s.rows || p.col >= s.cols))
          this.add(where, `${addr} est hors de la grille (${s.rows} lignes, ${s.cols} colonnes)`);
      }
    for (const [i, x] of (s.extraSheets ?? []).entries()) this.sheet(`${where} (feuille ${i + 2})`, x);
    for (const r of s.locked ?? []) this.range(`${where} locked`, r);
    for (const r of Object.keys(s.formats ?? {})) this.range(`${where} formats`, r);
    if (this.problems.length > before) return;
    try {
      createSheetStore(s, { language: 'fr' });
      createSheetStore(s, { language: 'en' });
    } catch (e) {
      this.add(where, e instanceof Error ? e.message : String(e));
    }
  }

  apply(
    where: string,
    actions: SolutionAction[] | undefined,
    features?: {
      filter?: boolean;
      insertDelete?: boolean;
      sheets?: boolean;
      names?: boolean;
      conditional?: boolean;
      validation?: boolean;
      tables?: boolean;
      pivot?: boolean;
    },
    sheetName?: string,
  ): void {
    for (const a of actions ?? []) {
      if ('set' in a) this.cells(`${where} solution`, a.set);
      else if ('type' in a) {
        for (const addr of Object.keys(a.type))
          if (!parseAddress(addr)) this.add(`${where} solution`, `adresse invalide ${addr}`);
      } else if ('select' in a) this.range(`${where} solution`, a.select);
      else if ('structure' in a || 'columnWidth' in a) {
        if (!features?.insertDelete)
          this.add(`${where} solution`, 'cette action demande features: { insertDelete: true }');
        if ('structure' in a && !WHOLE.test(String(a.range)))
          this.add(`${where} solution`, `plage de lignes ou de colonnes invalide ${String(a.range)}`);
        if ('columnWidth' in a) this.column(`${where} solution`, a.columnWidth);
      } else if ('conditional' in a) {
        if (!features?.conditional)
          this.add(`${where} solution`, 'cette action demande features: { conditional: true }');
        this.conditional(`${where} solution`, a.conditional.range, a.conditional);
      } else if ('validation' in a) {
        if (!features?.validation)
          this.add(`${where} solution`, 'cette action demande features: { validation: true }');
        this.validationSpec(`${where} solution`, a.validation.range, a.validation);
      } else if ('pivot' in a || 'changePivot' in a || 'refreshPivot' in a) {
        if (!(features as { pivot?: boolean } | undefined)?.pivot)
          this.add(`${where} solution`, 'cette action demande features: { pivot: true }');
      } else if ('table' in a || 'renameTable' in a) {
        if (!features?.tables)
          this.add(`${where} solution`, 'cette action demande features: { tables: true }');
        if ('table' in a && !parseArea(String(a.table.range).replace(/^=/, '').replace(/\$/g, '')))
          this.add(`${where} solution`, `plage de tableau invalide ${String(a.table.range)}`);
      } else if ('moveRule' in a) {
        if (!features?.conditional)
          this.add(`${where} solution`, 'cette action demande features: { conditional: true }');
      } else if ('defineName' in a) {
        if (!features?.names) this.add(`${where} solution`, 'cette action demande features: { names: true }');
      } else if ('renameSheet' in a || 'moveSheet' in a) {
        if (!features?.sheets)
          this.add(`${where} solution`, 'cette action demande features: { sheets: true }');
        if (sheetName === undefined)
          this.add(
            `${where} solution`,
            'une solution qui renomme ou déplace des feuilles demande sheet.name (sinon le nom dépend de la langue)',
          );
      } else {
        const f = a.filter;
        const area = typeof f?.range === 'string' ? parseArea(f.range) : undefined;
        if (!area) {
          this.add(`${where} solution`, `plage de filtre invalide ${String(f?.range)}`);
          continue;
        }
        const col = typeof f.column === 'string' ? parseAddress(`${f.column}1`) : undefined;
        if (!col || col.col < area.left || col.col > area.right)
          this.add(`${where} solution`, `colonne de filtre ${String(f.column)} hors de la plage ${f.range}`);
        if (!Array.isArray(f.show) || f.show.length === 0)
          this.add(`${where} solution`, 'filtre sans liste de valeurs à afficher');
        if (!features?.filter)
          this.add(`${where} solution`, 'un filtre dans la solution demande features: { filter: true }');
      }
    }
  }

  formulaTask(where: string, t: FormulaTask): void {
    this.range(`${where} target`, t.target);
    if (!isObject(t.expected)) this.add(where, 'expected manquant');
    else if ('formula' in t.expected) this.formula(`${where} expected`, t.expected.formula);
    else {
      this.cells(`${where} expected`, t.expected.values);
      // Every target cell needs an expected value, and only target cells may have one.
      const a = typeof t.target === 'string' ? parseArea(t.target.replace(/\$/g, '')) : undefined;
      if (a && isObject(t.expected.values)) {
        const want = new Set<string>();
        for (let r = a.top; r <= a.bottom; r++)
          for (let c = a.left; c <= a.right; c++) want.add(formatAddress({ row: r, col: c }));
        const keys = Object.keys(t.expected.values);
        for (const w of want)
          if (!keys.includes(w)) this.add(`${where} expected`, `valeur attendue manquante pour ${w}`);
        for (const k of keys)
          if (!want.has(k)) this.add(`${where} expected`, `${k} n'est pas dans la cible ${t.target}`);
      }
    }
    const r = t.rules ?? {};
    for (const f of [...(r.requireFunctions ?? []), ...(r.forbidFunctions ?? [])])
      this.functionName(`${where} rules`, f);
    for (const a of r.requireAbsoluteRef ?? []) this.address(`${where} requireAbsoluteRef`, a);
    for (const p of r.perturb ?? []) this.cells(`${where} perturb`, p.set);
    for (const d of t.diagnostics ?? []) {
      if (d.kind === 'ifFormulaEquivalentTo') this.formula(`${where} diagnostic`, d.formula);
      else if (d.kind === 'ifValueEquals') this.cell(`${where} diagnostic`, 'A1', d.value);
    }
  }

  checks(where: string, checks: SheetCheck[]): void {
    for (const c of checks) {
      if ('range' in c) this.range(`${where} check ${c.kind}`, c.range);
      if (c.kind === 'values') this.cells(`${where} check`, c.cells);
      if (c.kind === 'formulaShape') this.formula(`${where} check`, c.like);
      if (c.kind === 'hidden') for (const l of c.cols ?? []) this.column(`${where} check`, l);
      if (c.kind === 'validation') {
        this.validationSpec(`${where} check`, c.range, c.like);
        for (const p of c.perturb ?? []) this.cells(`${where} check perturb`, p.set);
      }
      if (c.kind === 'conditionalFormat') {
        for (const l of Array.isArray(c.like) ? c.like : [c.like])
          this.conditional(`${where} check`, c.range, { ...l, style: l.style ?? 'rougeClair' });
        for (const p of c.perturb ?? []) this.cells(`${where} check perturb`, p.set);
      }
    }
  }

  /** A validation spec builds, with canonical values. */
  validationSpec(where: string, range: unknown, spec: DvInput): void {
    const area = typeof range === 'string' ? parseArea(range.replace(/\$/g, '')) : undefined;
    if (!area) return this.add(where, `plage invalide ${String(range)}`);
    const r = buildValidation(spec, { row: area.top, col: area.left }, 'en', 0);
    if (!r.ok) this.add(where, `validation invalide : ${r.message}`);
  }

  /** A conditional rule spec builds, with canonical values. */
  conditional(
    where: string,
    range: unknown,
    spec: { kind: CfKind; values: string[]; style: CfStyleId },
  ): void {
    const area = typeof range === 'string' ? parseArea(range.replace(/\$/g, '')) : undefined;
    if (!area) return this.add(where, `plage invalide ${String(range)}`);
    const kind = CF_KINDS.find((k) => k.kind === spec.kind);
    if (!kind) return this.add(where, `règle inconnue ${String(spec.kind)}`);
    if (!(spec.style in CF_STYLES)) this.add(where, `mise en forme inconnue ${String(spec.style)}`);
    if (!Array.isArray(spec.values) || spec.values.length !== kind.operands)
      return this.add(where, `la règle ${spec.kind} demande ${kind.operands} valeur(s)`);
    const r = buildRule(spec, area, { row: area.top, col: area.left }, 'en', 0);
    if (!r.ok) this.add(where, `règle invalide : ${r.message}`);
  }

  column(where: string, letters: unknown): void {
    if (typeof letters !== 'string' || !/^[A-Z]{1,3}$/.test(letters) || !parseAddress(`${letters}1`))
      this.add(where, `colonne invalide ${String(letters)}`);
  }

  exercise(where: string, ex: Exercise): void {
    if (!isObject(ex) || typeof ex.id !== 'string') return this.add(where, 'exercice invalide');
    if (!Array.isArray(ex.hints)) this.add(where, 'hints doit être une liste');
    if (!isObject(ex.solution)) this.add(where, 'solution manquante');
    else
      this.apply(
        where,
        ex.solution.apply,
        'features' in ex
          ? (ex.features as
              | {
                  filter?: boolean;
                  insertDelete?: boolean;
                  sheets?: boolean;
                  names?: boolean;
                  conditional?: boolean;
                  validation?: boolean;
                  tables?: boolean;
                  pivot?: boolean;
                }
              | undefined)
          : undefined,
        'sheet' in ex && isObject(ex.sheet) ? (ex.sheet as { name?: string }).name : undefined,
      );
    switch (ex.type) {
      case 'formula':
        this.sheet(where, ex.sheet);
        this.formulaTask(where, ex);
        break;
      case 'manipulation':
        this.sheet(where, ex.sheet);
        this.checks(where, ex.checks);
        break;
      case 'challenge':
        this.sheet(where, ex.sheet);
        if (!Array.isArray(ex.tasks) || ex.tasks.length === 0) this.add(where, 'aucune tâche');
        else ex.tasks.forEach((t: ChallengeTask, i) => this.task(`${where} tâche ${i + 1}`, t));
        break;
      case 'quiz': {
        if (ex.sheet) this.sheet(where, ex.sheet);
        if (ex.chart) for (const e of chartIssues(ex.chart)) this.add(`${where} chart`, e);
        const ids = new Set((ex.choices ?? []).map((c) => c.id));
        if (ids.size < 2 && (ex.choices ?? []).length < 2) this.add(where, 'il faut au moins deux choix');
        if (ids.size !== (ex.choices ?? []).length) this.add(where, 'choix en double');
        if (!Array.isArray(ex.correct) || ex.correct.length === 0) this.add(where, 'aucune bonne réponse');
        for (const c of ex.correct ?? [])
          if (!ids.has(c)) this.add(where, `bonne réponse « ${c} » absente des choix`);
        if (!ex.multiple && (ex.correct ?? []).length > 1)
          this.add(where, 'plusieurs bonnes réponses sans multiple: true');
        break;
      }
      default:
        this.add(where, `type d'exercice inconnu ${String((ex as { type?: unknown }).type)}`);
    }
    if (ex.type !== 'quiz' && isObject(ex.sheet)) this.sheetNames(where, ex);
    if (ex.type === 'manipulation' || ex.type === 'challenge') {
      const checks =
        ex.type === 'manipulation'
          ? ex.checks
          : (ex.tasks ?? []).flatMap((t) => (t.kind === 'manipulation' ? t.checks : []));
      const f = ex.features as { conditional?: boolean } | undefined;
      if (checks.some((c) => c.kind === 'conditionalFormat') && !f?.conditional)
        this.add(where, 'la vérification conditionalFormat demande features: { conditional: true }');
      if (
        checks.some((c) => c.kind === 'validation') &&
        !(f as { validation?: boolean } | undefined)?.validation
      )
        this.add(where, 'la vérification validation demande features: { validation: true }');
      if (checks.some((c) => c.kind === 'pivot') && !(f as { pivot?: boolean } | undefined)?.pivot)
        this.add(where, 'la vérification pivot demande features: { pivot: true }');
      for (const c of checks) {
        if (c.kind !== 'pivot') continue;
        if (c.values !== undefined && (c.value !== undefined || c.agg !== undefined))
          this.add(where, 'la vérification pivot prend values, ou value et agg, pas les deux');
        else if (c.values === undefined && c.agg === undefined)
          this.add(where, 'la vérification pivot demande values, ou agg');
        else if (c.values === undefined && c.value === undefined && c.agg !== 'count')
          this.add(where, 'la vérification pivot sans value demande agg: "count"');
        if (c.values?.some((v) => v.field === undefined && v.agg !== 'count'))
          this.add(where, 'une valeur sans field demande agg: "count"');
        const rows = typeof c.rows === 'string' ? [c.rows] : c.rows;
        const cols = c.cols === undefined ? [] : typeof c.cols === 'string' ? [c.cols] : c.cols;
        const nValues = c.values?.length ?? 1;
        if (rows.length < 1 || rows.length > 2)
          this.add(where, 'la vérification pivot demande 1 ou 2 champs rows');
        if (cols.length > 1) this.add(where, 'la vérification pivot accepte au plus un champ cols');
        if (nValues < 1 || nValues > 3 || (nValues > 1 && cols.length))
          this.add(where, 'la vérification pivot demande 1 à 3 valeurs, une seule avec un champ cols');
        const axes = [...rows, ...cols].map((x) => x.trim().toUpperCase());
        for (const [field, s] of Object.entries(c.sort ?? {})) {
          if (!axes.includes(field.trim().toUpperCase()))
            this.add(where, `sort : ${field} n’est ni dans rows ni dans cols`);
          if (s.by !== undefined && (s.by < 0 || s.by >= nValues || !Number.isInteger(s.by)))
            this.add(where, `sort : by ${s.by} ne désigne pas une valeur`);
        }
        for (const field of Object.keys(c.hidden ?? {}))
          if (!axes.includes(field.trim().toUpperCase()))
            this.add(where, `hidden : ${field} n’est ni dans rows ni dans cols`);
      }
      // The check reads every rule of the sheet as the student's own
      if (checks.some((c) => c.kind === 'validation') && ex.sheet.validation?.length)
        this.add(
          where,
          'une vérification validation ne peut pas suivre une feuille qui a déjà sheet.validation',
        );
    }
  }

  /** Sheets named by perturbations and definedName checks exist in the exercise's sheet. */
  sheetNames(where: string, ex: Exclude<Exercise, { type: 'quiz' }>): void {
    const spec = ex.sheet;
    const names = [spec.name ?? '', ...(spec.extraSheets ?? []).map((x) => x.name ?? '')].map((n) =>
      n.toLowerCase(),
    );
    const known = (n: string | undefined) => n === undefined || names.includes(n.toLowerCase());
    const tasks: (FormulaTask | { checks: SheetCheck[] })[] =
      ex.type === 'formula'
        ? [ex]
        : ex.type === 'manipulation'
          ? [ex]
          : (ex.tasks ?? []).filter((t) => t.kind !== 'answer');
    for (const t of tasks) {
      if ('checks' in t)
        for (const c of t.checks)
          if (c.kind === 'definedName' && !known(c.sheet))
            this.add(where, `feuille inconnue ${String(c.sheet)} dans definedName`);
      if ('rules' in t)
        for (const p of t.rules?.perturb ?? [])
          if (!known(p.sheet)) this.add(where, `feuille inconnue ${String(p.sheet)} dans perturb`);
    }
  }

  task(where: string, t: ChallengeTask): void {
    if (t.kind === 'formula') this.formulaTask(where, t);
    else if (t.kind === 'manipulation') this.checks(where, t.checks);
    else if (t.kind !== 'answer') this.add(where, 'type de tâche inconnu');
  }
}

/** Returns the problems of a sheet spec (empty when it is valid). */
const WHOLE = /^(\$?\d+:\$?\d+|\$?[A-Z]{1,3}:\$?[A-Z]{1,3})$/;

export function validateSheetSpec(spec: unknown): string[] {
  const c = new Checker();
  c.sheet('feuille', spec);
  return c.problems;
}

/** Returns the problems of a module definition (empty when it is valid). */
export function validateModuleDefinition(def: unknown, manifestId: string): string[] {
  const c = new Checker();
  if (!isObject(def))
    return ['La définition du module doit être un objet (export default defineModule({...})).'];
  if (def.id !== manifestId)
    c.problems.push(`L'id du module (${String(def.id)}) ne correspond pas au manifeste (${manifestId}).`);
  if (!Array.isArray(def.steps) || def.steps.length === 0) {
    c.problems.push('Le module doit avoir au moins une étape.');
    return c.problems;
  }
  const stepIds = new Set<string>();
  const exerciseIds = new Set<string>();
  def.steps.forEach((s: unknown, i: number) => {
    const where = `Étape ${i + 1}`;
    if (!isObject(s) || typeof s.id !== 'string' || !s.id) return c.add(where, 'étape invalide');
    if (stepIds.has(s.id)) c.add(where, `id d'étape en double « ${s.id} »`);
    stepIds.add(s.id);
    if (s.kind === 'explanation') {
      if (typeof s.title !== 'string') c.add(`${where} (${s.id})`, 'titre manquant');
      if (typeof s.Component !== 'function') c.add(`${where} (${s.id})`, 'Component manquant');
      if (s.demo !== undefined) c.sheet(`${where} (${s.id}) demo`, s.demo);
      const charts: ChartSpec[] = Array.isArray(s.charts) ? (s.charts as ChartSpec[]) : [];
      for (const [i, chart] of charts.entries())
        for (const e of chartIssues(chart)) c.add(`${where} (${s.id}) charts[${i}]`, e);
    } else if (s.kind === 'exercise') {
      const ex = s.exercise as Exercise;
      if (isObject(ex) && typeof ex.id === 'string') {
        if (exerciseIds.has(ex.id)) c.add(where, `id d'exercice en double « ${ex.id} »`);
        exerciseIds.add(ex.id);
      }
      c.exercise(`${where} (${s.id})`, ex);
    } else {
      c.add(where, `type d'étape inconnu ${String(s.kind)}`);
    }
  });
  if (def.sandbox !== undefined) c.sheet('Bac à sable', def.sandbox);
  return c.problems;
}
