import { useState } from 'react';
import { Link, NavLink } from 'react-router-dom';
import {
  Search,
  Sun,
  Moon,
  Menu,
  Bell,
  Home,
  Bookmark,
  FileText,
  Sparkles,
} from 'lucide-react';
import type { SiteNotification } from '../types';

interface NavbarProps {
  searchQuery: string;
  onSearchChange: (value: string) => void;
  theme: 'light' | 'dark';
  onToggleTheme: () => void;
  notifications: SiteNotification[];
  savedCount: number;
  showSavedOnly: boolean;
  onToggleSavedFilter: () => void;
  drawerOpen: boolean;
  onToggleDrawer: () => void;
}

// এখানে আপনার নিজের পোস্টের স্লাগ (যেমন: '/article/your-post-slug') বা যেকোনো লিংক বসান।
// খালি রাখলে ('') ডিফল্টভাবে আপনার প্রথম অফার পোস্টটি ওপেন হবে।
const AFFILIATE_OFFERS_POST_PATH = '';

export function Navbar({
  searchQuery,
  onSearchChange,
  theme,
  onToggleTheme,
  notifications,
  savedCount,
  showSavedOnly,
  onToggleSavedFilter,
  drawerOpen,
  onToggleDrawer,
}: NavbarProps) {
  const [notifOpen, setNotifOpen] = useState(false);
  const [readIds, setReadIds] = useState<string[]>([]);

  const unreadCount = notifications.filter((n) => !readIds.includes(n.id)).length;
  const offerTargetLink =
    AFFILIATE_OFFERS_POST_PATH.trim() ||
    '/article/7-quietly-powerful-software-tools-replacing-cluttered-workflows';

  const handleOpenNotifications = () => {
    setNotifOpen((prev) => !prev);
  };

  const handleMarkAllRead = () => {
    setReadIds(notifications.map((n) => n.id));
  };

  return (
    <>
      <header className="navbar">
        <div className="navbar-inner">
          <div className="navbar-left">
            <button
              type="button"
              className="icon-btn"
              onClick={onToggleDrawer}
              aria-label="Toggle navigation menu"
              title={drawerOpen ? 'Close sidebar' : 'Open sidebar'}
            >
              <Menu size={17} />
            </button>

            <Link
              to="/"
              className="brand-logo"
              onClick={() => {
                onSearchChange('');
                if (showSavedOnly) onToggleSavedFilter();
              }}
            >
              <span>Find</span>
              <span className="brand-dot" />
            </Link>

            <label className="search-box" aria-label="Search articles and topics">
              <Search size={16} color="var(--text-muted)" />
              <input
                type="search"
                placeholder="Search insights, software, tools..."
                value={searchQuery}
                onChange={(e) => onSearchChange(e.target.value)}
              />
            </label>
          </div>

          <div style={{ display: 'flex', alignItems: 'center', gap: 14 }}>
            <nav className="navbar-links">
              <NavLink to="/" end className={({ isActive }) => (isActive ? 'active' : '')}>
                Feed
              </NavLink>
              <NavLink to="/disclosure" className={({ isActive }) => (isActive ? 'active' : '')}>
                Disclosure
              </NavLink>
            </nav>

            <div className="notif-wrapper">
              <button
                type="button"
                className="icon-btn"
                onClick={handleOpenNotifications}
                aria-label="Notifications"
                title="Notifications"
              >
                <Bell size={16} />
                {unreadCount > 0 && <span className="notif-badge">{unreadCount}</span>}
              </button>

              {notifOpen && (
                <div className="notif-dropdown" role="dialog" aria-label="Notifications">
                  <div
                    style={{
                      display: 'flex',
                      alignItems: 'center',
                      justifyContent: 'space-between',
                      marginBottom: 8,
                    }}
                  >
                    <strong style={{ fontSize: '0.88rem' }}>Updates</strong>
                    {unreadCount > 0 && (
                      <button
                        type="button"
                        onClick={handleMarkAllRead}
                        style={{
                          background: 'none',
                          border: 'none',
                          color: 'var(--accent-primary)',
                          fontSize: '0.76rem',
                          fontWeight: 600,
                          cursor: 'pointer',
                        }}
                      >
                        Mark all read
                      </button>
                    )}
                  </div>

                  {notifications.length === 0 ? (
                    <p style={{ fontSize: '0.82rem', color: 'var(--text-muted)' }}>
                      No notifications yet.
                    </p>
                  ) : (
                    notifications.map((item) => {
                      const isUnread = !readIds.includes(item.id);
                      return (
                        <Link
                          key={item.id}
                          to={item.link || '/'}
                          className="notif-item"
                          onClick={() => {
                            if (!readIds.includes(item.id)) {
                              setReadIds((prev) => [...prev, item.id]);
                            }
                            setNotifOpen(false);
                          }}
                        >
                          <div
                            style={{
                              display: 'flex',
                              alignItems: 'center',
                              justifyContent: 'space-between',
                              gap: 8,
                            }}
                          >
                            <strong
                              style={{
                                fontSize: '0.84rem',
                                color: isUnread ? 'var(--text-primary)' : 'var(--text-secondary)',
                              }}
                            >
                              {item.title}
                            </strong>
                            <span style={{ fontSize: '0.72rem', color: 'var(--text-muted)' }}>
                              {item.createdAt}
                            </span>
                          </div>
                          <p
                            style={{
                              fontSize: '0.78rem',
                              color: 'var(--text-secondary)',
                              marginTop: 3,
                              lineHeight: 1.4,
                            }}
                          >
                            {item.message}
                          </p>
                        </Link>
                      );
                    })
                  )}
                </div>
              )}
            </div>

            <button
              type="button"
              className="icon-btn"
              onClick={onToggleTheme}
              title={theme === 'light' ? 'Switch to dark mode' : 'Switch to light mode'}
              aria-label="Toggle color theme"
            >
              {theme === 'light' ? <Moon size={16} /> : <Sun size={16} />}
            </button>
          </div>
        </div>
      </header>

      {drawerOpen && (
        <aside className="left-drawer" aria-label="Find navigation drawer">
          <div className="drawer-nav">
            <Link
              to="/"
              className={`drawer-link ${!showSavedOnly ? 'active' : ''}`}
              onClick={() => {
                if (showSavedOnly) onToggleSavedFilter();
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Home size={16} />
                <span>Home Feed</span>
              </span>
            </Link>

            <Link
              to="/"
              className={`drawer-link ${showSavedOnly ? 'active' : ''}`}
              onClick={() => {
                if (!showSavedOnly) onToggleSavedFilter();
              }}
            >
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Bookmark size={16} />
                <span>Saved Reading List</span>
              </span>
              <span className="category-chip">{savedCount}</span>
            </Link>

            <Link to="/disclosure" className="drawer-link">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <FileText size={16} />
                <span>Affiliate Disclosure</span>
              </span>
            </Link>

            <Link to={offerTargetLink} className="drawer-link">
              <span style={{ display: 'inline-flex', alignItems: 'center', gap: 10 }}>
                <Sparkles size={16} color="var(--accent-primary)" />
                <span>Affiliate Offers</span>
              </span>
            </Link>
          </div>
        </aside>
      )}
    </>
  );
}
