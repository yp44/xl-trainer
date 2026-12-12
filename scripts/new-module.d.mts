// Types for scripts/new-module.mjs (used by its tests).
export const TEMPLATE_ID: string;
export function checkModuleId(id: string): string | null;
export function createModule(
  id: string,
  dirs?: { modulesDir?: string; templateDir?: string },
): { ok: boolean; message: string };
