import { useState } from 'react';
import { Link } from 'react-router-dom';
import { ThumbsUp, Bookmark, Sparkles, Share2, Check } from 'lucide-react';
import type { ArticlePost } from '../types';

interface PostCardProps {
  post: ArticlePost;
  isLiked: boolean;
  isSaved: boolean;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
}

export function PostCard({
  post,
  isLiked,
  isSaved,
  onToggleLike,
  onToggleSave,
}: PostCardProps) {
  const [copied, setCopied] = useState(false);
  const displayLikes = post.likes + (isLiked ? 1 : 0);

  const handleShare = async () => {
    const shareUrl = `${window.location.origin}/article/${post.slug}`;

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
    <article className="post-card">
      <div className="post-card-body">
        <div className="post-meta-top">
          {post.featured && (
            <span className="category-chip">
              <Sparkles size={11} style={{ display: 'inline', marginRight: 4 }} />
              Featured
            </span>
          )}
          <span className="category-chip">{post.category}</span>
          <span>•</span>
          <span>{post.publishedAt}</span>
        </div>

        <Link to={`/article/${post.slug}`}>
          <h2 className="post-title">{post.title}</h2>
          <p className="post-subtitle">{post.subtitle}</p>
        </Link>

        <div className="post-card-footer">
          <div className="post-stats-left">
            <span>{post.readTime}</span>
            <button
              type="button"
              className={`action-inline-btn ${isLiked ? 'liked' : ''}`}
              onClick={() => onToggleLike(post.id)}
              aria-label="Like article"
            >
              <ThumbsUp size={14} />
              <span>{displayLikes}</span>
            </button>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
            <button
              type="button"
              className={`action-inline-btn ${copied ? 'liked' : ''}`}
              onClick={handleShare}
              aria-label="Share article"
              title={copied ? 'Link copied' : 'Copy or share link'}
            >
              {copied ? <Check size={15} /> : <Share2 size={15} />}
              {copied && <span style={{ fontSize: '0.75rem' }}>Copied</span>}
            </button>

            <button
              type="button"
              className={`action-inline-btn ${isSaved ? 'liked' : ''}`}
              onClick={() => onToggleSave(post.id)}
              aria-label="Save article"
              title={isSaved ? 'Saved' : 'Save for later'}
            >
              <Bookmark size={15} fill={isSaved ? 'currentColor' : 'none'} />
            </button>
          </div>
        </div>
      </div>

      <Link to={`/article/${post.slug}`}>
        <img
          src={post.coverImage}
          alt={post.title}
          className="post-thumb"
          loading="lazy"
        />
      </Link>
    </article>
  );
}
