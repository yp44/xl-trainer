/** Module discovery with import.meta.glob (docs/ARCHITECTURE.md §8.1). */
import { buildRegistry, type DiscoveredModule, type ModuleRegistry } from './registry';

const manifests = import.meta.glob<{ default: unknown }>(
  ['../../modules/*/manifest.ts', '!../../modules/_*/manifest.ts'],
  { eager: true },
);
const loaders = import.meta.glob<{ default: unknown }>([
  '../../modules/*/index.tsx',
  '!../../modules/_*/index.tsx',
]);

const folderOf = (path: string): string => path.split('/').at(-2)!;

export function discoverModules(): ModuleRegistry {
  const found: DiscoveredModule[] = Object.entries(manifests).map(([path, mod]) => {
    const folder = folderOf(path);
    const loader = loaders[`../../modules/${folder}/index.tsx`];
    return {
      folder,
      manifest: mod.default,
      load: loader ?? (() => Promise.reject(new Error(`index.tsx manquant pour ${folder}`))),
    };
  });
  const registry = buildRegistry(found);
  for (const i of registry.invalid) {
    console.error(`Module « ${i.folder} » exclu :`, i.problems.join(' ; '));
  }
  for (const w of registry.warnings) console.warn(w);
  return registry;
}
