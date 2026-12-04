import { ArrowUpRight } from 'lucide-react';
import type { AffiliateTool } from '../types';

interface ToolBoxProps {
  tool: AffiliateTool;
}

export function ToolBox({ tool }: ToolBoxProps) {
  return (
    <div className="embedded-tool-box">
      <div style={{ display: 'flex', alignItems: 'flex-start', gap: 14 }}>
        <span
          className="tool-logo-badge"
          style={{
            backgroundColor: tool.accentColor,
            width: 42,
            height: 42,
            fontSize: '1rem',
            marginTop: 2,
          }}
        >
          {tool.logoText}
        </span>
        <div>
          <div style={{ display: 'flex', alignItems: 'center', gap: 8, flexWrap: 'wrap' }}>
            <strong style={{ fontSize: '1.05rem', color: 'var(--text-primary)' }}>
              {tool.name}
            </strong>
            <span className="category-chip">{tool.pricing}</span>
            {tool.badge && <span className="category-chip">{tool.badge}</span>}
          </div>
          <p
            style={{
              fontSize: '0.9rem',
              color: 'var(--text-secondary)',
              marginTop: 4,
              marginBottom: 0,
              lineHeight: 1.5,
            }}
          >
            {tool.tagline}
          </p>
        </div>
      </div>

      <a
        href={tool.affiliateUrl}
        target="_blank"
        rel="noopener noreferrer nofollow sponsored"
        className="tool-cta-btn"
        style={{ padding: '9px 16px', fontSize: '0.85rem', whiteSpace: 'nowrap' }}
      >
        <span>Visit {tool.name}</span>
        <ArrowUpRight size={15} />
      </a>
    </div>
  );
}
