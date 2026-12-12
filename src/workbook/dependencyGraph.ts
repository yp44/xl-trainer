/**
 * Dependency graph between formula cells, with strongly connected components (Tarjan) to find
 * circular references and a topological order for recalculation.
 */
export interface Graph {
  nodes: string[];
  /** precedent → dependents */
  edges: Map<string, Set<string>>;
}

export interface Ordering {
  /** Nodes in evaluation order (precedents first). */
  order: string[];
  /** Nodes that are part of a circular reference. */
  circular: Set<string>;
}

export function orderGraph(g: Graph): Ordering {
  let index = 0;
  const idx = new Map<string, number>();
  const low = new Map<string, number>();
  const onStack = new Set<string>();
  const stack: string[] = [];
  const sccs: string[][] = [];

  // Iterative Tarjan to avoid deep recursion on long chains
  for (const start of g.nodes) {
    if (idx.has(start)) continue;
    const work: { node: string; it: Iterator<string> }[] = [];
    const visit = (n: string) => {
      idx.set(n, index);
      low.set(n, index);
      index++;
      stack.push(n);
      onStack.add(n);
      work.push({ node: n, it: (g.edges.get(n) ?? new Set<string>()).values() });
    };
    visit(start);
    while (work.length > 0) {
      const top = work[work.length - 1]!;
      const next = top.it.next();
      if (!next.done) {
        const m = next.value;
        if (!idx.has(m)) visit(m);
        else if (onStack.has(m)) low.set(top.node, Math.min(low.get(top.node)!, idx.get(m)!));
        continue;
      }
      work.pop();
      if (work.length > 0) {
        const parent = work[work.length - 1]!.node;
        low.set(parent, Math.min(low.get(parent)!, low.get(top.node)!));
      }
      if (low.get(top.node) === idx.get(top.node)) {
        const scc: string[] = [];
        let w: string;
        do {
          w = stack.pop()!;
          onStack.delete(w);
          scc.push(w);
        } while (w !== top.node);
        sccs.push(scc);
      }
    }
  }

  const circular = new Set<string>();
  for (const scc of sccs) {
    if (scc.length > 1 || g.edges.get(scc[0]!)?.has(scc[0]!)) for (const n of scc) circular.add(n);
  }
  // Tarjan emits SCCs in reverse topological order (dependents first)
  const order = sccs.reverse().flat();
  return { order, circular };
}

/** All nodes reachable from `start` (excluding start unless it is in a cycle). */
export function reachable(g: Graph, start: string): Set<string> {
  const seen = new Set<string>();
  const todo = [...(g.edges.get(start) ?? [])];
  while (todo.length > 0) {
    const n = todo.pop()!;
    if (seen.has(n)) continue;
    seen.add(n);
    for (const m of g.edges.get(n) ?? []) todo.push(m);
  }
  return seen;
}
