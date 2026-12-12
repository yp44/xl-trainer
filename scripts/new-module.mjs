// npm run new-module <id> : creates src/modules/<id>/ from src/modules/_template/
// (docs/CREER_UN_MODULE.md). Exported functions are tested in scripts/__tests__.
import {
  cpSync,
  existsSync,
  readFileSync,
  readdirSync,
  realpathSync,
  rmSync,
  statSync,
  writeFileSync,
} from 'node:fs';
import { dirname, extname, join, resolve } from 'node:path';
import { fileURLToPath, pathToFileURL } from 'node:url';

/** The id written in the template files, replaced by the new id. */
export const TEMPLATE_ID = 'mon-module';

const ROOT = resolve(dirname(fileURLToPath(import.meta.url)), '..');
const MAX_LENGTH = 60;
/** Only text files are rewritten; anything else (images…) is copied as is. */
const TEXT_FILES = new Set(['.ts', '.tsx', '.md', '.json', '.css']);

/** null when the id is valid, otherwise the reason in French. */
export function checkModuleId(id) {
  if (!id) return 'Donne un identifiant : npm run new-module <identifiant>, par exemple fonction-somme-si.';
  if (id.length > MAX_LENGTH) return `L’identifiant fait plus de ${MAX_LENGTH} caractères.`;
  if (!/^[a-z0-9-]+$/.test(id))
    return 'L’identifiant ne contient que des minuscules sans accent, des chiffres et des tirets (kebab-case).';
  if (!/^[a-z0-9]+(-[a-z0-9]+)*$/.test(id))
    return 'Un tiret sépare deux mots : pas de tiret au début, à la fin ni deux à la suite.';
  return null;
}

function files(dir) {
  return readdirSync(dir).flatMap((f) => {
    const p = join(dir, f);
    return statSync(p).isDirectory() ? files(p) : [p];
  });
}

/** Removes the block between the GABARIT-DEBUT and GABARIT-FIN marker lines. */
function dropTemplateNotice(text) {
  return text.replace(/^\/\/ GABARIT-DEBUT\r?\n[\s\S]*?^\/\/ GABARIT-FIN\r?\n(\/\/\r?\n)?/m, '');
}

/**
 * Copies the template into modulesDir/<id> with the id replaced.
 * @returns {{ ok: boolean, message: string }}
 */
export function createModule(
  id,
  { modulesDir = join(ROOT, 'src/modules'), templateDir = join(ROOT, 'src/modules/_template') } = {},
) {
  const problem = checkModuleId(id);
  if (problem) return { ok: false, message: problem };
  const target = join(modulesDir, id);
  if (existsSync(target)) return { ok: false, message: `Le dossier src/modules/${id} existe déjà.` };
  try {
    cpSync(templateDir, target, { recursive: true });
    for (const f of files(target)) {
      if (!TEXT_FILES.has(extname(f))) continue;
      const text = readFileSync(f, 'utf8');
      writeFileSync(f, dropTemplateNotice(text).replaceAll(TEMPLATE_ID, id));
    }
  } catch (e) {
    rmSync(target, { recursive: true, force: true });
    throw e;
  }
  return {
    ok: true,
    message: [
      `Module créé dans src/modules/${id}/.`,
      'Étapes suivantes (guide : docs/CREER_UN_MODULE.md) :',
      '  1. Remplis manifest.ts (titre, description, niveau, ordre).',
      '  2. Remplace l’exemple dans data.ts, exercises.ts et steps/.',
      '  3. Lance npm test : le module doit passer les tests.',
      '  4. Lance npm run dev : le module apparaît dans le catalogue.',
    ].join('\n'),
  };
}

const isMain = (() => {
  try {
    return !!process.argv[1] && pathToFileURL(realpathSync(process.argv[1])).href === import.meta.url;
  } catch {
    return false;
  }
})();

if (isMain) {
  const args = process.argv.slice(2);
  const r =
    args.length > 1
      ? { ok: false, message: 'Un seul identifiant à la fois : npm run new-module <identifiant>.' }
      : createModule(args[0] ?? '');
  (r.ok ? console.log : console.error)(r.message);
  process.exitCode = r.ok ? 0 : 1;
}
