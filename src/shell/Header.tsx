/** Persistent header (docs/UX.md §3). */
import { useRef, type KeyboardEvent } from 'react';
import type { Locale } from '../engine/locale/locale';
import { href } from './router';

const LANGS: Locale[] = ['fr', 'en'];

export function Header({
  showBack,
  language,
  onLanguage,
}: {
  showBack: boolean;
  language: Locale;
  onLanguage: (l: Locale) => void;
}) {
  const refs = useRef<(HTMLButtonElement | null)[]>([]);
  const onKeyDown = (e: KeyboardEvent<HTMLButtonElement>) => {
    const dir = { ArrowRight: 1, ArrowDown: 1, ArrowLeft: -1, ArrowUp: -1 }[e.key];
    if (!dir) return;
    e.preventDefault();
    const next = LANGS[(LANGS.indexOf(language) + dir + LANGS.length) % LANGS.length]!;
    onLanguage(next);
    refs.current[LANGS.indexOf(next)]?.focus();
  };
  return (
    <header className="app-header">
      <nav aria-label="Navigation principale" className="app-nav">
        {showBack && (
          <a className="app-back" href={href.catalogue()}>
            ← Catalogue
          </a>
        )}
        <a className="app-logo" href={href.catalogue()}>
          <span aria-hidden="true">▦</span> XL Trainer
        </a>
        <span className="app-spacer" />
        <a href={href.sandbox()}>Bac à sable</a>
        <a href={href.progress()}>Ma progression</a>
      </nav>
      <div className="app-lang">
        <span id="lang-label" aria-hidden="true">
          Fonctions :
        </span>
        <div role="radiogroup" aria-label="Langue des fonctions Excel" className="app-lang-group">
          {LANGS.map((l, i) => (
            <button
              key={l}
              ref={(el) => {
                refs.current[i] = el;
              }}
              type="button"
              role="radio"
              aria-checked={language === l}
              tabIndex={language === l ? 0 : -1}
              onClick={() => onLanguage(l)}
              onKeyDown={onKeyDown}
            >
              {l.toUpperCase()}
            </button>
          ))}
        </div>
      </div>
    </header>
  );
}
