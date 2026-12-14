/**
 * Simplified, read-only chart previews for lessons and quizzes (docs/MODULE_SDK.md §5). They show
 * what a chart type looks like; they are not Excel's rendering and cannot be edited.
 */
import type { ReactNode } from 'react';
import { numText, useFunctionLanguage } from './hooks';

export type ChartType = 'column' | 'bar' | 'line' | 'pie' | 'scatter';

export interface ChartSpec {
  type: ChartType;
  title: string;
  /** Labels of the categories (column, bar, line, pie); unused for scatter. */
  categories: string[];
  /** One series for a pie. For a scatter, `x` gives the horizontal values. */
  series: { name: string; values: number[]; x?: number[] }[];
  /** Value axis bounds (default: 0 and a rounded maximum). */
  axisMin?: number;
  axisMax?: number;
  /** Axis titles. */
  xTitle?: string;
  yTitle?: string;
}

/** Validated categorical palette, fixed order (dataviz reference palette, light mode). */
export const CHART_COLORS = ['#257de0', '#f47230', '#00b894', '#f2a600', '#ee7fac', '#008a17', '#6a4ce2'];

const W = 480;
const H = 280;
const MARGIN = { top: 16, right: 16, bottom: 44, left: 56 };

/** Problems of a chart spec, for module validation (empty when valid). */
export function chartIssues(chart: ChartSpec): string[] {
  const out: string[] = [];
  if (!Array.isArray(chart.series) || !Array.isArray(chart.categories))
    return ['series et categories doivent être des listes'];
  if (!chart.series.length) out.push('aucune série');
  const n = chart.type === 'scatter' ? chart.series[0]?.values.length : chart.categories.length;
  if (!n) out.push('aucune valeur à représenter');
  const names = new Set<string>();
  for (const s of chart.series) {
    if (!Array.isArray(s.values)) {
      out.push(`la série ${String(s.name)} n’a pas de liste de valeurs`);
      continue;
    }
    if (names.has(s.name)) out.push(`deux séries s’appellent ${s.name}`);
    names.add(s.name);
    if (s.values.length !== n) out.push(`la série ${s.name} n’a pas ${String(n)} valeurs`);
    if (s.values.some((v) => !Number.isFinite(v)))
      out.push(`la série ${s.name} contient une valeur non numérique`);
    if (chart.type === 'scatter' && (s.x?.length !== s.values.length || s.x.some((v) => !Number.isFinite(v))))
      out.push(`la série ${s.name} doit donner autant de x numériques que de valeurs`);
  }
  if ((chart.type === 'pie' || chart.type === 'scatter') && chart.series.length !== 1)
    out.push('un graphique en secteurs ou en nuage de points n’a qu’une série ici');
  if (chart.type === 'pie') {
    const v = chart.series[0]?.values ?? [];
    if (v.some((x) => x < 0)) out.push('un graphique en secteurs ne montre pas de valeurs négatives');
    if (v.reduce((a, b) => a + b, 0) <= 0) out.push('le total d’un graphique en secteurs doit être positif');
    if (chart.categories.length > 6) out.push('un graphique en secteurs a six secteurs au plus ici');
  }
  if (chart.type === 'bar' && chart.yTitle) out.push('yTitle n’est pas proposé pour un graphique en barres');
  const all = chart.series.flatMap((x) => (Array.isArray(x.values) ? x.values : []));
  if (chart.type !== 'pie' && all.length && all.every(Number.isFinite)) {
    const [lo, hi] = bounds(chart, all);
    if (!(lo < hi)) out.push('axisMin doit être inférieur à axisMax');
  }
  return out;
}

/** Round tick values covering [min, max]. */
export function niceTicks(min: number, max: number, count = 5): number[] {
  if (max <= min) max = min + 1;
  const raw = (max - min) / count;
  const mag = 10 ** Math.floor(Math.log10(raw));
  const step = [1, 2, 2.5, 5, 10].map((m) => m * mag).find((s) => s >= raw)!;
  const start = Math.floor(min / step + 1e-9) * step;
  const ticks: number[] = [];
  for (let v = start; v <= max + step - 1e-9; v += step) {
    ticks.push(Number(v.toPrecision(12)));
    if (v >= max - 1e-9) break;
  }
  return ticks;
}

function bounds(chart: ChartSpec, values: number[]): [number, number, number[]] {
  const lo = chart.axisMin ?? Math.min(0, ...values);
  const hi = chart.axisMax ?? Math.max(0, ...values);
  const ticks = niceTicks(lo, hi);
  return [chart.axisMin ?? ticks[0]!, chart.axisMax ?? ticks[ticks.length - 1]!, ticks];
}

/**
 * A bar between the baseline `b0` and the data end `b1` (vertical: y values; horizontal: x
 * values), across [c0, c1]. The data end is rounded (4px), the baseline end stays square.
 */
function barPath(b0: number, b1: number, c0: number, c1: number, horizontal: boolean): string {
  const len = Math.abs(b1 - b0);
  const r = Math.min(4, (c1 - c0) / 2, len);
  const d = Math.sign(b1 - b0) || 1;
  const pt = (b: number, c: number) => (horizontal ? `${b},${c}` : `${c},${b}`);
  if (len === 0) return '';
  // Clockwise or counter-clockwise does not matter for a filled path
  return [
    `M${pt(b0, c0)}`,
    `L${pt(b1 - d * r, c0)}`,
    `Q${pt(b1, c0)} ${pt(b1, c0 + r)}`,
    `L${pt(b1, c1 - r)}`,
    `Q${pt(b1, c1)} ${pt(b1 - d * r, c1)}`,
    `L${pt(b0, c1)}`,
    'Z',
  ].join(' ');
}

export function ChartPreview({ chart }: { chart: ChartSpec }) {
  const lang = useFunctionLanguage();
  const fmt = (n: number) => numText(n, lang);
  // Bar charts write the categories on the left: room for the longest one (about 6.5 px a character)
  const longest = Math.max(0, ...chart.categories.map((c) => c.length));
  const M = chart.type === 'bar' ? { ...MARGIN, left: Math.min(200, 16 + longest * 6.5) } : MARGIN;
  const pw = W - M.left - M.right;
  const ph = H - M.top - M.bottom;
  const marks: ReactNode[] = [];
  const axes: ReactNode[] = [];
  const all = chart.series.flatMap((s) => s.values);

  const valueGrid = (ticks: number[], lo: number, hi: number, horizontal: boolean) => {
    for (const t of ticks) {
      if (t < lo - 1e-9 || t > hi + 1e-9) continue;
      const p = ((t - lo) / (hi - lo)) * (horizontal ? pw : ph);
      axes.push(
        horizontal ? (
          <g key={`gx${t}`}>
            <line x1={M.left + p} x2={M.left + p} y1={M.top} y2={M.top + ph} className="sdk-chart-grid" />
            <text x={M.left + p} y={M.top + ph + 16} textAnchor="middle">
              {fmt(t)}
            </text>
          </g>
        ) : (
          <g key={`gy${t}`}>
            <line
              x1={M.left}
              x2={M.left + pw}
              y1={M.top + ph - p}
              y2={M.top + ph - p}
              className="sdk-chart-grid"
            />
            <text x={M.left - 6} y={M.top + ph - p + 4} textAnchor="end">
              {fmt(t)}
            </text>
          </g>
        ),
      );
    }
  };

  if (chart.type === 'column' || chart.type === 'line') {
    const [lo, hi, ticks] = bounds(chart, all);
    valueGrid(ticks, lo, hi, false);
    const band = pw / chart.categories.length;
    const y = (v: number) => M.top + ph - ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * ph;
    // Bars start from zero, or from the axis bound nearest to zero
    const base = Math.max(lo, Math.min(hi, 0));
    chart.categories.forEach((c, i) =>
      axes.push(
        <text key={`c${i}`} x={M.left + band * (i + 0.5)} y={M.top + ph + 16} textAnchor="middle">
          {c}
        </text>,
      ),
    );
    chart.series.forEach((s, si) => {
      const color = CHART_COLORS[si % CHART_COLORS.length]!;
      if (chart.type === 'column') {
        const bw = (band * 0.7) / chart.series.length;
        s.values.forEach((v, i) => {
          const x = M.left + band * i + band * 0.15 + bw * si;
          marks.push(
            <path key={`${si}-${i}`} d={barPath(y(base), y(v), x + 1, x + bw - 1, false)} fill={color}>
              <title>{`${chart.categories[i]} – ${s.name} : ${fmt(v)}`}</title>
            </path>,
          );
        });
      } else {
        const pts = s.values.map((v, i) => [M.left + band * (i + 0.5), y(v)] as const);
        marks.push(
          <polyline
            key={`l${si}`}
            points={pts.map((p) => p.join(',')).join(' ')}
            fill="none"
            stroke={color}
            strokeWidth={2}
          />,
          ...pts.map(([px, py], i) => (
            <circle key={`p${si}-${i}`} cx={px} cy={py} r={4} fill={color} className="sdk-chart-ring">
              <title>{`${chart.categories[i]} – ${s.name} : ${fmt(s.values[i]!)}`}</title>
            </circle>
          )),
        );
      }
    });
    axes.push(
      <line key="base" x1={M.left} x2={M.left + pw} y1={y(base)} y2={y(base)} className="sdk-chart-axis" />,
    );
  } else if (chart.type === 'bar') {
    const [lo, hi, ticks] = bounds(chart, all);
    valueGrid(ticks, lo, hi, true);
    const band = ph / chart.categories.length;
    const x = (v: number) => M.left + ((Math.max(lo, Math.min(hi, v)) - lo) / (hi - lo)) * pw;
    const base = Math.max(lo, Math.min(hi, 0));
    // Excel draws the first category at the bottom of a bar chart
    const rowOf = (i: number) => chart.categories.length - 1 - i;
    chart.categories.forEach((c, i) =>
      axes.push(
        <text key={`c${i}`} x={M.left - 6} y={M.top + band * (rowOf(i) + 0.5) + 4} textAnchor="end">
          {c}
        </text>,
      ),
    );
    chart.series.forEach((s, si) => {
      const color = CHART_COLORS[si % CHART_COLORS.length]!;
      const bh = (band * 0.7) / chart.series.length;
      s.values.forEach((v, i) => {
        // As in Excel, the first series is at the bottom of each group
        const yy = M.top + band * rowOf(i) + band * 0.15 + bh * (chart.series.length - 1 - si);
        marks.push(
          <path key={`${si}-${i}`} d={barPath(x(base), x(v), yy + 1, yy + bh - 1, true)} fill={color}>
            <title>{`${chart.categories[i]} – ${s.name} : ${fmt(v)}`}</title>
          </path>,
        );
      });
    });
    axes.push(
      <line key="base" x1={x(base)} x2={x(base)} y1={M.top} y2={M.top + ph} className="sdk-chart-axis" />,
    );
  } else if (chart.type === 'scatter') {
    const s = chart.series[0]!;
    const xs = s.x ?? s.values.map((_, i) => i + 1);
    const [ylo, yhi, yt] = bounds(chart, s.values);
    const xt = niceTicks(Math.min(0, ...xs), Math.max(...xs));
    const [xlo, xhi] = [xt[0]!, xt[xt.length - 1]!];
    valueGrid(yt, ylo, yhi, false);
    valueGrid(xt, xlo, xhi, true);
    s.values.forEach((v, i) => {
      const cx = M.left + ((xs[i]! - xlo) / (xhi - xlo)) * pw;
      const cy = M.top + ph - ((v - ylo) / (yhi - ylo)) * ph;
      marks.push(
        <circle key={i} cx={cx} cy={cy} r={4} fill={CHART_COLORS[0]} className="sdk-chart-ring">
          <title>{`${fmt(xs[i]!)} ; ${fmt(v)}`}</title>
        </circle>,
      );
    });
  } else {
    // Pie: first slice at 12 o'clock, clockwise (as Excel draws it)
    const s = chart.series[0]!;
    const total = s.values.reduce((a, b) => a + b, 0);
    const cx = W / 2;
    const cy = (H - 8) / 2;
    const pctOf = (v: number) => fmt(Math.round((v / total) * 1000) / 10);
    // Room for the labels on both sides (about 6.5 px a character)
    const label = Math.max(...s.values.map((v, i) => `${chart.categories[i]} (${pctOf(v)} %)`.length)) * 6.5;
    const r = Math.max(40, Math.min(Math.min(W, H) / 2 - 40, W / 2 - 24 - label));
    let angle = 0;
    s.values.forEach((v, i) => {
      if (v <= 0) return;
      const a0 = angle;
      const a1 = angle + (v / total) * 2 * Math.PI;
      angle = a1;
      const p = (a: number, rr = r) => [cx + rr * Math.sin(a), cy - rr * Math.cos(a)] as const;
      const [x0, y0] = p(a0);
      const [x1, y1] = p(a1);
      const large = a1 - a0 > Math.PI ? 1 : 0;
      const [lx, ly] = p((a0 + a1) / 2, r + 16);
      const pct = pctOf(v);
      // A single slice of 100 % is a full circle (an SVG arc cannot end where it starts)
      const d =
        v === total
          ? `M${cx},${cy - r}A${r},${r} 0 1 1 ${cx},${cy + r}A${r},${r} 0 1 1 ${cx},${cy - r}z`
          : `M${cx},${cy}L${x0},${y0}A${r},${r} 0 ${large} 1 ${x1},${y1}z`;
      marks.push(
        <path key={i} d={d} fill={CHART_COLORS[i % CHART_COLORS.length]} className="sdk-chart-ring">
          <title>{`${chart.categories[i]} : ${fmt(v)} (${pct} %)`}</title>
        </path>,
        <text
          key={`t${i}`}
          x={lx}
          y={ly + 4}
          textAnchor={lx < cx - 4 ? 'end' : lx > cx + 4 ? 'start' : 'middle'}
        >
          {`${chart.categories[i]} (${pct} %)`}
        </text>,
      );
    });
  }

  if (chart.xTitle)
    axes.push(
      <text key="xt" x={M.left + pw / 2} y={H - 6} textAnchor="middle" className="sdk-chart-title">
        {chart.xTitle}
      </text>,
    );
  if (chart.yTitle)
    axes.push(
      <text
        key="yt"
        x={14}
        y={M.top + ph / 2}
        textAnchor="middle"
        transform={`rotate(-90 14 ${M.top + ph / 2})`}
        className="sdk-chart-title"
      >
        {chart.yTitle}
      </text>,
    );

  // A bound set by the module changes what the chart shows: screen readers are told
  const axisNote =
    chart.axisMin !== undefined || chart.axisMax !== undefined
      ? (() => {
          const [lo, hi] = bounds(chart, all);
          return `, axe des valeurs de ${fmt(lo)} à ${fmt(hi)}`;
        })()
      : '';
  const legend = chart.type !== 'pie' && chart.type !== 'scatter' && chart.series.length > 1;
  return (
    <figure className="sdk-chart">
      <figcaption>
        <strong>{chart.title}</strong>
        <span className="sdk-chart-note"> · aperçu simplifié, pas le rendu exact d’Excel</span>
      </figcaption>
      <svg viewBox={`0 0 ${W} ${H}`} role="img" aria-label={`Graphique : ${chart.title}${axisNote}`}>
        {axes}
        {marks}
      </svg>
      {legend && (
        <ul className="sdk-chart-legend" aria-hidden="true">
          {chart.series.map((s, i) => (
            <li key={s.name}>
              <span
                className="sdk-chart-swatch"
                style={{ background: CHART_COLORS[i % CHART_COLORS.length] }}
              />
              {s.name}
            </li>
          ))}
        </ul>
      )}
      <table className="visually-hidden">
        <caption>Données du graphique {chart.title}</caption>
        <thead>
          <tr>
            <th scope="col">{chart.type === 'scatter' ? (chart.xTitle ?? 'X') : 'Catégorie'}</th>
            {chart.series.map((s) => (
              <th key={s.name} scope="col">
                {s.name}
              </th>
            ))}
          </tr>
        </thead>
        <tbody>
          {chart.series[0]!.values.map((_, i) => (
            <tr key={i}>
              <th scope="row">
                {chart.type === 'scatter' ? fmt(chart.series[0]!.x?.[i] ?? i + 1) : chart.categories[i]}
              </th>
              {chart.series.map((s) => (
                <td key={s.name}>{fmt(s.values[i]!)}</td>
              ))}
            </tr>
          ))}
        </tbody>
      </table>
    </figure>
  );
}
