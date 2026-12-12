/**
 * What the shell offers to module content: highlighting a cell of the current sheet and opening
 * the module sandbox. Modules never reach the shell directly.
 */
import { createContext, useContext } from 'react';

export interface ModuleHost {
  highlightCell?: (address: string) => void;
  openSandbox?: () => void;
}

export const ModuleHostContext = createContext<ModuleHost>({});
export const useModuleHost = (): ModuleHost => useContext(ModuleHostContext);
