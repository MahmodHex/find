import { Link } from 'react-router-dom';
import { ArrowUpRight } from 'lucide-react';
import type { AffiliateTool, ArticlePost } from '../types';

interface SidebarProps {
  featuredPosts: ArticlePost[];
  tools: AffiliateTool[];
  selectedTag: string | null;
  onSelectTag: (tag: string | null) => void;
}

const POPULAR_TOPICS = [
  'Productivity',
  'Automation',
  'Software',
  'Guides',
  'SaaS',
  'Reviews',
];

export function Sidebar({
  featuredPosts,
  tools,
  selectedTag,
  onSelectTag,
}: SidebarProps) {
  return (
    <aside className="sidebar-sticky">
      <div>
        <h3 className="sidebar-section-title">Editor&apos;s Picks</h3>
        {featuredPosts.slice(0, 3).map((post) => (
          <div key={post.id} className="pick-item">
            <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
              {post.category} • {post.publishedAt}
            </div>
            <Link to={`/article/${post.slug}`}>
              <h4 className="pick-item-title">{post.title}</h4>
            </Link>
          </div>
        ))}
      </div>

      <div>
        <h3 className="sidebar-section-title">Trending Tools</h3>
        {tools.slice(0, 3).map((tool) => (
          <div key={tool.id} className="tool-mini-card">
            <div className="tool-mini-top">
              <div style={{ display: 'flex', alignItems: 'center', gap: 10 }}>
                <span
                  className="tool-logo-badge"
                  style={{ backgroundColor: tool.accentColor }}
                >
                  {tool.logoText}
                </span>
                <div>
                  <div style={{ fontWeight: 700, fontSize: '0.9rem' }}>
                    {tool.name}
                  </div>
                  <div style={{ fontSize: '0.73rem', color: 'var(--text-muted)' }}>
                    {tool.pricing}
                  </div>
                </div>
              </div>

              <a
                href={tool.affiliateUrl}
                target="_blank"
                rel="noopener noreferrer nofollow sponsored"
                className="tool-cta-btn"
              >
                <span>Try</span>
                <ArrowUpRight size={13} />
              </a>
            </div>
            <p style={{ fontSize: '0.8rem', color: 'var(--text-secondary)', lineHeight: 1.45 }}>
              {tool.tagline}
            </p>
          </div>
        ))}
      </div>

      <div>
        <h3 className="sidebar-section-title">Recommended Topics</h3>
        <div className="tag-cloud">
          {POPULAR_TOPICS.map((tag) => {
            const active = selectedTag === tag;
            return (
              <button
                key={tag}
                type="button"
                className={`tag-pill ${active ? 'active' : ''}`}
                onClick={() => onSelectTag(active ? null : tag)}
              >
                {tag}
              </button>
            );
          })}
        </div>
      </div>
    </aside>
  );
}
