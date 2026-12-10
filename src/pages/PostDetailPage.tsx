import { useEffect, useMemo, useState } from 'react';
import { Link, useParams } from 'react-router-dom';
import { ArrowLeft, Bookmark, ThumbsUp, Share2, Check } from 'lucide-react';
import { ToolBox } from '../components/ToolBox';
import { SayWhatYouKnow } from '../components/SayWhatYouKnow';
import type { AffiliateTool, ArticlePost } from '../types';

interface PostDetailPageProps {
  posts: ArticlePost[];
  tools: AffiliateTool[];
  likedIds: string[];
  savedIds: string[];
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
}

function renderFormattedHtml(raw: string): string {
  if (typeof document === 'undefined') return raw;

  let prepared = raw
    .replace(
      /\{color:([^}]+)\}([\s\S]*?)\{\/color\}/g,
      (_, color, inner) => `<span style="color: ${color};">${inner}</span>`
    )
    .replace(
      /\{size:(sm|md|lg)\}([\s\S]*?)\{\/size\}/g,
      (_, size, inner) => {
        const fontSize = size === 'lg' ? '1.35em' : size === 'sm' ? '0.88em' : '1em';
        return `<span style="font-size: ${fontSize};">${inner}</span>`;
      }
    )
    .replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>');

  const temp = document.createElement('div');
  temp.innerHTML = prepared;

  const allowedTags = new Set(['STRONG', 'B', 'EM', 'I', 'U', 'SPAN', 'FONT', 'BR']);

  const sanitize = (node: Node) => {
    Array.from(node.childNodes).forEach((child) => {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tag = el.tagName.toUpperCase();

        if (!allowedTags.has(tag)) {
          sanitize(el);
          const parent = el.parentNode;
          if (parent) {
            while (el.firstChild) parent.insertBefore(el.firstChild, el);
            parent.removeChild(el);
          }
          return;
        }

        const color = el.style.color || el.getAttribute('color') || '';
        const fontSize = el.style.fontSize || '';

        Array.from(el.attributes).forEach((attr) => el.removeAttribute(attr.name));

        if (color) {
          el.style.color = color;
        }
        if (fontSize) {
          el.style.fontSize = fontSize;
        }

        sanitize(el);
      }
    });
  };

  sanitize(temp);
  return temp.innerHTML;
}

export function PostDetailPage({
  posts,
  tools,
  likedIds,
  savedIds,
  onToggleLike,
  onToggleSave,
}: PostDetailPageProps) {
  const { slug } = useParams<{ slug: string }>();
  const [copied, setCopied] = useState(false);

  useEffect(() => {
    window.scrollTo({ top: 0, left: 0, behavior: 'instant' });
  }, [slug]);

  const post = useMemo(
    () => posts.find((item) => item.slug === slug) ?? posts[0],
    [posts, slug]
  );

  const recommended = useMemo(
    () => posts.filter((item) => item.id !== post?.id).slice(0, 2),
    [posts, post]
  );

  if (!post) {
    return (
      <div className="article-reader">
        <p>Article not found.</p>
        <Link to="/" style={{ textDecoration: 'underline' }}>
          Back to Home
        </Link>
      </div>
    );
  }

  const isLiked = likedIds.includes(post.id);
  const isSaved = savedIds.includes(post.id);
  const totalLikes = post.likes + (isLiked ? 1 : 0);

  const handleShare = async () => {
    const shareUrl = window.location.href;

    try {
      if (navigator.share) {
        await navigator.share({
          title: post.title,
          text: post.subtitle,
          url: shareUrl,
        });
        return;
      }
    } catch {
      // Fallback to clipboard if native share is cancelled or unsupported
    }

    try {
      await navigator.clipboard.writeText(shareUrl);
      setCopied(true);
      window.setTimeout(() => setCopied(false), 1800);
    } catch {
      // Ignore clipboard permission failure
    }
  };

  return (
    <>
      <article className="article-reader">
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

        <div className="post-meta-top">
          <span className="category-chip">{post.category}</span>
          <span>•</span>
          <span>{post.publishedAt}</span>
          <span>•</span>
          <span>{post.readTime}</span>
        </div>

        <h1 className="article-h1">{post.title}</h1>
        <p className="article-subtitle">{post.subtitle}</p>

        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            justifyContent: 'space-between',
            padding: '12px 0',
            borderTop: '1px solid var(--border-color)',
            borderBottom: '1px solid var(--border-color)',
          }}
        >
          <button
            type="button"
            className={`action-inline-btn ${isLiked ? 'liked' : ''}`}
            onClick={() => onToggleLike(post.id)}
          >
            <ThumbsUp size={16} />
            <span>{totalLikes} Likes</span>
          </button>

          <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
            <button
              type="button"
              className={`action-inline-btn ${copied ? 'liked' : ''}`}
              onClick={handleShare}
            >
              {copied ? <Check size={16} /> : <Share2 size={16} />}
              <span>{copied ? 'Copied' : 'Share'}</span>
            </button>

            <button
              type="button"
              className={`action-inline-btn ${isSaved ? 'liked' : ''}`}
              onClick={() => onToggleSave(post.id)}
            >
              <Bookmark size={16} fill={isSaved ? 'currentColor' : 'none'} />
              <span>{isSaved ? 'Saved' : 'Save'}</span>
            </button>
          </div>
        </div>

        <img src={post.coverImage} alt={post.title} className="article-cover" />

        <div className="article-body">
          {post.blocks.map((block, idx) => {
            if (block.type === 'heading' && block.text) {
              return (
                <h2
                  key={idx}
                  dangerouslySetInnerHTML={{ __html: renderFormattedHtml(block.text) }}
                />
              );
            }
            if (block.type === 'quote' && block.text) {
              return (
                <blockquote
                  key={idx}
                  dangerouslySetInnerHTML={{ __html: renderFormattedHtml(block.text) }}
                />
              );
            }
            if (block.type === 'list' && block.items) {
              return (
                <ul key={idx}>
                  {block.items.map((item, i) => (
                    <li
                      key={i}
                      dangerouslySetInnerHTML={{ __html: renderFormattedHtml(item) }}
                    />
                  ))}
                </ul>
              );
            }
            if (block.type === 'image' && block.imageUrl) {
              return (
                <figure key={idx} style={{ margin: '28px 0' }}>
                  <img
                    src={block.imageUrl}
                    alt={block.caption || post.title}
                    style={{
                      width: '100%',
                      borderRadius: 8,
                      border: '1px solid var(--border-color)',
                    }}
                  />
                  {block.caption && (
                    <figcaption
                      style={{
                        fontFamily: 'var(--font-ui)',
                        fontSize: '0.82rem',
                        color: 'var(--text-muted)',
                        marginTop: 8,
                        textAlign: 'center',
                      }}
                    >
                      {block.caption}
                    </figcaption>
                  )}
                </figure>
              );
            }
            if (block.type === 'tool' && block.toolId) {
              const matchedTool = tools.find((t) => t.id === block.toolId);
              if (!matchedTool) return null;
              return <ToolBox key={idx} tool={matchedTool} />;
            }
            return (
              <p
                key={idx}
                dangerouslySetInnerHTML={{ __html: renderFormattedHtml(block.text || '') }}
              />
            );
          })}
        </div>

        <SayWhatYouKnow postId={post.id} />
      </article>

      {recommended.length > 0 && (
        <section className="recommended-section">
          <h3 style={{ fontFamily: 'var(--font-display)', fontSize: '1.25rem', fontWeight: 700 }}>
            Recommended from Find
          </h3>
          <div className="recommended-grid">
            {recommended.map((item) => (
              <Link key={item.id} to={`/article/${item.slug}`} className="rec-card">
                <img src={item.coverImage} alt={item.title} />
                <div style={{ padding: 16 }}>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginBottom: 6 }}>
                    {item.category} • {item.readTime}
                  </div>
                  <div style={{ fontWeight: 700, fontSize: '1rem', lineHeight: 1.35 }}>
                    {item.title}
                  </div>
                </div>
              </Link>
            ))}
          </div>
        </section>
      )}
    </>
  );
}