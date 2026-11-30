// src/hooks/useTicketSync.js
// Reactive ticket hook for IT Helpdesk, HR Tickets, DevOps Queue, and Employee Helpdesk.
// Automatically scopes tickets to an authorized department and reloads whenever anything changes.

import { useState, useEffect, useCallback, useRef } from 'react';
import toast from 'react-hot-toast';
import { callOdooKw } from '../services/api/apiSlice';
import {
  ALL_TICKETS_STORAGE_KEY,
  IT_TICKETS_STORAGE_KEY,
  filterTicketsByDepartment,
  getAllStoredTickets,
  mapRawOdooTicket,
  mergeOdooTicketsWithLocal,
} from '../services/employeeService';

/**
 * Subscribe to and synchronize department-scoped helpdesk tickets.
 * Reloads automatically on local ticket mutations, cross-tab storage edits,
 * window focus/visibility changes, and periodic background Odoo polling.
 */
export function useTicketSync({
  department = null,
  defaultRequester = 'Employee',
  autoRefreshMs = 20000,
} = {}) {
  const [tickets, setTickets] = useState(() => getAllStoredTickets(department));
  const [isLoading, setIsLoading] = useState(true);
  const isFetchingRef = useRef(false);
  const isMountedRef = useRef(true);

  useEffect(() => {
    isMountedRef.current = true;
    return () => {
      isMountedRef.current = false;
    };
  }, []);

  const syncFromStorage = useCallback(
    (incomingList = null) => {
      const next = Array.isArray(incomingList)
        ? filterTicketsByDepartment(incomingList, department)
        : getAllStoredTickets(department);
      if (isMountedRef.current) {
        setTickets(next);
      }
    },
    [department]
  );

  const reloadTickets = useCallback(
    async ({ silent = true, toastMessage = null } = {}) => {
      if (isFetchingRef.current) return;
      isFetchingRef.current = true;
      if (!silent && isMountedRef.current) {
        setIsLoading(true);
      }

      let syncedFromOdoo = false;
      try {
        const rawTickets = await callOdooKw('employee.ticket', 'search_read', [[]], {
          fields: ['id', 'topic', 'user_id', 'issue', 'state', 'create_date', 'solve_date', 'write_date'],
          order: 'create_date desc',
        });

        if (Array.isArray(rawTickets)) {
          const mappedAll = rawTickets.map((t) => mapRawOdooTicket(t, defaultRequester));
          const mergedAll = mergeOdooTicketsWithLocal(mappedAll);
          if (isMountedRef.current) {
            setTickets(filterTicketsByDepartment(mergedAll, department));
          }
          syncedFromOdoo = true;
        }
      } catch (err) {
        console.warn('Ticket live Odoo sync fallback to local persistent store:', err);
      } finally {
        if (!syncedFromOdoo) {
          syncFromStorage();
        }
        isFetchingRef.current = false;
        if (isMountedRef.current) {
          setIsLoading(false);
        }
        if (!silent && toastMessage) {
          toast.success(toastMessage);
        }
      }
    },
    [department, defaultRequester, syncFromStorage]
  );

  // Sync immediately when department scope changes + fetch fresh Odoo data
  useEffect(() => {
    let cancelled = false;
    Promise.resolve().then(() => {
      if (cancelled) return;
      syncFromStorage();
      reloadTickets({ silent: true });
    });
    return () => {
      cancelled = true;
    };
  }, [department, syncFromStorage, reloadTickets]);

  // Listen to in-app ticket mutations, cross-tab storage updates, focus, and visibility changes
  useEffect(() => {
    const handleTicketMutation = (event) => {
      syncFromStorage(event?.detail);
    };

    const handleCrossTabStorage = (event) => {
      if (
        !event.key ||
        event.key === ALL_TICKETS_STORAGE_KEY ||
        event.key === IT_TICKETS_STORAGE_KEY
      ) {
        syncFromStorage();
        reloadTickets({ silent: true });
      }
    };

    const handleForceReload = () => {
      reloadTickets({ silent: true });
    };

    const handleVisibilityOrFocus = () => {
      if (document.visibilityState === 'visible') {
        syncFromStorage();
        reloadTickets({ silent: true });
      }
    };

    window.addEventListener('latitude_tickets_updated', handleTicketMutation);
    window.addEventListener('latitude_tickets_force_reload', handleForceReload);
    window.addEventListener('storage', handleCrossTabStorage);
    window.addEventListener('focus', handleVisibilityOrFocus);
    document.addEventListener('visibilitychange', handleVisibilityOrFocus);

    let intervalId = null;
    if (autoRefreshMs > 0) {
      intervalId = window.setInterval(() => {
        if (document.visibilityState === 'visible') {
          reloadTickets({ silent: true });
        }
      }, autoRefreshMs);
    }

    return () => {
      window.removeEventListener('latitude_tickets_updated', handleTicketMutation);
      window.removeEventListener('latitude_tickets_force_reload', handleForceReload);
      window.removeEventListener('storage', handleCrossTabStorage);
      window.removeEventListener('focus', handleVisibilityOrFocus);
      document.removeEventListener('visibilitychange', handleVisibilityOrFocus);
      if (intervalId !== null) {
        window.clearInterval(intervalId);
      }
    };
  }, [autoRefreshMs, syncFromStorage, reloadTickets]);

  return {
    tickets,
    setTickets,
    isLoading,
    reloadTickets,
  };
}

export default useTicketSync;
