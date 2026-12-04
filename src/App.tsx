import { useEffect, useState } from 'react';
import { BrowserRouter, Route, Routes } from 'react-router-dom';
import articlesData from './data/articles.json';
import toolsData from './data/tools.json';
import notificationsData from './data/notifications.json';
import type { AffiliateTool, ArticlePost, SiteNotification } from './types';
import { Navbar } from './components/Navbar';
import { Footer } from './components/Footer';
import { HomePage } from './pages/HomePage';
import { PostDetailPage } from './pages/PostDetailPage';
import { DisclosurePage } from './pages/DisclosurePage';
import { StudioPage } from './pages/StudioPage';

const posts = articlesData as ArticlePost[];
const tools = toolsData as AffiliateTool[];
const notifications = notificationsData as SiteNotification[];

export function App() {
  const [searchQuery, setSearchQuery] = useState('');
  const [theme, setTheme] = useState<'light' | 'dark'>('light');
  const [likedIds, setLikedIds] = useState<string[]>([]);
  const [savedIds, setSavedIds] = useState<string[]>([]);
  const [showSavedOnly, setShowSavedOnly] = useState(false);
  const [drawerOpen, setDrawerOpen] = useState(false);

  useEffect(() => {
    document.documentElement.setAttribute('data-theme', theme);
  }, [theme]);

  const handleToggleLike = (id: string) => {
    setLikedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  const handleToggleSave = (id: string) => {
    setSavedIds((prev) =>
      prev.includes(id) ? prev.filter((item) => item !== id) : [...prev, id]
    );
  };

  return (
    <BrowserRouter>
      <div style={{ minHeight: '100vh', display: 'flex', flexDirection: 'column' }}>
        <Navbar
          searchQuery={searchQuery}
          onSearchChange={setSearchQuery}
          theme={theme}
          onToggleTheme={() => setTheme((prev) => (prev === 'light' ? 'dark' : 'light'))}
          notifications={notifications}
          savedCount={savedIds.length}
          showSavedOnly={showSavedOnly}
          onToggleSavedFilter={() => setShowSavedOnly((prev) => !prev)}
          drawerOpen={drawerOpen}
          onToggleDrawer={() => setDrawerOpen((prev) => !prev)}
        />

        <div
          style={{
            flex: 1,
            paddingLeft: drawerOpen ? 235 : 0,
            transition: 'padding-left 0.2s ease',
          }}
        >
          <Routes>
            <Route
              path="/"
              element={
                <HomePage
                  posts={posts}
                  tools={tools}
                  searchQuery={searchQuery}
                  likedIds={likedIds}
                  savedIds={savedIds}
                  showSavedOnly={showSavedOnly}
                  onClearSavedFilter={() => setShowSavedOnly(false)}
                  onToggleLike={handleToggleLike}
                  onToggleSave={handleToggleSave}
                />
              }
            />
            <Route
              path="/article/:slug"
              element={
                <PostDetailPage
                  posts={posts}
                  tools={tools}
                  likedIds={likedIds}
                  savedIds={savedIds}
                  onToggleLike={handleToggleLike}
                  onToggleSave={handleToggleSave}
                />
              }
            />
            <Route path="/disclosure" element={<DisclosurePage />} />
            <Route
              path="/studio"
              element={
                <StudioPage
                  initialArticles={posts}
                  initialTools={tools}
                  initialNotifications={notifications}
                />
              }
            />
          </Routes>
        </div>

        <Footer />
      </div>
    </BrowserRouter>
  );
}

export default App;
