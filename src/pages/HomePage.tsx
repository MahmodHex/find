import { useMemo, useState } from 'react';
import { FeedTabs, type FeedTab } from '../components/FeedTabs';
import { PostCard } from '../components/PostCard';
import { Sidebar } from '../components/Sidebar';
import type { AffiliateTool, ArticlePost } from '../types';

interface HomePageProps {
  posts: ArticlePost[];
  tools: AffiliateTool[];
  searchQuery: string;
  likedIds: string[];
  savedIds: string[];
  showSavedOnly: boolean;
  onClearSavedFilter: () => void;
  onToggleLike: (id: string) => void;
  onToggleSave: (id: string) => void;
}

export function HomePage({
  posts,
  tools,
  searchQuery,
  likedIds,
  savedIds,
  showSavedOnly,
  onClearSavedFilter,
  onToggleLike,
  onToggleSave,
}: HomePageProps) {
  const [activeTab, setActiveTab] = useState<FeedTab>('For You');
  const [selectedTag, setSelectedTag] = useState<string | null>(null);

  const featuredPosts = useMemo(
    () => posts.filter((p) => p.featured),
    [posts]
  );

  const filteredPosts = useMemo(() => {
    const q = searchQuery.trim().toLowerCase();

    return posts.filter((post) => {
      if (showSavedOnly && !savedIds.includes(post.id)) {
        return false;
      }

      if (activeTab === 'Featured' && !post.featured) {
        return false;
      }

      if (
        activeTab === 'Trending Tools' ||
        activeTab === 'Latest Topics' ||
        activeTab === 'Best Software' ||
        activeTab === 'Guides & Reviews'
      ) {
        if (post.category !== activeTab) return false;
      }

      if (selectedTag && !post.tags.includes(selectedTag)) {
        return false;
      }

      if (q) {
        const haystack = `${post.title} ${post.subtitle} ${post.category} ${post.tags.join(' ')}`.toLowerCase();
        if (!haystack.includes(q)) return false;
      }

      return true;
    });
  }, [posts, activeTab, selectedTag, searchQuery, showSavedOnly, savedIds]);

  return (
    <main className="container-main home-grid">
      <div>
        <FeedTabs activeTab={activeTab} onSelectTab={setActiveTab} />

        {showSavedOnly && (
          <div style={{ marginBottom: 14, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Showing: <strong>Saved Reading List</strong>{' '}
            <button
              type="button"
              onClick={onClearSavedFilter}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-primary)',
                textDecoration: 'underline',
                cursor: 'pointer',
                marginLeft: 6,
              }}
            >
              Show All
            </button>
          </div>
        )}

        {selectedTag && (
          <div style={{ marginBottom: 14, fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
            Filtered by topic: <strong>{selectedTag}</strong>{' '}
            <button
              type="button"
              onClick={() => setSelectedTag(null)}
              style={{
                background: 'none',
                border: 'none',
                color: 'var(--accent-primary)',
                textDecoration: 'underline',
                cursor: 'pointer',
                marginLeft: 6,
              }}
            >
              Clear
            </button>
          </div>
        )}

        {filteredPosts.length === 0 ? (
          <div style={{ padding: '40px 0', color: 'var(--text-muted)' }}>
            No matching articles found. Try another tab, clear saved filter, or search keyword.
          </div>
        ) : (
          filteredPosts.map((post) => (
            <PostCard
              key={post.id}
              post={post}
              isLiked={likedIds.includes(post.id)}
              isSaved={savedIds.includes(post.id)}
              onToggleLike={onToggleLike}
              onToggleSave={onToggleSave}
            />
          ))
        )}
      </div>

      <Sidebar
        featuredPosts={featuredPosts}
        tools={tools}
        selectedTag={selectedTag}
        onSelectTag={setSelectedTag}
      />
    </main>
  );
}
