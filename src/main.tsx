/** Entry point: discovers the modules, opens the storage and renders the shell. */
import { StrictMode } from 'react';
import { createRoot } from 'react-dom/client';
import { runMigrations } from './persistence/migrations';
import { browserBackend, createStorage } from './persistence/storage';
import { App } from './shell/App';
import { discoverModules } from './shell/registry/discover';

const storage = createStorage(browserBackend());
runMigrations(storage);
const registry = discoverModules();

createRoot(document.getElementById('root')!).render(
  <StrictMode>
    <App registry={registry} storage={storage} />
  </StrictMode>,
);
