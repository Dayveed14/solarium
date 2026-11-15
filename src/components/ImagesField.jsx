import { useRef, useState } from 'react';
import { api } from '../api.js';
import { shrink } from '../lib/shrink.js';

const API = import.meta.env.VITE_API_URL ?? '';
const TYPES = /^image\/(jpeg|png|webp)$/;

// Several pictures for one product or deal. The first one is the main picture (shown in the shop list and in the cart);
// the others appear in the gallery on the product page. `images` is a list of { id, url }.
export default function ImagesField({ label = 'Pictures', images, onChange, max = 6, upload }) {
  const input = useRef(null);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const pick = async (e) => {
    const files = [...(e.target.files ?? [])];
    e.target.value = '';
    if (files.length === 0) return;
    setError(null);
    const room = max - images.length;
    if (room <= 0) { setError(`You can add up to ${max} pictures.`); return; }
    const chosen = files.slice(0, room);
    const problems = [];
    if (files.length > room) problems.push(`Only ${room} more picture${room > 1 ? 's' : ''} fit (the limit is ${max}).`);
    setBusy(true);
    let next = images;
    for (const file of chosen) {
      if (!TYPES.test(file.type)) { problems.push(`${file.name || 'A file'} is not a JPEG, PNG or WebP picture.`); continue; }
      try {
        const res = await (upload ?? api.uploadImage)(await shrink(file));
        next = [...next, { id: res.id, url: res.url }];
        onChange(next);
      } catch (err) {
        problems.push(`${file.name || 'A picture'}: ${err.message || 'could not upload.'}`);
      }
    }
    setBusy(false);
    if (problems.length) setError(problems.join(' '));
  };

  const remove = (i) => onChange(images.filter((_, n) => n !== i));
  const makeMain = (i) => onChange([images[i], ...images.filter((_, n) => n !== i)]);
  const move = (i, d) => {
    const j = i + d;
    if (j < 1 || j >= images.length) return;
    const copy = [...images];
    [copy[i], copy[j]] = [copy[j], copy[i]];
    onChange(copy);
  };

  return (
    <div className="field image-field">
      <span>{label} <em>(optional, up to {max})</em></span>
      <ul className="img-tiles">
        {images.map((img, i) => (
          <li key={img.id} className={`img-tile${i === 0 ? ' img-main' : ''}`}>
            <div className="image-box"><img src={`${API}${img.url}`} alt={i === 0 ? 'Main picture' : `Picture ${i + 1}`} /></div>
            {i === 0 && <strong className="img-tag">Main</strong>}
            <div className="img-actions">
              {i > 0 && <button type="button" className="link-btn" onClick={() => makeMain(i)}>Make main</button>}
              {i > 1 && <button type="button" className="link-btn" aria-label={`Move picture ${i + 1} earlier`} onClick={() => move(i, -1)}>←</button>}
              {i > 0 && i < images.length - 1 && <button type="button" className="link-btn" aria-label={`Move picture ${i + 1} later`} onClick={() => move(i, 1)}>→</button>}
              <button type="button" className="link-btn" onClick={() => remove(i)}>Remove</button>
            </div>
          </li>
        ))}
        {images.length < max && (
          <li className="img-tile">
            <input ref={input} type="file" accept="image/jpeg,image/png,image/webp" multiple onChange={pick} hidden />
            <button type="button" className="image-box img-add" disabled={busy} onClick={() => input.current?.click()}>
              {busy ? 'Uploading…' : images.length === 0 ? '+ Add pictures' : '+ Add more'}
            </button>
          </li>
        )}
      </ul>
      <small>The first picture is the main one. You can pick several at once; we shrink them for you.</small>
      {error && <small className="err" role="alert">{error}</small>}
    </div>
  );
}
