import { useEffect, useRef, useState } from 'react';
import { Link, useLocation, useNavigate } from 'react-router-dom';
import { useNotifications } from '../auth/NotificationsContext.jsx';
import { timeAgo } from '../lib/timeAgo.js';

// The bell in the header: a count of unread alerts, and a panel with the latest ones.
export default function NotificationBell() {
  const n = useNotifications();
  const navigate = useNavigate();
  const { pathname } = useLocation();
  const [open, setOpen] = useState(false);
  const box = useRef(null);
  const btn = useRef(null);

  useEffect(() => { setOpen(false); }, [pathname]);
  useEffect(() => {
    if (!open) return undefined;
    const onDown = (e) => { if (box.current && !box.current.contains(e.target)) setOpen(false); };
    const onKey = (e) => { if (e.key === 'Escape') { setOpen(false); btn.current?.focus(); } };
    document.addEventListener('mousedown', onDown);
    document.addEventListener('touchstart', onDown);
    document.addEventListener('keydown', onKey);
    return () => { document.removeEventListener('mousedown', onDown); document.removeEventListener('touchstart', onDown); document.removeEventListener('keydown', onKey); };
  }, [open]);

  if (!n) return null;
  const { items, unread, markRead, markAllRead, sound, setSound } = n;
  const latest = items.slice(0, 8);
  const label = unread > 0 ? `Notifications, ${unread} unread` : 'Notifications';

  const go = (item) => {
    if (!item.read) markRead(item.id);
    setOpen(false);
    if (item.link) navigate(item.link);
  };

  return (
    <div className="bell" ref={box}>
      <button ref={btn} type="button" className="bell-btn" aria-label={label} aria-haspopup="true" aria-expanded={open} onClick={() => setOpen((o) => !o)}>
        <svg viewBox="0 0 24 24" width="22" height="22" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" aria-hidden="true">
          <path d="M6 9a6 6 0 0 1 12 0c0 5 2 6.5 2 6.5H4S6 14 6 9z" /><path d="M10 19a2 2 0 0 0 4 0" />
        </svg>
        {unread > 0 && <span className="bell-count" aria-hidden="true">{unread > 99 ? '99+' : unread}</span>}
      </button>

      {open && (
        <div className="bell-panel" role="dialog" aria-label="Notifications">
          <div className="bell-head">
            <strong>Notifications</strong>
            <button type="button" className="bell-link" onClick={markAllRead} disabled={unread === 0}>Mark all read</button>
          </div>
          {latest.length === 0 ? (
            <p className="bell-empty">Nothing yet. New orders and updates will show up here.</p>
          ) : (
            <ul className="bell-list">
              {latest.map((item) => (
                <li key={item.id}>
                  <button type="button" className={`bell-item${item.read ? '' : ' is-unread'}`} onClick={() => go(item)}>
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
          )}
          <div className="bell-foot">
            <Link to="/app/notifications" onClick={() => setOpen(false)}>See all</Link>
            <label className="bell-sound"><input type="checkbox" checked={sound} onChange={(e) => setSound(e.target.checked)} /> Sound</label>
          </div>
        </div>
      )}
    </div>
  );
}
