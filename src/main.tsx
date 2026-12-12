/**
 * Temporary entry point (phase 2): a sandbox with the spreadsheet simulator. The real shell
 * (catalogue, modules, progress) arrives in phase 3.
 */
import { StrictMode, useState } from 'react';
import { createRoot } from 'react-dom/client';
import { Spreadsheet } from './simulator/Spreadsheet';
import { WorkbookStore } from './workbook/store';
import type { Locale } from './engine/locale/locale';

function demoStore(): WorkbookStore {
  const store = new WorkbookStore({
    rows: 20,
    cols: 8,
    language: 'fr',
    features: { sort: true, filter: true, formats: true, sheets: true },
  });
  const s = store.sheet;
  const rows = [
    ['Produit', 'Prix HT', 'Quantité', 'Total'],
    ['Clavier', '25', '4', '=B2*C2'],
    ['Souris', '15', '10', '=B3*C3'],
    ['Écran', '180', '2', '=B4*C4'],
  ];
  store.wb.batch(() => {
    rows.forEach((r, i) => r.forEach((v, j) => store.wb.setInput(s, `${'ABCD'[j]}${i + 1}`, v, 'fr')));
    store.wb.setInput(s, 'F1', 'Taux TVA', 'fr');
    store.wb.setInput(s, 'G1', '20%', 'fr');
  });
  return store;
}

function App() {
  const [store] = useState(demoStore);
  const [lang, setLang] = useState<Locale>('fr');
  return (
    <main style={{ padding: 16 }}>
      <h1>XL Trainer : bac à sable</h1>
      <p>
        Fonctions :{' '}
        <button
          type="button"
          aria-pressed={lang === 'fr'}
          onClick={() => {
            setLang('fr');
            store.setLanguage('fr');
          }}
        >
          FR
        </button>{' '}
        <button
          type="button"
          aria-pressed={lang === 'en'}
          onClick={() => {
            setLang('en');
            store.setLanguage('en');
          }}
        >
          EN
        </button>
      </p>
      <Spreadsheet store={store} />
    </main>
  );
}

const root = document.getElementById('root');
if (root) {
  createRoot(root).render(
    <StrictMode>
      <App />
    </StrictMode>,
  );
}
