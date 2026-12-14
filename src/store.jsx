// Demo data store: starts from the Google Sheet test data, saves every change in this browser.
import React, { createContext, useContext, useMemo, useState, useCallback, useEffect } from 'react';
import seed from './data/seed.json';
import { derive, todayISO } from './lib.js';

const KEY = 'ksg-partnerships-demo-v1';
const USER_KEY = 'ksg-partnerships-user';

function load() {
  try {
    const s = JSON.parse(localStorage.getItem(KEY) || 'null');
    if (s && s.version === seed.version) return s;
  } catch (e) { /* storage blocked: run in memory */ }
  return structuredClone(seed);
}

const Ctx = createContext(null);

export function StoreProvider({ children }) {
  const [state, setState] = useState(load);
  const [userId, setUserId] = useState(() => { try { return localStorage.getItem(USER_KEY) || ''; } catch (e) { return ''; } });
  const [toast, setToast] = useState(null);

  useEffect(() => { try { localStorage.setItem(KEY, JSON.stringify(state)); } catch (e) { /* ignore */ } }, [state]);
  useEffect(() => { try { userId ? localStorage.setItem(USER_KEY, userId) : localStorage.removeItem(USER_KEY); } catch (e) { /* ignore */ } }, [userId]);
  useEffect(() => { if (!toast) return; const t = setTimeout(() => setToast(null), 3200); return () => clearTimeout(t); }, [toast]);

  const user = state.users.find((u) => u.id === userId) || null;

  // update(draft => { ...mutate... }, 'audit text', 'toast text')
  const update = useCallback((fn, auditText, toastText) => {
    setState((prev) => {
      const next = structuredClone(prev);
      fn(next);
      if (auditText) next.audit.unshift({ at: new Date().toISOString().slice(0, 16), who: user?.name || 'Someone', what: auditText });
      return next;
    });
    if (toastText) setToast(toastText);
  }, [user]);

  const reset = useCallback(() => { setState(structuredClone(seed)); setToast('Demo data reset to the test data from the Google Sheet'); }, []);
  const D = useMemo(() => derive(state), [state]);

  const value = { st: state, D, user, setUserId, update, reset, toast, setToast, today: todayISO() };
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}
export const useStore = () => useContext(Ctx);
