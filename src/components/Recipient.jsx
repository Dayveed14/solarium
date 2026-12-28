import { useAuth } from '../auth/AuthContext.jsx';
import { useShop } from '../auth/ShopContext.jsx';

// Nigerian numbers as people type them: 0803 123 4567, 803 123 4567, +234 803 123 4567.
export const validPhone = (v) => /^(?:\+?234|0)?[789][01]\d{8}$/.test(String(v ?? '').replace(/[\s()-]/g, ''));

// Is the parcel going to somebody else's state? Then a receiver is needed before paying.
export function useRecipient(recipient) {
  const { user } = useAuth();
  const shop = useShop();
  const other = shop.mode === 'other' && Boolean(shop.dest);
  const crossState = other && Boolean(user?.address?.state) && shop.dest.state !== user.address.state;
  const name = recipient.name.trim();
  const phone = recipient.phone.trim();
  const ready = !crossState || (name.length > 1 && validPhone(phone));
  const body = other && (name || phone) ? { ...(name ? { name } : {}), ...(phone ? { phone } : {}) } : {};
  return { other, crossState, ready, body };
}

export default function Recipient({ recipient, onChange, crossState, errors = {} }) {
  const badPhone = recipient.phone.trim() && !validPhone(recipient.phone);
  return (
    <fieldset className="recipient">
      <legend>Who is receiving this?</legend>
      <p className="muted small">
        {crossState
          ? 'You are ordering for someone in another state. The rider will call this person on arrival, so we need their name and phone number.'
          : 'Optional. Leave blank if it comes to you. Otherwise the rider will call this person.'}
      </p>
      <label>Receiver&apos;s name{crossState && ' *'}
        <input type="text" autoComplete="off" value={recipient.name} onChange={(e) => onChange({ ...recipient, name: e.target.value })} aria-invalid={Boolean(errors['destination.name'])} />
      </label>
      {errors['destination.name'] && <small className="err">{errors['destination.name']}</small>}
      <label>Receiver&apos;s phone number{crossState && ' *'}
        <input type="tel" inputMode="tel" autoComplete="off" placeholder="0803 123 4567" value={recipient.phone} onChange={(e) => onChange({ ...recipient, phone: e.target.value })} aria-invalid={Boolean(badPhone || errors['destination.phone'])} />
      </label>
      {(badPhone || errors['destination.phone']) && <small className="err">{errors['destination.phone'] ?? 'Enter a Nigerian phone number, like 0803 123 4567'}</small>}
    </fieldset>
  );
}
