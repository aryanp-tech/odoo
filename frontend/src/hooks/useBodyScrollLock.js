// src/hooks/useBodyScrollLock.js
// Reusable React hook to lock background document scrolling while an overlay/modal is open.

import { useEffect } from 'react';

export function useBodyScrollLock(isLocked) {
  useEffect(() => {
    if (!isLocked) return undefined;

    document.documentElement.classList.add('overflow-hidden');
    document.body.classList.add('overflow-hidden');

    return () => {
      document.documentElement.classList.remove('overflow-hidden');
      document.body.classList.remove('overflow-hidden');
    };
  }, [isLocked]);
}

export default useBodyScrollLock;
