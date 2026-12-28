import { useCallback, useEffect, useState } from 'react';
import { api } from '../../api.js';
import { useLiveRefresh } from '../../auth/NotificationsContext.jsx';
import { naira } from '../../lib/format.js';
import { DEPOSIT_STATUS, STATUS, kindOf } from '../../lib/plans.js';

const apiBase = (import.meta.env.VITE_API_URL ?? '/api').replace(/\/$/, '');

export default function VendorLeases() {
  const [plans, setPlans] = useState(null);
  const [error, setError] = useState(null);
  const [shown, setShown] = useState(null);
  const load = useCallback(() => api.vendorLeases().then((r) => setPlans(r.plans)).catch((e) => setError(e.message)), []);
  useLiveRefresh(load);
  useEffect(() => { load(); }, [load]);
  if (!plans && !error) return <p className="muted" role="status">Loading…</p>;
  return (
    <>
      <div className="section-head"><div><h2 className="dash-h2">Plans</h2>
        <p className="muted">Customers paying you monthly through TerraVoltix: lease, energy as a service and rent. We collect each payment and pass it on, less the platform fee.</p></div></div>
      {error && <p className="form-error" role="alert">{error}</p>}
      {plans?.length === 0 && <div className="empty-card"><h3>No monthly plans yet</h3><p>When you accept a lease, energy-service or rent request and the customer pays the set-up, the plan shows up here.</p></div>}
      <ul className="request-list">
        {(plans ?? []).map((p) => {
          const contract = p.kind !== 'lease';
          return (
            <li key={p.ref} className={`request-card${p.recovery?.at && p.status === 'defaulted' ? ' is-new' : ''}`}>
              <div className="deal-top"><h3>{p.title}</h3><span className={`badge badge-lease-${p.status}`}>{STATUS(p)}</span></div>
              <p className="muted">{kindOf(p).name} · {p.customerName} · {p.customerPhone ?? p.customerEmail} · {p.ref}</p>
              <p>{naira(p.upfront)}{p.heldDeposit > 0 ? ` + ${naira(p.heldDeposit)} refundable deposit` : ' deposit'} + {p.months} × {naira(p.monthly)} = <strong>{naira(p.totalContract)}</strong></p>
              <p className="muted">Collected {naira(p.collected)} · your share so far {naira(p.vendorNet)} · platform fee {naira(p.platformFee)} · {p.paidCount} of {p.months} monthly payments made{p.overdueCount > 0 ? ` · ${p.overdueCount} overdue (${naira(p.overdueAmount)})` : ''}</p>
              {contract && (
                <p className={p.power?.status === 'off' ? 'form-error' : 'muted'}>
                  Supply: <strong>{p.power?.status === 'off' ? 'OFF (payment missed)' : 'on'}</strong>
                  {p.heldDeposit > 0 && ` · deposit: ${DEPOSIT_STATUS[p.depositStatus]}`}
                  {p.status === 'defaulted' && p.recovery?.action && <> · <strong>{p.recovery.action === 'disconnect' ? 'You may now disconnect the supply' : 'You may now collect the equipment'}</strong></>}
                </p>
              )}
              {contract && (
                <>
                  <button type="button" className="btn btn-quiet btn-small" onClick={() => setShown(shown === p.ref ? null : p.ref)}>{shown === p.ref ? 'Hide' : 'Show'} meter / switch settings</button>
                  {shown === p.ref && (
                    <div className="lease-box">
                      <p className="small">Your meter or switch should ask this address about once a minute and switch the supply on or off to match. It answers <code>{`{"power":"on"}`}</code> or <code>{`{"power":"off"}`}</code>.</p>
                      <p className="small"><strong>Address:</strong> <code>{`${apiBase.startsWith('http') ? apiBase : window.location.origin + apiBase}/device/power/${p.ref}`}</code></p>
                      <p className="small"><strong>Header:</strong> <code>X-Device-Key: {p.deviceKey}</code></p>
                      <p className="muted small">Keep the key private. Anyone with it can read this customer&apos;s supply state (not change it).</p>
                    </div>
                  )}
                </>
              )}
            </li>
          );
        })}
      </ul>
    </>
  );
}
