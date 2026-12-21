import { useEffect, useRef, useState } from 'react';
import { Link, useNavigate, useParams } from 'react-router-dom';
import { ApiError, api } from '../api.js';
import { useShop } from '../auth/ShopContext.jsx';
import LocationBar from '../components/LocationBar.jsx';
import TermsCheck from '../components/TermsCheck.jsx';
import Recipient, { useRecipient } from '../components/Recipient.jsx';
import { naira } from '../lib/format.js';
import { TERMS_VERSION } from '../lib/terms.js';

const left = (min) => (min == null ? '' : min >= 120 ? `${Math.floor(min / 60)} hours` : `${Math.max(1, min)} minutes`);

// The page a customer lands on from "Your request was accepted": the final price with delivery, the Terms, then pay.
export default function RequestPay() {
  const { id } = useParams();
  const shop = useShop();
  const navigate = useNavigate();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [agreed, setAgreed] = useState(false);
  const [charge, setCharge] = useState(false);
  const [paying, setPaying] = useState(false);
  const [recipient, setRecipient] = useState({ name: '', phone: '' });
  const [fieldErrors, setFieldErrors] = useState({});
  const busy = useRef(false); // a second tap while the first is working does nothing

  const rcv = useRecipient(recipient);
  const destBody = shop.mode === 'other' && shop.dest ? { line: shop.dest.line, state: shop.dest.state, areaId: shop.dest.areaId, ...rcv.body } : undefined;
  const destKey = JSON.stringify(destBody ? { ...destBody, name: undefined, phone: undefined } : null) + (shop.dest?.areaId ?? '');

  useEffect(() => {
    if (!shop.dest) return undefined;
    let cancelled = false;
    setError(null);
    api.requestQuote(id, destBody)
      .then((r) => !cancelled && setData(r))
      .catch((e) => { if (!cancelled) { setData(null); setError(e.message); } });
    return () => { cancelled = true; };
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [id, destKey]);

  const pay = async () => {
    if (busy.current) return;
    busy.current = true;
    setPaying(true);
    setError(null);
    try {
      const res = await api.requestPay(id, destBody, TERMS_VERSION, lease ? charge : undefined);
      if (res.alreadyPaid) { navigate(`/app/orders/${res.order.ref}`); return; }
      try { sessionStorage.setItem('solalium.pending', res.order.ref); } catch { /* ignore */ }
      window.location.assign(res.payment.authorizationUrl);
    } catch (e) {
      setFieldErrors(e instanceof ApiError ? (e.details?.fields ?? {}) : {});
      setError(e instanceof ApiError ? e.message : 'Something went wrong. Please try again.');
      setPaying(false);
      busy.current = false;
    }
  };

  const q = data?.quote;
  const lease = data?.lease;
  const kind = lease?.kind ?? 'lease';
  const supplier = data?.request?.vendorName ?? 'the supplier';
  return (
    <div className="wrap cart-page">
      <h1>Pay for your request</h1>
      <LocationBar />
      {error && <p className="form-error" role="alert">{error}</p>}
      {!data && !error && <p className="muted" role="status">Loading the price…</p>}
      {q && (
        <div className="cart-grid">
          <ul className="cart-lines">
            {q.lines.map((l) => (
              <li key={`${l.kind}-${l.id}`} className="cart-line">
                <div className="cart-info"><strong>{l.name}</strong><small>{l.vendorName}</small></div>
                <span className="muted">{l.kind === 'product' ? `× ${l.qty}` : '1 package'}</span>
                <span className="cart-price">{naira(l.lineTotal)}</span>
              </li>
            ))}
          </ul>
          <aside className="cart-summary" aria-label="Order summary">
            <h2>{data.request.vendorName} accepted</h2>
            {data.request.expiresInMinutes != null && <p className="muted">This payment link stays open for {left(data.request.expiresInMinutes)}.</p>}
            <dl className="summary-list">
              <div><dt>{!lease ? 'Items' : kind === 'lease' ? 'Deposit' : 'Set-up and refundable deposit'}</dt><dd>{naira(q.subtotal)}</dd></div>
              {q.serviceCharge > 0 && <div><dt>Service charge</dt><dd>{naira(q.serviceCharge)}</dd></div>}
              <div><dt>Delivery</dt><dd>{naira(q.deliveryFee)}</dd></div>
              <div className="total"><dt>{lease ? 'Pay today' : 'Total'}</dt><dd>{naira(q.total)}</dd></div>
            </dl>
            {lease && kind === 'lease' && (
              <div className="lease-box">
                <h3>Then {lease.months} monthly payments</h3>
                <p><strong>{naira(lease.monthly)}</strong> a month, starting {lease.firstDueDays} days after delivery. Total plan cost {naira(lease.totalContract)} (cash price {naira(lease.cashPrice)}).</p>
                <ul className="muted">
                  <li>Charged automatically to the card you pay the deposit with.</li>
                  <li>A payment more than {lease.graceDays} days late adds a one-time late fee of {Math.round(lease.lateFeePct * 100)}% of that payment.</li>
                  <li>More than {lease.defaultDays} days late is default: we may ask for the equipment back.</li>
                  <li>The equipment is yours after the last payment.</li>
                </ul>
              </div>
            )}
            {lease && kind !== 'lease' && (
              <div className="lease-box">
                <h3>{kind === 'eaas' ? 'Energy as a service' : 'Rent'}: {lease.months} monthly payments</h3>
                <p>
                  Today you pay {lease.upfront > 0 ? <>the <strong>{naira(lease.upfront)}</strong> set-up fee plus </> : null}a <strong>{naira(lease.heldDeposit)}</strong> refundable security deposit, plus delivery.
                  Then <strong>{naira(lease.monthly)}</strong> a month, starting {lease.firstDueDays} days after delivery.
                </p>
                <ul className="muted">
                  <li>{supplier} owns the equipment. {kind === 'eaas' ? `They install, service and repair it.` : `You look after it, and you pay for servicing and for any fault or damage.`}</li>
                  <li>Charged automatically to the card you pay with today.</li>
                  <li><strong>No payment, no power:</strong> if a payment is missed, your supply is switched off the day after the due date. It comes back as soon as you pay.</li>
                  <li>More than {lease.graceDays} days unpaid adds a one-time late fee of {Math.round(lease.lateFeePct * 100)}% and the supplier may collect the equipment (or the supply may be disconnected for a shared site).</li>
                  <li>Your {naira(lease.heldDeposit)} deposit is refunded when the contract is fully paid.</li>
                </ul>
              </div>
            )}
            {rcv.other && <Recipient recipient={recipient} onChange={setRecipient} crossState={rcv.crossState} errors={fieldErrors} />}
            <TermsCheck checked={agreed} onChange={setAgreed} />
            {lease && (
              <label className="terms-check">
                <input type="checkbox" checked={charge} onChange={(e) => setCharge(e.target.checked)} />
                <span>I agree that my card will be saved by Paystack and charged {naira(lease.monthly)} each month until the {kind === 'lease' ? 'plan' : 'contract'} is paid.</span>
              </label>
            )}
            <button type="button" className="btn btn-primary" disabled={paying || !agreed || !rcv.ready || (lease && !charge)} onClick={pay}>{paying ? 'Taking you to payment…' : lease ? (kind === 'lease' ? 'Pay deposit with card' : 'Pay set-up and deposit with card') : 'Pay with Paystack'}</button>
            <p className="muted small">Payments are handled by Paystack. We never see your card details.</p>
          </aside>
        </div>
      )}
      {error && <p><Link to="/app" className="btn btn-ghost">Back to your dashboard</Link></p>}
    </div>
  );
}
