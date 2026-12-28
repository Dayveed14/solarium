import { useState } from 'react';
import { NavLink, Outlet, useNavigate } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

const NAV = {
  individual: [['/app', 'Overview', true], ['/app/orders', 'My orders'], ['/app/installations', 'Installation'], ['/app/repairs', 'Repairs'], ['/app/shop', 'Shop'], ['/app/cart', 'Cart'], ['/app/profile', 'Profile & address'], ['/app/password', 'Password']],
  business: [['/app', 'Overview', true], ['/app/site-assessment', 'Site assessment'], ['/app/orders', 'My orders'], ['/app/installations', 'Installation'], ['/app/repairs', 'Repairs'], ['/app/shop', 'Shop'], ['/app/cart', 'Cart'], ['/app/profile', 'Profile & address'], ['/app/password', 'Password']],
  vendor: [['/app', 'Overview', true], ['/app/verification', 'Verification'], ['/app/subscription', 'Subscription'], ['/app/products', 'Products'], ['/app/deals', 'Combos & deals'], ['/app/orders', 'Orders'], ['/app/requests', 'Requests'], ['/app/lease-plans', 'Lease plans'], ['/app/profile', 'Profile & location'], ['/app/password', 'Password']],
  solar_company: [['/app', 'Overview', true], ['/app/verification', 'Verification'], ['/app/subscription', 'Subscription'], ['/app/products', 'Products'], ['/app/deals', 'Combos & deals'], ['/app/orders', 'Orders'], ['/app/requests', 'Requests'], ['/app/lease-plans', 'Monthly plans'], ['/app/installer-jobs', 'Installation jobs'], ['/app/repair-jobs', 'Repair jobs'], ['/app/installer-profile', 'Install work profile'], ['/app/profile', 'Profile & location'], ['/app/password', 'Password']],
  installer: [['/app', 'Overview', true], ['/app/installer-jobs', 'Installation jobs'], ['/app/repair-jobs', 'Repair jobs'], ['/app/installer-profile', 'Work profile'], ['/app/profile', 'Profile & location'], ['/app/password', 'Password']],
  field_agent: [['/app', 'My jobs', true], ['/app/password', 'Password']],
  admin: [['/app', 'Vendors', true], ['/app/installers', 'Installers'], ['/app/audits', 'Site audits'], ['/app/field-agents', 'Field agents'], ['/app/admin-installations', 'Installations'], ['/app/admin-repairs', 'Repairs'], ['/app/admin-subscriptions', 'Subscriptions'], ['/app/blog', 'Blog'], ['/app/orders', 'Orders'], ['/app/admin-leases', 'Lease plans'], ['/app/admin-products', 'Products'], ['/app/pricing', 'Pricing & rules'], ['/app/users', 'Users'], ['/app/activity', 'Activity'], ['/app/password', 'Password']],
};
const ROLE_LABEL = { individual: 'Individual', business: 'Business', vendor: 'Vendor', installer: 'Installer', solar_company: 'Solar company', field_agent: 'Field agent', admin: 'Admin' };
const OPEN_LABEL = { individual: 'Open an individual account', business: 'Open a business account', vendor: 'Sell on TerraVoltix (vendor)', installer: 'Work as an installer', solar_company: 'Open a solar company account' };

// The frame around every signed-in page: a sidebar with the pages for this type of account, a switcher between
// the accounts that share the person's email, and a way to open another type.
export default function AppLayout() {
  const { user, accounts, switchTo, logout } = useAuth();
  const navigate = useNavigate();
  const [open, setOpen] = useState(false);
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState(null);

  const others = accounts.filter((a) => !a.current);
  const owned = new Set(accounts.map((a) => a.role));
  const canOpen = user.role === 'admin' || user.role === 'field_agent' ? [] : ['individual', 'business', 'vendor', 'installer', 'solar_company'].filter((r) => !owned.has(r) && !(owned.has('solar_company') && (r === 'vendor' || r === 'installer')));

  const switchRole = async (role) => {
    setBusy(true);
    setError(null);
    try {
      await switchTo(role);
      setOpen(false);
      navigate('/app');
    } catch (e) {
      setError(e.message);
    }
    setBusy(false);
  };

  return (
    <div className="app-layout">
      <aside className={`sidebar${open ? ' is-open' : ''}`} aria-label="Account menu">
        <button type="button" className="sidebar-toggle" onClick={() => setOpen((o) => !o)} aria-expanded={open}>
          <span>{user.companyName || user.fullName}</span>
          <small>{ROLE_LABEL[user.role]} account · Menu</small>
        </button>

        <div className="sidebar-body">
          <div className="sidebar-who">
            <strong>{user.companyName || user.fullName}</strong>
            <span className="badge badge-active">{ROLE_LABEL[user.role]}</span>
            {user.address && <small>{user.address.areaName}, {user.address.stateName}</small>}
          </div>

          <nav className="sidebar-nav" onClick={() => setOpen(false)}>
            {NAV[user.role].map(([to, label, end]) => (
              <NavLink key={to} to={to} end={end}>{label}</NavLink>
            ))}
          </nav>

          {(others.length > 0 || canOpen.length > 0) && (
            <div className="sidebar-accounts">
              <p className="sidebar-label">Your accounts</p>
              {others.map((a) => (
                <button key={a.role} type="button" className="side-btn" disabled={busy} onClick={() => switchRole(a.role)}>
                  Switch to {ROLE_LABEL[a.role].toLowerCase()}{a.companyName ? ` · ${a.companyName}` : ''}
                </button>
              ))}
              {canOpen.map((r) => (
                <NavLink key={r} to={`/app/add-account?role=${r}`} className="side-btn side-btn-add" onClick={() => setOpen(false)}>
                  + {OPEN_LABEL[r]}
                </NavLink>
              ))}
              {error && <small className="err">{error}</small>}
            </div>
          )}

          <button type="button" className="side-btn side-logout" onClick={async () => { await logout(); navigate('/', { replace: true }); }}>
            Log out
          </button>
        </div>
      </aside>

      <div className="app-main"><Outlet /></div>
    </div>
  );
}
