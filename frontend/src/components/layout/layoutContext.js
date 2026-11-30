// src/components/layout/layoutContext.js
// Tracks whether a page is rendered inside the persistent AppLayout shell so Sidebar stays mounted once.

import { createContext, useContext } from 'react';

export const PersistentLayoutContext = createContext(false);

export function useIsInsideAppLayout() {
  return useContext(PersistentLayoutContext);
}
