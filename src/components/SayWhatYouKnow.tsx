import { useState, useEffect, type FormEvent } from 'react';
import { ThumbsUp } from 'lucide-react';
import type { ReaderComment } from '../types';

interface SayWhatYouKnowProps {
  postId: string;
}

const STORAGE_KEY = 'find_reader_comments_v1';

export function SayWhatYouKnow({ postId }: SayWhatYouKnowProps) {
  const [comments, setComments] = useState<ReaderComment[]>([]);
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [author, setAuthor] = useState('');
  const [text, setText] = useState('');

  useEffect(() => {
    try {
      const saved = localStorage.getItem(STORAGE_KEY);
      if (saved) {
        setComments(JSON.parse(saved));
      }
    } catch {
      // ignore storage errors
    }
  }, []);

  const postComments = comments.filter((c) => c.postId === postId);

  const handleSubmit = (e: FormEvent) => {
    e.preventDefault();
    if (!text.trim()) return;

    const newItem: ReaderComment = {
      id: `cmt-${Date.now()}`,
      postId,
      author: author.trim() || 'Reader',
      text: text.trim(),
      createdAt: 'Just now',
      likes: 0,
    };

    const updated = [newItem, ...comments];
    setComments(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
    setText('');
  };

  const handleLikeComment = (id: string) => {
    const alreadyLiked = likedIds.includes(id);
    setLikedIds((prev) =>
      alreadyLiked ? prev.filter((item) => item !== id) : [...prev, id]
    );

    const updated = comments.map((c) =>
      c.id === id ? { ...c, likes: Math.max(0, c.likes + (alreadyLiked ? -1 : 1)) } : c
    );
    setComments(updated);
    localStorage.setItem(STORAGE_KEY, JSON.stringify(updated));
  };

  return (
    <section className="feedback-section" aria-label="Say What You Know">
      <h2 style={{ fontFamily: 'var(--font-display)', fontSize: '1.35rem', fontWeight: 700 }}>
        Say What You Know ({postComments.length})
      </h2>
      <p style={{ fontSize: '0.88rem', color: 'var(--text-muted)', marginTop: 4 }}>
        Share your experience with these tools or add a tip for fellow readers.
      </p>

      <form className="feedback-form" onSubmit={handleSubmit}>
        <input
          type="text"
          className="feedback-input"
          placeholder="Your name (optional)"
          value={author}
          onChange={(e) => setAuthor(e.target.value)}
        />
        <textarea
          className="feedback-textarea"
          rows={3}
          placeholder="What are your thoughts or favorite alternative?"
          value={text}
          onChange={(e) => setText(e.target.value)}
          required
        />
        <button type="submit" className="tool-cta-btn" style={{ padding: '8px 18px' }}>
          Post Note
        </button>
      </form>

      {postComments.length === 0 ? (
        <p style={{ fontSize: '0.9rem', color: 'var(--text-muted)' }}>
          No notes yet. Be the first to share what you know!
        </p>
      ) : (
        <div>
          {postComments.map((item) => {
            const isLiked = likedIds.includes(item.id);
            return (
              <div key={item.id} className="comment-card">
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 6,
                  }}
                >
                  <strong style={{ fontSize: '0.9rem' }}>{item.author}</strong>
                  <span style={{ fontSize: '0.78rem', color: 'var(--text-muted)' }}>
                    {item.createdAt}
                  </span>
                </div>
                <p
                  style={{
                    fontSize: '0.93rem',
                    color: 'var(--text-secondary)',
                    marginBottom: 8,
                  }}
                >
                  {item.text}
                </p>
                <button
                  type="button"
                  className={`action-inline-btn ${isLiked ? 'liked' : ''}`}
                  onClick={() => handleLikeComment(item.id)}
                >
                  <ThumbsUp size={13} />
                  <span>{item.likes}</span>
                </button>
              </div>
            );
          })}
        </div>
      )}
    </section>
  );
}
