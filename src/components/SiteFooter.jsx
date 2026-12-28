import { Link } from 'react-router-dom';
import { useAuth } from '../auth/AuthContext.jsx';

export default function SiteFooter() {
  const { user, ready } = useAuth();
  return (
    <footer className="footer">
      <div className="wrap footer-grid">
        <div className="footer-brand">
          <Link to="/" className="brand">
            <img src="/logo-mark.svg" height="30" alt="" className="brand-logo" />
            <span className="brand-word">Terra<b>Voltix</b></span>
          </Link>
          <p>Smarter Energy. Brighter Future.</p>
        </div>
        <div className="footer-links">
          <Link to="/#how">How it works</Link>
          <Link to="/partners">Partners</Link>
          <Link to="/blog">Blog</Link>
          <Link to="/guide">User guide</Link>
          <Link to="/terms">Terms &amp; Conditions</Link>
          <Link to="/#platform">Platform</Link>
          <Link to="/#providers">For providers</Link>
          {ready && !user && <Link to="/login">Log in</Link>}
        </div>
      </div>
    </footer>
  );
}
