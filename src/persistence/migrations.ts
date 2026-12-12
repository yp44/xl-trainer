/**
 * Storage migrations: when the key version changes, data under the old key is converted once and
 * written under the new key. The old key is left in place (harmless, and a safety net).
 */
import { versionedKey, type AppStorage } from './storage';

export interface Migration {
  from: number;
  to: number;
  /** Key without prefix, e.g. 'progress'. */
  key: string;
  migrate: (old: unknown) => unknown;
}

export const MIGRATIONS: Migration[] = [];

export function runMigrations(storage: AppStorage, migrations: Migration[] = MIGRATIONS): void {
  const sorted = [...migrations].sort((a, b) => a.from - b.from);
  for (const m of sorted) {
    const target = versionedKey(m.to, m.key);
    if (storage.get(target) !== undefined) continue;
    const old = storage.get(versionedKey(m.from, m.key));
    if (old === undefined) continue;
    try {
      storage.set(target, m.migrate(old));
    } catch {
      // A failed migration leaves the new key empty: the app starts fresh for that key.
    }
  }
}
