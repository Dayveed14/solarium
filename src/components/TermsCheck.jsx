import { Link } from 'react-router-dom';

// "I have read and agree" box shown before every payment. The link opens the Terms in a new tab so the order is not lost.
export default function TermsCheck({ checked, onChange }) {
  return (
    <label className="terms-check">
      <input type="checkbox" checked={checked} onChange={(e) => onChange(e.target.checked)} />
      <span>
        I have read and agree to the{' '}
        <Link to="/terms" target="_blank" rel="noopener">Purchase &amp; Payment Terms</Link>.
      </span>
    </label>
  );
}
