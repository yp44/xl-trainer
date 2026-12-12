/**
 * localStorage wrapper (docs/ARCHITECTURE.md §9). Keys are versioned. When storage is missing
 * (private browsing, blocked) or full, the app keeps working in memory and tells listeners so the
 * shell can warn that progress will not be saved.
 */
export interface StorageBackend {
  getItem(key: string): string | null;
  setItem(key: string, value: string): void;
  removeItem(key: string): void;
  key(index: number): string | null;
  readonly length: number;
}

export const STORAGE_VERSION = 1;
const PREFIX = `xltrainer.v${STORAGE_VERSION}.`;

export const KEYS = {
  progress: `${PREFIX}progress`,
  prefs: `${PREFIX}prefs`,
  sandbox: (id: string) => `${PREFIX}sandbox.${id}`,
  draft: (moduleId: string, exerciseId: string) => `${PREFIX}draft.${moduleId}.${exerciseId}`,
};

export const versionedKey = (version: number, key: string): string => `xltrainer.v${version}.${key}`;

export interface AppStorage {
  readonly persistent: boolean;
  get(key: string): unknown;
  set(key: string, value: unknown): void;
  remove(key: string): void;
  /** Keys starting with a prefix. */
  keys(prefix: string): string[];
  onDegraded(listener: () => void): () => void;
}

export function memoryBackend(): StorageBackend {
  const map = new Map<string, string>();
  return {
    getItem: (k) => map.get(k) ?? null,
    setItem: (k, v) => void map.set(k, String(v)),
    removeItem: (k) => void map.delete(k),
    key: (i) => [...map.keys()][i] ?? null,
    get length() {
      return map.size;
    },
  };
}

/** The browser's localStorage, or undefined when it cannot be reached at all. */
export function browserBackend(): StorageBackend | undefined {
  try {
    return typeof window !== 'undefined' ? window.localStorage : undefined;
  } catch {
    return undefined;
  }
}

export function createStorage(backend: StorageBackend | undefined): AppStorage {
  const memory = new Map<string, string>();
  const removed = new Set<string>();
  const listeners = new Set<() => void>();
  let persistent = false;
  if (backend) {
    try {
      const probe = `${PREFIX}__probe`;
      backend.setItem(probe, '1');
      backend.removeItem(probe);
      persistent = true;
    } catch {
      persistent = false;
    }
  }
  const degrade = () => {
    if (!persistent) return;
    persistent = false;
    for (const l of listeners) l();
  };
  const readRaw = (key: string): string | null => {
    if (memory.has(key)) return memory.get(key)!;
    if (removed.has(key) || !backend) return null;
    try {
      return backend.getItem(key);
    } catch {
      return null;
    }
  };
  return {
    get persistent() {
      return persistent;
    },
    get(key) {
      const raw = readRaw(key);
      if (raw === null) return undefined;
      try {
        return JSON.parse(raw) as unknown;
      } catch {
        return undefined;
      }
    },
    set(key, value) {
      const raw = JSON.stringify(value);
      removed.delete(key);
      if (persistent && backend) {
        try {
          backend.setItem(key, raw);
          memory.delete(key);
          return;
        } catch {
          degrade();
        }
      }
      memory.set(key, raw);
    },
    remove(key) {
      memory.delete(key);
      removed.add(key);
      try {
        backend?.removeItem(key);
      } catch {
        // Nothing else to do: the key is hidden by `removed`.
      }
    },
    keys(prefix) {
      const out = new Set<string>();
      if (backend) {
        try {
          for (let i = 0; i < backend.length; i++) {
            const k = backend.key(i);
            if (k?.startsWith(prefix) && !removed.has(k)) out.add(k);
          }
        } catch {
          // Unreadable backend: only memory keys.
        }
      }
      for (const k of memory.keys()) if (k.startsWith(prefix)) out.add(k);
      return [...out];
    },
    onDegraded(listener) {
      listeners.add(listener);
      return () => listeners.delete(listener);
    },
  };
}
