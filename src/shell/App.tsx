/** The application shell (docs/ARCHITECTURE.md §8): header, routes and shared state. */
import { useCallback, useEffect, useMemo, useState, useSyncExternalStore } from 'react';
import type { Locale } from '../engine/locale/locale';
import { loadPrefs, savePrefs } from '../persistence/prefs';
import { ProgressStore } from '../persistence/progress';
import { KEYS, type AppStorage } from '../persistence/storage';
import { FunctionLanguageProvider } from '../sdk/i18n';
import { Catalogue } from './catalogue/Catalogue';
import { ShellContext, type Shell } from './context';
import { Header } from './Header';
import { ModuleEnd } from './module/ModuleEnd';
import { ModulePage } from './module/ModulePage';
import { ProgressPage } from './progress/ProgressPage';
import type { ModuleRegistry } from './registry/registry';
import { href, useHashRoute } from './router';
import { Sandbox } from './sandbox/Sandbox';
import './shell.css';

const TOASTS: Record<Locale, string> = {
  fr: 'Fonctions affichées en français : SOMME, SI… séparateur ;',
  en: 'Fonctions affichées en anglais : SUM, IF… séparateur ,',
};

export interface AppProps {
  registry: ModuleRegistry;
  storage: AppStorage;
  /** Fixed date (ISO) for sheets, mainly for tests. */
  today?: string;
}

export function App({ registry, storage, today }: AppProps) {
  const route = useHashRoute();
  const [language, setLanguage] = useState<Locale>(() => loadPrefs(storage).functionLanguage);
  const progress = useMemo(() => new ProgressStore(storage), [storage]);
  const progressData = useSyncExternalStore(
    useCallback((fn: () => void) => progress.subscribe(fn), [progress]),
    () => progress.all(),
  );
  // Another tab changed the progress: reload it so this tab does not overwrite it.
  useEffect(() => {
    const onStorage = (e: StorageEvent) => {
      if (e.key === null || e.key === KEYS.progress) progress.reload();
    };
    window.addEventListener('storage', onStorage);
    return () => window.removeEventListener('storage', onStorage);
  }, [progress]);
  const [degraded, setDegraded] = useState(!storage.persistent);
  useEffect(() => storage.onDegraded(() => setDegraded(true)), [storage]);
  const [toast, setToast] = useState('');
  useEffect(() => {
    if (!toast) return;
    const t = setTimeout(() => setToast(''), 4000);
    return () => clearTimeout(t);
  }, [toast]);

  const changeLanguage = (l: Locale) => {
    if (l === language) return;
    setLanguage(l);
    savePrefs(storage, { ...loadPrefs(storage), functionLanguage: l });
    setToast(TOASTS[l]);
  };

  const shell: Shell = useMemo(
    () => ({ registry, storage, progress, language, today }),
    // progressData is listed so screens re-render when progress changes.
    // eslint-disable-next-line react-hooks/exhaustive-deps
    [registry, storage, progress, language, today, progressData],
  );

  let screen;
  switch (route.name) {
    case 'catalogue':
      screen = <Catalogue />;
      break;
    case 'module':
      screen = <ModulePage key={route.id} id={route.id} {...(route.step ? { step: route.step } : {})} />;
      break;
    case 'module-end':
      screen = <ModuleEnd id={route.id} />;
      break;
    case 'sandbox':
      screen = <Sandbox key={route.id ?? ''} {...(route.id ? { id: route.id } : {})} />;
      break;
    case 'progress':
      screen = <ProgressPage onLanguage={setLanguage} />;
      break;
    default:
      screen = (
        <main className="app-main">
          <h1>Page introuvable</h1>
          <p>
            Cette page n'existe pas. <a href={href.catalogue()}>Retour au catalogue</a>
          </p>
        </main>
      );
  }

  return (
    <ShellContext.Provider value={shell}>
      <FunctionLanguageProvider language={language}>
        <div className="app">
          <a
            className="skip-link"
            href="#contenu"
            onClick={(e) => {
              // The hash holds the route: move the focus instead of following the link.
              e.preventDefault();
              document.getElementById('contenu')?.focus();
            }}
          >
            Aller au contenu
          </a>
          <Header showBack={route.name !== 'catalogue'} language={language} onLanguage={changeLanguage} />
          {degraded && (
            <p className="app-banner app-banner-warning" role="alert">
              Ton navigateur bloque l'enregistrement : ta progression ne pourra pas être enregistrée.
              Exporte-la avant de fermer la page.
            </p>
          )}
          <div id="contenu" className="app-content" tabIndex={-1}>
            {screen}
          </div>
          <div className="app-toast" role="status">
            {toast}
          </div>
        </div>
      </FunctionLanguageProvider>
    </ShellContext.Provider>
  );
}
