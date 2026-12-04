import { Link } from 'react-router-dom';

export function Footer() {
  return (
    <footer className="site-footer">
      <div className="footer-inner">
        <div>
          <strong style={{ color: 'var(--text-primary)' }}>Find</strong> — Discover Tech
          Insights, Best Software &amp; Tools.
        </div>
        <div style={{ display: 'flex', gap: 18, alignItems: 'center', flexWrap: 'wrap' }}>
          <span>
            Disclosure: Some links may earn us a commission at no extra cost to you.
          </span>
          <Link to="/disclosure" style={{ textDecoration: 'underline' }}>
            Full Disclosure
          </Link>
        </div>
      </div>
    </footer>
  );
}
