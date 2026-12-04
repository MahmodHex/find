export interface AffiliateTool {
  id: string;
  name: string;
  tagline: string;
  category: 'AI & Automation' | 'Productivity' | 'Design' | 'Marketing' | 'Dev Tools';
  pricing: 'Free' | 'Freemium' | 'Free Trial' | 'Paid';
  affiliateUrl: string;
  badge?: string;
  logoText: string;
  accentColor: string;
}

export interface ContentBlock {
  type: 'paragraph' | 'heading' | 'quote' | 'list' | 'image' | 'tool';
  text?: string;
  items?: string[];
  imageUrl?: string;
  caption?: string;
  toolId?: string;
}

export interface ArticlePost {
  id: string;
  slug: string;
  title: string;
  subtitle: string;
  category: 'Trending Tools' | 'Latest Topics' | 'Best Software' | 'Guides & Reviews';
  tags: string[];
  coverImage: string;
  publishedAt: string;
  readTime: string;
  featured?: boolean;
  likes: number;
  blocks: ContentBlock[];
}

export interface ReaderComment {
  id: string;
  postId: string;
  author: string;
  text: string;
  createdAt: string;
  likes: number;
}
export interface SiteNotification {
  id: string;
  title: string;
  message: string;
  createdAt: string;
  link?: string;
}
