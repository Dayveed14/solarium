import { useEffect, useState } from 'react';
import { Link, useNavigate } from 'react-router-dom';
import { useLiveRefresh } from '../auth/NotificationsContext.jsx';
import { STATUS, kindOf } from '../lib/plans.js';
import { api } from '../api.js';
import { useAuth } from '../auth/AuthContext.jsx';
import { useAssessment } from '../components/AssessmentContext.jsx';
import { PLAN_LABEL, formatDate, kwh, naira, nairaCompact } from '../lib/format.js';
import { clearPending, loadPending } from '../lib/pending.js';

const ROLE_LABEL = { individual: 'Individual', business: 'Business', vendor: 'Vendor', admin: 'Admin' };

export default function Dashboard() {
  const { user } = useAuth();
  const { open } = useAssessment();
  const navigate = useNavigate();
  const isCustomer = user.role === 'individual' || user.role === 'business';

  const [items, setItems] = useState(null);
  const [error, setError] = useState(null);
  const [pending, setPending] = useState(() => loadPending());
  const [saving, setSaving] = useState(false);
  const [requests, setRequests] = useState(null);
  const [leases, setLeases] = useState([]);

  useEffect(() => {
    if (!isCustomer) return undefined;
    let cancelled = false;
    api
      .listAssessments()
      .then((r) => !cancelled && setItems(r.assessments))
      .catch((err) => !cancelled && setError(err.message));
    return () => {
      cancelled = true;
    };
  }, [isCustomer]);

  const loadRequests = () => api.myRequests().then((r) => setRequests(r.requests)).catch(() => setRequests([]));
  useLiveRefresh(loadRequests);
  const loadLeases = () => api.myLeases().then((r) => setLeases(r.plans)).catch(() => setLeases([]));
  useEffect(() => { if (isCustomer) loadLeases(); }, [isCustomer]);
  useLiveRefresh(() => { if (isCustomer) loadLeases(); });
  useEffect(() => {
    if (isCustomer) loadRequests();
  }, [isCustomer]);

  const cancelRequest = async (id) => {
    try {
      await api.cancelRequest(id);
      loadRequests();
    } catch (err) {
      setError(err.message);
    }
  };

  const savePending = async () => {
    setSaving(true);
    setError(null);
    try {
      const saved = await api.saveAssessment(pending.input);
      clearPending();
      setPending(null);
      navigate(`/app/assessments/${saved.id}`);
    } catch (err) {
      setError(err.message);
      setSaving(false);
    }
  };

  const firstName = user.fullName.split(' ')[0];
  const newAssessment = () => open({ segment: user.role === 'business' ? 'business' : 'home' });

  return (
    <div className="wrap dash">
      <header className="dash-head">
        <div>
          <p className="eyebrow">{ROLE_LABEL[user.role]} account{user.companyName ? ` · ${user.companyName}` : ''}</p>
          <h1>Welcome, {firstName}</h1>
        </div>
        {isCustomer && (
          <button type="button" className="btn btn-primary" onClick={newAssessment}>New assessment</button>
        )}
      </header>

      {error && <p className="form-error" role="alert">{error}</p>}

      {isCustomer && pending?.result && (
        <aside className="r-banner">
          <div>
            <strong>You have an assessment that isn&apos;t saved yet.</strong>
            <span>It&apos;s from this browser session. Save it to keep it.</span>
          </div>
          <div className="r-banner-actions">
            <button type="button" className="btn btn-primary btn-small" onClick={savePending} disabled={saving}>
              {saving ? 'Saving…' : 'Save it'}
            </button>
          </div>
        </aside>
      )}

      {user.role === 'business' && (
        <aside className="r-banner">
          <div>
            <strong>Plaza, estate, factory or large site?</strong>
            <span>Request a free site assessment. A TerraVoltix field agent visits, measures what you really use and sends your energy requirement.</span>
          </div>
          <div className="r-banner-actions"><Link to="/app/site-assessment" className="btn btn-primary btn-small">Request site assessment</Link></div>
        </aside>
      )}

      {isCustomer && (
        <section aria-labelledby="dash-list">
          <h2 id="dash-list" className="dash-h2">Your assessments</h2>
          {items === null && !error && <p className="muted" role="status">Loading…</p>}
          {items?.length === 0 && (
            <div className="empty-card">
              <h3>No assessments yet</h3>
              <p>Tick what you use and we&apos;ll work out what your power costs and what solar could save you.</p>
              <button type="button" className="btn btn-primary" onClick={newAssessment}>Start your first assessment</button>
            </div>
          )}
          {items?.length > 0 && (
            <ul className="a-list">
              {items.map((a) => (
                <li key={a.id}>
                  <Link to={`/app/assessments/${a.id}`} className="a-row">
                    <div className="a-main">
                      <strong>{a.segment === 'business' ? 'Business' : 'Home'} assessment</strong>
                      <small>{formatDate(a.createdAt)}{a.supplyBand ? ` · Band ${a.supplyBand}` : ''}</small>
                    </div>
                    <div className="a-stat"><span>Uses</span><strong>{kwh(a.kwhPerDay)} kWh/day</strong></div>
                    <div className="a-stat"><span>Generator cost</span><strong>{nairaCompact(a.generatorMonthlyCost)}/mo</strong></div>
                    <div className="a-stat"><span>Solar system</span><strong>{nairaCompact(a.solarSystemCost)}</strong></div>
                  </Link>
                </li>
              ))}
            </ul>
          )}
        </section>
      )}


      {isCustomer && leases.length > 0 && (
        <section aria-labelledby="dash-leases" className="dash-section">
          <h2 id="dash-leases" className="dash-h2">Your monthly plans</h2>
          <ul className="a-list">
            {leases.map((p) => (
              <li key={p.ref} className="request-row">
                <div className="a-main">
                  <strong>{p.title}</strong>
                  <small>{kindOf(p).name}{p.power?.status === 'off' ? ' · POWER OFF' : ''} · {p.paidCount} of {p.months} monthly payments made{p.next ? ` · next ${naira(p.next.amount)} on ${p.next.dueDate}` : ''}</small>
                </div>
                <span className={`badge badge-lease-${p.status}`}>{STATUS(p)}</span>
                <Link to={`/app/leases/${p.ref}`} className="btn btn-ghost btn-small">View plan</Link>
              </li>
            ))}
          </ul>
        </section>
      )}

      {isCustomer && requests?.length > 0 && (
        <section aria-labelledby="dash-requests" className="dash-section">
          <h2 id="dash-requests" className="dash-h2">Your requests to vendors</h2>
          <ul className="a-list">
            {requests.map((r) => (
              <li key={r.id} className="request-row">
                <div className="a-main">
                  <strong>{r.vendorName}</strong>
                  <small>{r.kind === 'deal' ? r.summary.deal.title : 'Parts you picked'} · {PLAN_LABEL[r.plan]} · {formatDate(r.createdAt)}</small>
                </div>
                <div className="a-stat">
                  <span>{r.monthlyPrice ? 'Monthly' : 'Price'}</span>
                  <strong>{naira(r.monthlyPrice ?? r.upfrontPrice ?? 0)}</strong>
                </div>
                <span className={`badge badge-${r.status}`}>{{ new: 'Sent', cancelled: 'Cancelled', accepted: 'Accepted: pay now', paid: 'Paid', declined: 'Declined', expired: 'Link expired' }[r.status] ?? r.status[0].toUpperCase() + r.status.slice(1)}</span>
                {r.status === 'accepted' && <Link to={`/app/requests/${r.id}/pay`} className="btn btn-primary btn-small">Review and pay</Link>}
                {r.status === 'paid' && r.orderRef && <Link to={`/app/orders/${r.orderRef}`} className="btn btn-ghost btn-small">View order</Link>}
                {(r.status === 'new' || r.status === 'contacted' || r.status === 'accepted') && (
                  <button type="button" className="btn btn-quiet btn-small" onClick={() => cancelRequest(r.id)}>Cancel</button>
                )}
              </li>
            ))}
          </ul>
        </section>
      )}

      {user.role === 'admin' && (
        <section className="empty-card">
          <h3>Admin console</h3>
          <p>Vendor verification and user management arrive in a later phase.</p>
        </section>
      )}
    </div>
  );
}
