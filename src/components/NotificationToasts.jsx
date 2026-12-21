import { useEffect, useState } from 'react';
import { useNavigate } from 'react-router-dom';
import { useNotifications } from '../auth/NotificationsContext.jsx';

const SHOW_MS = 9000;

function Toast({ toast, onClose, onOpen }) {
  const [hover, setHover] = useState(false);
  useEffect(() => {
    if (hover) return undefined;
    const t = setTimeout(onClose, SHOW_MS);
    return () => clearTimeout(t);
  }, [hover, onClose]);
  return (
    <div className="toast" onMouseEnter={() => setHover(true)} onMouseLeave={() => setHover(false)}>
      <button type="button" className="toast-main" onClick={onOpen}>
        <strong>{toast.title}</strong>
        {toast.body && <span>{toast.body}</span>}
        <small>{toast.link ? 'Tap to open' : 'Just now'}</small>
      </button>
      <button type="button" className="toast-x" aria-label="Dismiss" onClick={onClose}>×</button>
    </div>
  );
}

// The pop-ups in the bottom-right corner. A screen reader announces each one politely.
export default function NotificationToasts() {
  const n = useNotifications();
  const navigate = useNavigate();
  if (!n || n.toasts.length === 0) return <div className="toasts" aria-live="polite" aria-atomic="false" />;
  const { toasts, dismissToast, markRead } = n;
  return (
    <div className="toasts" aria-live="polite" aria-atomic="false">
      {toasts.map((t) => (
        <Toast
          key={t.id}
          toast={t}
          onClose={() => dismissToast(t.id)}
          onOpen={() => { dismissToast(t.id); if (typeof t.id === 'number') markRead(t.id); if (t.link) navigate(t.link); }}
        />
      ))}
    </div>
  );
}
