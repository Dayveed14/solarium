import { useState } from 'react';

const API = import.meta.env.VITE_API_URL ?? '';

// A small picture for dashboard rows. A product with no picture, or one that will not load, is flagged right here
// so a vendor finds out in the dashboard and not only after looking at the shop.
export default function Thumb({ url, alt = '', extra = 0 }) {
  const [failed, setFailed] = useState(false);
  const bad = !url || failed;
  return (
    <div className={`row-thumb${bad ? ' row-thumb-bad' : ''}`}>
      {bad ? (
        <span role="img" aria-label={url ? 'Picture is not loading' : 'No picture yet'}>{url ? 'Not loading' : 'No picture'}</span>
      ) : (
        <img src={`${API}${url}`} alt={alt} loading="lazy" onError={() => setFailed(true)} />
      )}
      {!bad && extra > 0 && <em className="row-thumb-count" title={`${extra} more picture${extra > 1 ? 's' : ''}`}>+{extra}</em>}
    </div>
  );
}
