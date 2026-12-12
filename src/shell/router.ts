/** Hash routes (static hosting, docs/ARCHITECTURE.md §8.4). */
import { useEffect, useState } from 'react';

export type Route =
  | { name: 'catalogue' }
  | { name: 'module'; id: string; step?: number }
  | { name: 'module-end'; id: string }
  | { name: 'sandbox'; id?: string }
  | { name: 'progress' }
  | { name: 'not-found' };

export function parseRoute(hash: string): Route {
  const path = hash.replace(/^#/, '').replace(/\/+$/, '') || '/';
  const parts = path.split('/').filter(Boolean).map(decodeURIComponent);
  if (parts.length === 0) return { name: 'catalogue' };
  const [head, id, sub, n] = parts;
  if (head === 'module' && id) {
    if (parts.length === 2) return { name: 'module', id };
    if (sub === 'etape' && n && /^\d+$/.test(n) && parts.length === 4)
      return { name: 'module', id, step: Number(n) };
    if (sub === 'fin' && parts.length === 3) return { name: 'module-end', id };
  }
  if (head === 'bac-a-sable' && parts.length <= 2) return id ? { name: 'sandbox', id } : { name: 'sandbox' };
  if (head === 'progression' && parts.length === 1) return { name: 'progress' };
  return { name: 'not-found' };
}

export const href = {
  catalogue: () => '#/',
  module: (id: string, step?: number) => (step ? `#/module/${id}/etape/${step}` : `#/module/${id}`),
  moduleEnd: (id: string) => `#/module/${id}/fin`,
  sandbox: (id?: string) => (id ? `#/bac-a-sable/${id}` : '#/bac-a-sable'),
  progress: () => '#/progression',
};

const listeners = new Set<() => void>();

export function navigate(to: string): void {
  if (window.location.hash !== to) window.location.hash = to;
  for (const l of listeners) l();
}

export function useHashRoute(): Route {
  const [hash, setHash] = useState(() => window.location.hash);
  useEffect(() => {
    const update = () => setHash(window.location.hash);
    window.addEventListener('hashchange', update);
    listeners.add(update);
    return () => {
      window.removeEventListener('hashchange', update);
      listeners.delete(update);
    };
  }, []);
  return parseRoute(hash);
}
