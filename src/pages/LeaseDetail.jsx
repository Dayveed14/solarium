import { useCallback, useEffect, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ApiError, api } from '../api.js';
import { useLiveRefresh } from '../auth/NotificationsContext.jsx';
import { naira } from '../lib/format.js';
import { DEPOSIT_STATUS, STATUS, kindOf } from '../lib/plans.js';

const STANDING = { paid: 'Paid', upcoming: 'Upcoming', grace: 'Due: grace period', late_fee: 'Late: fee added', default: 'Overdue: default' };
const day = (s) => new Date(`${s}T00:00:00Z`).toLocaleDateString('en-NG', { day: 'numeric', month: 'short', year: 'numeric', timeZone: 'UTC' });
const EVENT = {
  deposit_paid: 'Set-up paid', activated: 'Delivered: payments started', paid: 'Payment received', charge_failed: 'Card payment failed', late_fee: 'Late fee added',
  default: 'Marked overdue', reinstated: 'Back in good standing', completed: 'Fully paid', cancelled: 'Cancelled', power_off: 'Power switched off', power_on: 'Power switched on',
  power_override: 'Power restored by TerraVoltix', recovery_due: 'Recovery due', deposit_refund_due: 'Deposit refund due', deposit_refunded: 'Deposit refunded',
};

export default function LeaseDetail() {
  const { ref } = useParams();
  const [data, setData] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const load = useCallback(() => api.lease(ref).then(setData).catch((e) => setError(e.message)), [ref]);
  useLiveRefresh(load);
  useEffect(() => { load(); }, [load]);

  const payNow = async (id) => {
    setBusy(id); setError(null);
    try {
      const r = await api.leasePay(ref, id);
      window.location.assign(r.authorizationUrl);
    } catch (e) { setError(e instanceof ApiError ? e.message : 'Something went wrong.'); setBusy(null); }
  };

  if (error && !data) return <div className="wrap"><p className="form-error" role="alert">{error}</p><Link to="/app" className="btn btn-ghost">Back</Link></div>;
  if (!data) return <p className="muted wrap" role="status">Loading…</p>;
  const p = data.plan;
  const k = kindOf(p);
  const contract = p.kind !== 'lease';
  return (
    <div className="wrap lease-page">
      <p><Link to="/app">← Your dashboard</Link></p>
      <div className="deal-top"><h1>{p.title}</h1><span className={`badge badge-lease-${p.status}`}>{STATUS(p)}</span></div>
      <p className="muted">{k.name} {p.ref} · {contract ? 'equipment owned and serviced by' : 'sold by'} {p.vendorName}</p>
      {error && <p className="form-error" role="alert">{error}</p>}
      {p.power?.status === 'off' && <p className="form-error power-banner" role="alert">Your power is switched off because a payment was missed. It comes back as soon as you pay ({naira(p.overdueAmount)} overdue). Use “Pay now” below.</p>}
      {p.status === 'defaulted' && <p className="form-error">{contract ? (p.recovery?.action === 'disconnect' ? 'This payment is more than the allowed days overdue. The supply may be disconnected unless you pay now' : 'This payment is more than the allowed days overdue. The equipment may be collected unless you pay now') : 'This plan is in default. Please pay what is overdue now'} ({naira(p.overdueAmount)}).</p>}

      <dl className="stat-grid">
        <div className="stat"><dt>{contract ? 'Paid at set-up' : 'Deposit paid'}</dt><dd>{naira(p.deposit)}</dd></div>
        <div className="stat"><dt>Monthly</dt><dd>{naira(p.monthly)}</dd></div>
        <div className="stat"><dt>Paid so far</dt><dd>{naira(p.collected)}</dd></div>
        <div className="stat"><dt>Still to pay</dt><dd>{naira(p.stillToPay)}</dd></div>
        {p.heldDeposit > 0 && <div className="stat"><dt>Security deposit</dt><dd>{naira(p.heldDeposit)}<small className="muted block">{DEPOSIT_STATUS[p.depositStatus]}</small></dd></div>}
        {p.power && <div className={`stat ${p.power.status === 'off' ? 'stat-alert' : ''}`}><dt>Power</dt><dd>{p.power.status === 'on' ? 'On' : 'Off'}</dd></div>}
      </dl>
      <p className="muted">{p.card ? `Monthly payments are charged to your ${p.card.brand ?? 'card'} ending ${p.card.last4}. Paying an instalment by link with another card makes that card the saved one.` : 'We will remind you each month. Pay from the list below.'}</p>

      {p.status === 'awaiting_delivery' && <p>Your monthly payments begin about a month after your equipment is delivered.</p>}
      {p.installments.length > 0 && (
        <table className="lease-table">
          <thead><tr><th>#</th><th>Due</th><th>Amount</th><th>Status</th><th /></tr></thead>
          <tbody>
            {p.installments.map((i) => (
              <tr key={i.id}>
                <td>{i.seq}</td>
                <td>{day(i.dueDate)}</td>
                <td>{naira(i.amount + (i.status === 'paid' ? 0 : i.lateFee))}{i.lateFee > 0 && <small className="muted"> incl. {naira(i.lateFee)} late fee</small>}</td>
                <td>{STANDING[i.standing]}</td>
                <td>{i.status !== 'paid' && ['active', 'defaulted'].includes(p.status) && (
                  <button type="button" className="btn btn-small btn-primary" disabled={busy === i.id} onClick={() => payNow(i.id)}>{busy === i.id ? 'Opening…' : 'Pay now'}</button>
                )}</td>
              </tr>
            ))}
          </tbody>
        </table>
      )}
      <p className="muted small">
        {contract
          ? <>Power goes off {p.power?.cutDays === 1 ? 'the day after' : `${p.power?.cutDays} days after`} a missed due date and returns when you pay. More than {p.terms.defaultDays} days unpaid: one-time {Math.round(p.terms.lateFeePct * 100)}% late fee and the {p.recovery?.action === 'disconnect' ? 'supply may be disconnected' : 'equipment may be collected'}. </>
          : <>Late fee: {Math.round(p.terms.lateFeePct * 100)}% once, after {p.terms.graceDays} days. Default after {p.terms.defaultDays} days overdue. </>}
        See the <Link to="/terms" target="_blank">Terms</Link>.
      </p>
      {data.events.length > 0 && (
        <details><summary>History</summary>
          <ul className="muted">{data.events.map((e, n) => <li key={n}>{EVENT[e.type] ?? e.type}{e.note ? `: ${e.note}` : ''} · {new Date(e.at).toLocaleDateString('en-NG', { day: 'numeric', month: 'short' })}</li>)}</ul>
        </details>
      )}
    </div>
  );
}
