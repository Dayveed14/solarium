import { useEffect, useRef, useState } from 'react';
import Dialog from './Dialog.jsx';

const API = import.meta.env.VITE_API_URL ?? '';

// Product page pictures: one large picture, a row of small ones underneath, arrows and swipe to move, and a
// click to see the picture larger. With a single picture or none it looks like before.
export default function Gallery({ images, name }) {
  const [i, setI] = useState(0);
  const [zoom, setZoom] = useState(false);
  const touch = useRef(null);
  const count = images.length;

  useEffect(() => { setI(0); }, [images[0]?.url, count]);

  const go = (d) => setI((x) => (x + d + count) % count);
  const key = (e) => {
    if (count < 2) return;
    if (e.key === 'ArrowRight') { e.preventDefault(); go(1); }
    if (e.key === 'ArrowLeft') { e.preventDefault(); go(-1); }
  };
  const start = (e) => { touch.current = e.touches[0].clientX; };
  const end = (e) => {
    if (touch.current == null || count < 2) return;
    const dx = e.changedTouches[0].clientX - touch.current;
    touch.current = null;
    if (Math.abs(dx) > 40) go(dx < 0 ? 1 : -1);
  };

  if (count === 0) return <div className="item-pic"><span aria-hidden="true">☀</span></div>;
  const cur = images[Math.min(i, count - 1)];

  return (
    <div className="gallery" role="group" aria-roledescription="gallery" aria-label={`${name} pictures`}>
      <div className="item-pic gallery-main" tabIndex={0} onKeyDown={key} onTouchStart={start} onTouchEnd={end}>
        <button type="button" className="gallery-zoom" onClick={() => setZoom(true)} aria-label="View larger">
          <img src={`${API}${cur.url}`} alt={count > 1 ? `${name}, picture ${i + 1} of ${count}` : name} />
        </button>
        {count > 1 && (
          <>
            <button type="button" className="gallery-nav gallery-prev" onClick={() => go(-1)} aria-label="Previous picture">‹</button>
            <button type="button" className="gallery-nav gallery-next" onClick={() => go(1)} aria-label="Next picture">›</button>
            <span className="gallery-count" aria-hidden="true">{i + 1} / {count}</span>
          </>
        )}
      </div>
      {count > 1 && (
        <ul className="gallery-thumbs">
          {images.map((img, n) => (
            <li key={img.url}>
              <button type="button" className={n === i ? 'on' : ''} onClick={() => setI(n)} aria-label={`Show picture ${n + 1}`} aria-current={n === i}>
                <img src={`${API}${img.url}`} alt="" loading="lazy" />
              </button>
            </li>
          ))}
        </ul>
      )}
      {zoom && (
        <Dialog title={name} onClose={() => setZoom(false)} wide>
          <div className="gallery-zoomed" onKeyDown={key}>
            <img src={`${API}${cur.url}`} alt={name} />
            {count > 1 && (
              <div className="gallery-zoom-nav">
                <button type="button" className="btn btn-ghost" onClick={() => go(-1)}>‹ Previous</button>
                <span>{i + 1} / {count}</span>
                <button type="button" className="btn btn-ghost" onClick={() => go(1)}>Next ›</button>
              </div>
            )}
          </div>
        </Dialog>
      )}
    </div>
  );
}
