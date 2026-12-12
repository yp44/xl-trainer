/** Loads a module definition on demand and checks it (docs/MODULE_SDK.md §7, steps 4-5). */
import { useEffect, useState } from 'react';
import type { ModuleDefinition } from '../../sdk/module';
import { validateModuleDefinition } from '../../sdk/validateModule';
import type { RegistryEntry } from '../registry/registry';

export type LoadState =
  | { status: 'loading' }
  | { status: 'ready'; def: ModuleDefinition }
  | { status: 'error'; problems: string[] };

const cache = new WeakMap<RegistryEntry, LoadState>();

export function useModule(entry: RegistryEntry | undefined): LoadState {
  const [failed, setFailed] = useState<{ entry: RegistryEntry; state: LoadState } | null>(null);
  const [, setVersion] = useState(0);
  useEffect(() => {
    if (!entry || cache.get(entry)) return;
    let alive = true;
    entry
      .load()
      .then((mod) => {
        const problems = validateModuleDefinition(mod.default, entry.id);
        if (import.meta.env.DEV && problems.length) console.warn(`Module ${entry.id} invalide`, problems);
        cache.set(
          entry,
          problems.length
            ? { status: 'error', problems }
            : { status: 'ready', def: mod.default as ModuleDefinition },
        );
        if (alive) setVersion((v) => v + 1);
      })
      .catch((e: unknown) => {
        // A failed import is not cached: a later visit retries (the network may be back).
        if (alive)
          setFailed({
            entry,
            state: { status: 'error', problems: [e instanceof Error ? e.message : String(e)] },
          });
      });
    return () => {
      alive = false;
    };
  }, [entry]);
  if (!entry) return { status: 'loading' };
  const cached = cache.get(entry);
  if (cached) return cached;
  if (failed?.entry === entry) return failed.state;
  return { status: 'loading' };
}
