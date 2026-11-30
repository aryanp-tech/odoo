// src/hooks/useSidebarPersistence.js
// React hooks to keep sidebar scroll position and active user session stable across all navigation.

import { useState, useEffect, useLayoutEffect, useCallback, useRef } from 'react';
import { getStoredSession } from '../services/authService';

const SIDEBAR_SCROLL_KEY = 'latitude_sidebar_scroll_top';
let memorySidebarScrollTop = 0;

/**
 * Preserves and restores a sidebar scrollable container's vertical scroll position
 * across route transitions and component re-renders.
 */
export function useSidebarScroll(routeKey) {
  const scrollContainerRef = useRef(null);

  useLayoutEffect(() => {
    const el = scrollContainerRef.current;
    if (!el) return;
    let saved = memorySidebarScrollTop;
    try {
      const raw = sessionStorage.getItem(SIDEBAR_SCROLL_KEY);
      if (raw !== null) {
        const parsed = Number(raw);
        if (!Number.isNaN(parsed)) saved = parsed;
      }
    } catch {
      // ignore storage access issues
    }
    if (saved > 0) {
      el.scrollTop = saved;
    }
  }, [routeKey]);

  const handleScroll = useCallback((e) => {
    const top = e.currentTarget.scrollTop || 0;
    memorySidebarScrollTop = top;
    try {
      sessionStorage.setItem(SIDEBAR_SCROLL_KEY, String(top));
    } catch {
      // ignore storage errors
    }
  }, []);

  return { scrollContainerRef, handleScroll };
}

/**
 * Subscribes a component to live auth session changes (local storage / custom events).
 */
export function useSessionUser() {
  const [sessionUser, setSessionUser] = useState(() => getStoredSession() || {});

  useEffect(() => {
    const syncSession = () => {
      setSessionUser(getStoredSession() || {});
    };
    window.addEventListener('storage', syncSession);
    window.addEventListener('latitude_session_updated', syncSession);
    return () => {
      window.removeEventListener('storage', syncSession);
      window.removeEventListener('latitude_session_updated', syncSession);
    };
  }, []);

  return sessionUser;
}
