import { useCallback, useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { api } from '../api.js';
import { useNotifications } from '../auth/NotificationsContext.jsx';
import { timeAgo } from '../lib/timeAgo.js';

const PAGE = 20;

// Every alert, newest first, with "unread only" and "load older".
export default function Notifications() {
  const note = useNotifications();
  const navigate = useNavigate();
  const [unreadOnly, setUnreadOnly] = useState(false);
  const [rows, setRows] = useState([]);
  const [more, setMore] = useState(false);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState(null);

  const load = useCallback(async (before) => {
    setLoading(true); setError(null);
    try {
      const r = await api.notifications({ before, limit: PAGE, unread: unreadOnly });
      setRows((old) => (before ? [...old, ...r.items] : r.items));
      setMore(r.items.length === PAGE);
    } catch (e) { setError(e.message); }
    setLoading(false);
  }, [unreadOnly]);
  useEffect(() => { load(0); }, [load]);

  // When the bell receives something new, show it here too without a refresh.
  const newest = note?.items?.[0]?.id ?? 0;
  useEffect(() => { if (newest) load(0); }, [newest]); // eslint-disable-line react-hooks/exhaustive-deps

  const open = (item) => {
    if (!item.read) { note?.markRead(item.id); setRows((old) => old.map((r) => (r.id === item.id ? { ...r, read: true } : r))); }
    if (item.link) navigate(item.link);
  };
  const readAll = async () => { await note?.markAllRead(); setRows((old) => old.map((r) => ({ ...r, read: true }))); };

  return (
    <section className="wrap page notif-page">
      <h1>Notifications</h1>
      <div className="notif-bar">
        <div className="tabs" role="tablist" aria-label="Filter">
          <button type="button" role="tab" aria-selected={!unreadOnly} className={!unreadOnly ? 'is-active' : ''} onClick={() => setUnreadOnly(false)}>All</button>
          <button type="button" role="tab" aria-selected={unreadOnly} className={unreadOnly ? 'is-active' : ''} onClick={() => setUnreadOnly(true)}>Unread{note?.unread ? ` (${note.unread})` : ''}</button>
        </div>
        <button type="button" className="btn btn-small btn-ghost" onClick={readAll} disabled={!note?.unread}>Mark all read</button>
      </div>
      {error && <p className="err" role="alert">{error}</p>}
      {rows.length === 0 && !loading && <p className="muted">{unreadOnly ? 'You are all caught up.' : 'Nothing yet. Orders, payments and job updates will show up here as they happen.'}</p>}
      <ul className="notif-list">
        {rows.map((item) => (
          <li key={item.id}>
            <button type="button" className={`notif-row${item.read ? '' : ' is-unread'}`} onClick={() => open(item)}>
              <span className="bell-dot" aria-hidden="true" />
              <span className="bell-text">
                <strong>{item.title}</strong>
                {item.body && <span>{item.body}</span>}
                <small>{timeAgo(item.createdAt)}</small>
              </span>
            </button>
          </li>
        ))}
      </ul>
      {loading && <p className="muted">Loading…</p>}
      {more && !loading && <button type="button" className="btn btn-ghost" onClick={() => load(rows.at(-1).id)}>Load older</button>}
      <p className="muted"><Link to="/app">Back to dashboard</Link></p>
    </section>
  );
}
