import { useEffect, useState } from 'react';
import { Link } from 'react-router-dom';
import { api } from '../../api.js';
import VerifyGate from './VerifyGate.jsx';

export default function VendorOverview() {
  const [s, setS] = useState(null);
  const [error, setError] = useState(null);

  useEffect(() => {
    let cancelled = false;
    api.vendorSummary().then((r) => !cancelled && setS(r)).catch((e) => !cancelled && setError(e.message));
    return () => {
      cancelled = true;
    };
  }, []);

  if (error) return <p className="form-error" role="alert">{error}</p>;
  if (!s) return <p className="muted" role="status">Loading…</p>;

  const solar = Boolean(s.solarCompany);
  const steps = [
    { done: s.products > 0, title: 'Add your products', text: 'List the solar panels, inverters and batteries you sell, with your prices.', to: '/app/products', cta: 'Add products' },
    { done: s.activeDeals > 0, title: 'Build a combo or deal', text: 'Bundle a panel, inverter and battery into a package and set a price for buying or leasing' + (solar ? ', renting or energy as a service.' : '.'), to: '/app/deals', cta: 'Build a deal' },
    { done: s.newRequests > 0, title: 'Receive customer requests', text: 'Customers whose assessment fits your deal or parts can ask you for a quote. You will see them here.', to: '/app/requests', cta: 'View requests' },
  ];

  return (
    <>
      {s.verification !== 'verified' && <VerifyGate status={s.verification} note={s.note} />}

      <div className="stat-row">
        <div className="stat-card"><span>Products listed</span><strong>{s.products}</strong></div>
        <div className="stat-card"><span>Live deals</span><strong>{s.activeDeals}</strong></div>
        <div className="stat-card"><span>New requests</span><strong>{s.newRequests}</strong></div>
      </div>

      {solar && (
        <>
          <h2 className="dash-h2">Your installs and monthly plans</h2>
          <div className="stat-row">
            <div className="stat-card"><span>Installs in progress</span><strong>{s.installs.active}</strong></div>
            <div className="stat-card"><span>Installs done</span><strong>{s.installs.completed}</strong></div>
            <div className="stat-card"><span>Monthly plans running</span><strong>{s.plans.live}</strong></div>
            <div className={`stat-card${s.plans.overdue > 0 ? ' stat-alert' : ''}`}><span>Plans with a payment overdue</span><strong>{s.plans.overdue}</strong></div>
            <div className={`stat-card${s.plans.powerOff > 0 ? ' stat-alert' : ''}`}><span>Supply switched off</span><strong>{s.plans.powerOff}</strong></div>
            <div className={`stat-card${s.plans.recoveryDue > 0 ? ' stat-alert' : ''}`}><span>Recovery due</span><strong>{s.plans.recoveryDue}</strong></div>
          </div>
          <p className="muted how-note">
            You own and service the equipment you supply on rent or energy as a service. <Link to="/app/lease-plans">Monthly plans</Link> shows each customer&apos;s payments,
            whether their supply is on, and the address your meter or switch should check. <Link to="/app/installer-jobs">Installation jobs</Link> are installs near you that you can take.
          </p>
        </>
      )}

      <h2 className="dash-h2">How customers find you</h2>
      <ol className="steps-list">
        {steps.map((st, i) => (
          <li key={st.title} className={st.done ? 'done' : ''}>
            <span className="step-badge" aria-hidden="true">{st.done ? '✓' : i + 1}</span>
            <div>
              <strong>{st.title}</strong>
              <p>{st.text}</p>
            </div>
            <Link to={st.to} className="btn btn-ghost btn-small">{st.cta}</Link>
          </li>
        ))}
      </ol>
      <p className="muted how-note">
        When a customer finishes an energy assessment, we work out the smallest system that covers them. Your <strong>deals</strong> are
        recommended to customers whose needs they cover. Your <strong>products</strong> appear in the build-your-own option, but only when
        their size falls in that customer&apos;s range.
      </p>
    </>
  );
}
