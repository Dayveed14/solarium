import { createContext, useCallback, useContext, useEffect, useMemo, useRef, useState } from 'react';
import { api } from '../api.js';
import { useAuth } from './AuthContext.jsx';

// Keeps the bell up to date. While someone is signed in and the tab is open, it asks the server every 20 seconds
// "anything newer than the last alert I have?". The first answer only fills the bell; every later new alert also
// pops up in the corner and is announced to pages that want to refresh themselves (see useLiveRefresh).
const POLL_MS = 20000;
const MAX_TOASTS = 3;
const SOUND_KEY = 'tv-alert-sound';

const Ctx = createContext(null);
export const useNotifications = () => useContext(Ctx);

function soundOn() {
  try { return localStorage.getItem(SOUND_KEY) !== 'off'; } catch { return true; }
}
// Two short soft notes. Browsers only allow sound after the person has clicked on the page once, which they have by then.
function chime() {
  try {
    const AC = window.AudioContext || window.webkitAudioContext;
    if (!AC) return;
    const ctx = new AC();
    [[880, 0], [1175, 0.14]].forEach(([freq, at]) => {
      const o = ctx.createOscillator();
      const g = ctx.createGain();
      o.type = 'sine'; o.frequency.value = freq;
      g.gain.setValueAtTime(0.0001, ctx.currentTime + at);
      g.gain.exponentialRampToValueAtTime(0.12, ctx.currentTime + at + 0.02);
      g.gain.exponentialRampToValueAtTime(0.0001, ctx.currentTime + at + 0.32);
      o.connect(g); g.connect(ctx.destination);
      o.start(ctx.currentTime + at); o.stop(ctx.currentTime + at + 0.35);
    });
    setTimeout(() => ctx.close().catch(() => {}), 900);
  } catch { /* sound is a nicety */ }
}

export function NotificationsProvider({ children }) {
  const { user } = useAuth();
  const userId = user?.id ?? null;
  const [items, setItems] = useState([]);
  const [unread, setUnread] = useState(0);
  const [toasts, setToasts] = useState([]);
  const [sound, setSoundState] = useState(soundOn);
  const lastId = useRef(0);
  const primed = useRef(false);
  const failures = useRef(0);
  const generation = useRef(0);
  const busy = useRef(false);
  const listeners = useRef(new Set());
  const soundRef = useRef(sound);
  soundRef.current = sound;

  const poll = useCallback(async () => {
    if (!userId || busy.current) return;
    const gen = generation.current;
    busy.current = true;
    try {
      const r = await api.notifications(primed.current ? { after: lastId.current, limit: 50 } : { limit: 20 });
      if (gen !== generation.current) return; // the person signed out or switched account while we waited
      failures.current = 0;
      const fresh = r.items ?? [];
      setUnread(r.unread ?? 0);
      if (fresh.length) {
        lastId.current = Math.max(lastId.current, ...fresh.map((n) => n.id));
        setItems((old) => {
          const seen = new Set(old.map((n) => n.id));
          return [...fresh.filter((n) => !seen.has(n.id)), ...old].slice(0, 100);
        });
      }
      if (primed.current && fresh.length) {
        const oldestFirst = [...fresh].reverse();
        const shown = oldestFirst.length > MAX_TOASTS
          ? [{ id: `sum-${lastId.current}`, title: `${oldestFirst.length} new notifications`, body: 'Open the bell to see them.', link: '/app/notifications', kind: 'summary' }]
          : oldestFirst;
        setToasts((old) => [...old, ...shown].slice(-MAX_TOASTS));
        if (soundRef.current) chime();
        listeners.current.forEach((fn) => { try { fn(fresh); } catch { /* one page's problem is not another's */ } });
      }
      primed.current = true;
    } catch (e) {
      failures.current += 1;
      if (e?.status === 401) generation.current += 1; // signed out elsewhere; the auth screen takes it from here
    } finally {
      busy.current = false;
    }
  }, [userId]);

  // Start fresh for each person (sign-in, sign-out, switching between a person's accounts).
  useEffect(() => {
    generation.current += 1;
    lastId.current = 0; primed.current = false; failures.current = 0; busy.current = false;
    setItems([]); setUnread(0); setToasts([]);
    if (!userId) return undefined;
    let timer;
    const loop = async () => {
      if (document.visibilityState === 'visible') await poll();
      timer = setTimeout(loop, POLL_MS * 2 ** Math.min(failures.current, 3));
    };
    loop();
    const wake = () => { if (document.visibilityState === 'visible') { clearTimeout(timer); loop(); } };
    document.addEventListener('visibilitychange', wake);
    window.addEventListener('online', wake);
    return () => { clearTimeout(timer); document.removeEventListener('visibilitychange', wake); window.removeEventListener('online', wake); generation.current += 1; };
  }, [userId, poll]);

  // The tab title shows "(2) …" while something is unread, so a vendor in another tab still notices.
  useEffect(() => {
    const titleEl = document.querySelector('title');
    if (!titleEl) return undefined;
    const apply = () => {
      const base = document.title.replace(/^\(\d+\+?\)\s/, '');
      const want = unread > 0 && userId ? `(${unread > 99 ? '99+' : unread}) ${base}` : base;
      if (document.title !== want) document.title = want;
    };
    apply();
    const mo = new MutationObserver(apply);
    mo.observe(titleEl, { childList: true, characterData: true, subtree: true });
    return () => { mo.disconnect(); document.title = document.title.replace(/^\(\d+\+?\)\s/, ''); };
  }, [unread, userId]);

  const markRead = useCallback(async (id) => {
    let wasUnread = false;
    setItems((old) => old.map((n) => { if (n.id === id && !n.read) { wasUnread = true; return { ...n, read: true }; } return n; }));
    if (wasUnread) setUnread((u) => Math.max(0, u - 1));
    try { const r = await api.notificationRead(id); setUnread(r.unread); } catch { /* the next poll corrects the count */ }
  }, []);
  const markAllRead = useCallback(async () => {
    setItems((old) => old.map((n) => ({ ...n, read: true })));
    setUnread(0);
    try { await api.notificationsReadAll(); } catch { /* the next poll corrects the count */ }
  }, []);
  const dismissToast = useCallback((id) => setToasts((old) => old.filter((t) => t.id !== id)), []);
  const setSound = useCallback((on) => {
    setSoundState(on);
    try { localStorage.setItem(SOUND_KEY, on ? 'on' : 'off'); } catch { /* private mode */ }
  }, []);
  const subscribe = useCallback((fn) => { listeners.current.add(fn); return () => listeners.current.delete(fn); }, []);

  const value = useMemo(
    () => ({ items, unread, toasts, sound, setSound, markRead, markAllRead, dismissToast, subscribe, refresh: poll }),
    [items, unread, toasts, sound, setSound, markRead, markAllRead, dismissToast, subscribe, poll]
  );
  return <Ctx.Provider value={value}>{children}</Ctx.Provider>;
}

// A page calls this with its own "load the data again" function. When a new alert arrives, the page reloads quietly,
// so a vendor sees the new order appear without pressing anything.
export function useLiveRefresh(reload) {
  const note = useNotifications();
  const ref = useRef(reload);
  ref.current = reload;
  const subscribe = note?.subscribe;
  useEffect(() => {
    if (!subscribe) return undefined;
    let t;
    const off = subscribe(() => { clearTimeout(t); t = setTimeout(() => { Promise.resolve(ref.current?.()).catch(() => {}); }, 400); });
    return () => { off(); clearTimeout(t); };
  }, [subscribe]);
}
