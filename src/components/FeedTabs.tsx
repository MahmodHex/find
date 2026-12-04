export const FEED_TABS = [
  'For You',
  'Featured',
  'Trending Tools',
  'Latest Topics',
  'Best Software',
  'Guides & Reviews',
] as const;

export type FeedTab = (typeof FEED_TABS)[number];

interface FeedTabsProps {
  activeTab: FeedTab;
  onSelectTab: (tab: FeedTab) => void;
}

export function FeedTabs({ activeTab, onSelectTab }: FeedTabsProps) {
  return (
    <div className="tabs-bar" role="tablist" aria-label="Feed categories">
      {FEED_TABS.map((tab) => {
        const isActive = activeTab === tab;
        return (
          <button
            key={tab}
            type="button"
            role="tab"
            aria-selected={isActive}
            className={`tab-btn ${isActive ? 'active' : ''}`}
            onClick={() => onSelectTab(tab)}
          >
            {tab}
          </button>
        );
      })}
    </div>
  );
}
