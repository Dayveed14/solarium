import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useLiveRefresh } from '../../auth/NotificationsContext.jsx';
import { naira } from '../../lib/format.js';
import { DEPOSIT_STATUS, STATUS, kindOf } from '../../lib/plans.js';

const STATUSES = ['awaiting_delivery', 'active', 'completed', 'defaulted', 'cancelled'];

export default function AdminLeases() {
  const [status, setStatus] = useState('');
  const [kind, setKind] = useState('');
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState(null);
  const [busy, setBusy] = useState(null);
  const load = useCallback(() => api.adminLeases(status).then((r) => setPlans(r.plans)).catch((e) => setError(e.message)), [status]);
  useLiveRefresh(load);
  useEffect(() => { load(); }, [load]);
  const act = async (key, fn) => { setBusy(key); setError(null); try { await fn(); await load(); } catch (e) { setError(e.message); } finally { setBusy(null); } };
  const shown = (plans ?? []).filter((p) => !kind || p.kind === kind);
  const sum = (k) => shown.reduce((s, p) => s + (p[k] ?? 0), 0);
  return (
    <div>
      <div className="section-head"><div><h2 className="dash-h2">Monthly plans</h2><p className="muted">Lease, energy as a service and rent: what has been collected, what is overdue, who has no power, and deposits to refund. Switch each plan type on or off under Pricing &amp; rules.</p></div></div>
      {plans && (
        <dl className="stat-grid">
          <div className="stat"><dt>Plans shown</dt><dd>{shown.length}</dd></div>
          <div className="stat"><dt>Collected</dt><dd>{naira(sum('collected'))}</dd></div>
          <div className="stat"><dt>Platform fees</dt><dd>{naira(sum('platformFee'))}</dd></div>
          <div className={sum('overdueAmount') > 0 ? 'stat stat-alert' : 'stat'}><dt>Overdue</dt><dd>{naira(sum('overdueAmount'))}</dd></div>
          <div className="stat"><dt>Deposits held</dt><dd>{naira(shown.filter((p) => ['held', 'refund_due'].includes(p.depositStatus)).reduce((s, p) => s + p.heldDeposit, 0))}</dd></div>
        </dl>
      )}
      <div className="filter-row">
        <select value={kind} onChange={(e) => setKind(e.target.value)} aria-label="Filter by type">
          <option value="">All types</option><option value="lease">Lease</option><option value="eaas">Energy as a service</option><option value="rent">Rent</option>
        </select>
        <select value={status} onChange={(e) => setStatus(e.target.value)} aria-label="Filter by status">
          <option value="">All plans</option>
          {STATUSES.map((k) => <option key={k} value={k}>{STATUS({ status: k })}</option>)}
        </select>
      </div>
      {error && <p className="form-error" role="alert">{error}</p>}
      <ul className="request-list">
        {shown.map((p) => {
          const contract = p.kind !== 'lease';
          return (
            <li key={p.ref} className={`request-card${p.status === 'defaulted' || p.depositStatus === 'refund_due' ? ' is-new' : ''}`}>
              <div className="deal-top"><h3>{p.title} <small className="muted">{p.ref}</small></h3><span className={`badge badge-lease-${p.status}`}>{STATUS(p)}</span></div>
              <p className="muted">{kindOf(p).name} · {p.customerName} · <a href={`mailto:${p.customerEmail}`}>{p.customerEmail}</a>{p.customerPhone && <> · <a href={`tel:${p.customerPhone}`}>{p.customerPhone}</a></>} · supplier {p.vendorName}</p>
              <p>{naira(p.upfront)}{p.heldDeposit > 0 ? ` + ${naira(p.heldDeposit)} held` : ''} + {p.months} × {naira(p.monthly)} = {naira(p.totalContract)} · collected {naira(p.collected)} · platform {naira(p.platformFee)} · vendor {naira(p.vendorNet)}</p>
              {p.overdueCount > 0 && <p className="form-error">{p.overdueCount} overdue: {naira(p.overdueAmount)}</p>}
              {contract && (
                <div className="row-actions">
                  <span className={p.power?.status === 'off' ? 'badge badge-lease-defaulted' : 'badge badge-lease-active'}>Power {p.power?.status}</span>
                  {p.heldDeposit > 0 && <span className="muted">Deposit {naira(p.heldDeposit)}: {DEPOSIT_STATUS[p.depositStatus]}</span>}
                  <label className="muted small">If unpaid: <select value={p.recovery?.action ?? 'collect'} onChange={(e) => act(`r${p.ref}`, () => api.adminLeaseRecoveryAction(p.ref, e.target.value))} disabled={busy === `r${p.ref}`}>
                    <option value="collect">collect equipment (company)</option><option value="disconnect">disconnect supply (plaza)</option></select></label>
                  {p.power?.status === 'off' && <button type="button" className="btn btn-ghost btn-small" disabled={busy === `p${p.ref}`} onClick={() => act(`p${p.ref}`, () => api.adminLeaseRestorePower(p.ref))}>Restore power for 48 hours</button>}
                  {p.depositStatus === 'refund_due' && <button type="button" className="btn btn-primary btn-small" disabled={busy === `d${p.ref}`} onClick={() => act(`d${p.ref}`, () => api.adminLeaseDepositRefunded(p.ref))}>Mark deposit refunded</button>}
                </div>
              )}
              {p.recovery?.at && p.status === 'defaulted' && <p className="form-error">Recovery due: {p.recovery.action === 'disconnect' ? 'disconnect the supply' : 'collect the equipment'}.</p>}
            </li>
          );
        })}
      </ul>
    </div>
  );
}
