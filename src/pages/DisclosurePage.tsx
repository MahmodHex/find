import { Link } from 'react-router-dom';
import { ArrowLeft } from 'lucide-react';

export function DisclosurePage() {
  return (
    <main className="article-reader">
      <Link
        to="/"
        style={{
          display: 'inline-flex',
          alignItems: 'center',
          gap: 6,
          fontSize: '0.86rem',
          color: 'var(--text-muted)',
          marginBottom: 20,
        }}
      >
        <ArrowLeft size={15} />
        <span>Back to Feed</span>
      </Link>

      <h1 className="article-h1">Affiliate Disclosure</h1>
      <p className="article-subtitle">
        Transparency around software recommendations, links, and partnerships on Find.
      </p>

      <div className="article-body">
        <p>
          <strong>Find</strong> (Discover Tech Insights, Best Software &amp; Tools) publishes
          curated tech articles, workflow guides, and software overviews. Some links to third-party
          software and services on this site are affiliate links.
        </p>
        <p>
          If you click an affiliate link and sign up or make a purchase, Find may earn a
          commission at no additional cost to you. We aim to highlight tools based on practical
          utility and clarity.
        </p>
      </div>
    </main>
  );
}
