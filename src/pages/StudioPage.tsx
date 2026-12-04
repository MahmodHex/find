import { useEffect, useRef, useState } from 'react';
import { Link } from 'react-router-dom';
import {
  Plus,
  Save,
  Trash2,
  Edit3,
  CheckCircle2,
  AlertCircle,
  ArrowLeft,
  Bell,
  Wrench,
  FileText,
  Bold,
  ImagePlus,
  Upload,
  Link2,
  X,
} from 'lucide-react';
import type {
  AffiliateTool,
  ArticlePost,
  ContentBlock,
  SiteNotification,
} from '../types';

interface StudioPageProps {
  initialArticles: ArticlePost[];
  initialTools: AffiliateTool[];
  initialNotifications: SiteNotification[];
}

type StudioTab = 'articles' | 'tools' | 'notifications';
type ArticleCategory = ArticlePost['category'];
type ToolCategory = AffiliateTool['category'];
type ToolPricing = AffiliateTool['pricing'];

interface FloatingBarState {
  visible: boolean;
  top: number;
  left: number;
}

const COLOR_SWATCHES = ['#0f766e', '#2563eb', '#dc2626', '#d97706', '#7c3aed', '#111827'];

function slugify(text: string): string {
  return text
    .toLowerCase()
    .trim()
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-');
}

function escapeHtml(text: string): string {
  return text
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;');
}

function inlineTextToHtml(raw: string): string {
  let html = escapeHtml(raw);
  html = html.replace(
    /\{color:([^}]+)\}([\s\S]*?)\{\/color\}/g,
    (_, color, inner) => `<span style="color: ${color};">${inner}</span>`
  );
  html = html.replace(
    /\{size:(sm|md|lg)\}([\s\S]*?)\{\/size\}/g,
    (_, size, inner) => {
      const fontSize = size === 'lg' ? '1.35em' : size === 'sm' ? '0.88em' : '1em';
      return `<span style="font-size: ${fontSize};">${inner}</span>`;
    }
  );
  html = html.replace(/\*\*([\s\S]+?)\*\*/g, '<strong>$1</strong>');
  return html;
}

function blocksToVisualHtml(blocks: ContentBlock[] = []): string {
  if (!blocks.length) return '';
  return blocks
    .map((block) => {
      if (block.type === 'heading') {
        return `<h2>${inlineTextToHtml(block.text || '')}</h2>`;
      }
      if (block.type === 'quote') {
        return `<blockquote>${inlineTextToHtml(block.text || '')}</blockquote>`;
      }
      if (block.type === 'list') {
        const lis = (block.items || [])
          .map((item) => `<li>${inlineTextToHtml(item)}</li>`)
          .join('');
        return `<ul>${lis}</ul>`;
      }
      if (block.type === 'image' && block.imageUrl) {
        const capHtml = block.caption
          ? `<figcaption style="font-size:0.84rem;color:var(--text-muted);margin-top:6px;">${escapeHtml(
              block.caption
            )}</figcaption>`
          : '';
        return `<figure data-studio-image="true" style="margin:18px 0;"><img src="${escapeHtml(
          block.imageUrl
        )}" alt="${escapeHtml(
          block.caption || 'Article image'
        )}" style="max-width:100%;height:auto;border-radius:8px;display:block;" />${capHtml}</figure>`;
      }
      if (block.type === 'tool') {
        const cap = block.caption ? ` ${escapeHtml(block.caption)}` : '';
        return `<p>[tool:${escapeHtml(block.toolId || '')}]${cap}</p>`;
      }
      return `<p>${inlineTextToHtml(block.text || '')}</p>`;
    })
    .join('');
}

function sanitizeVisualHtml(rawHtml: string): string {
  const temp = document.createElement('div');
  temp.innerHTML = rawHtml;

  const allowedTags = new Set([
    'P',
    'H2',
    'H3',
    'BLOCKQUOTE',
    'UL',
    'LI',
    'STRONG',
    'B',
    'EM',
    'I',
    'U',
    'SPAN',
    'FONT',
    'BR',
    'DIV',
    'FIGURE',
    'FIGCAPTION',
    'IMG',
  ]);

  const walk = (node: Node) => {
    const children = Array.from(node.childNodes);
    for (const child of children) {
      if (child.nodeType === Node.ELEMENT_NODE) {
        const el = child as HTMLElement;
        const tagName = el.tagName.toUpperCase();

        if (!allowedTags.has(tagName)) {
          walk(el);
          const parent = el.parentNode;
          if (parent) {
            while (el.firstChild) parent.insertBefore(el.firstChild, el);
            parent.removeChild(el);
          }
          continue;
        }

        if (tagName === 'IMG') {
          const src = (el.getAttribute('src') || '').trim();
          const alt = el.getAttribute('alt') || 'Article image';
          Array.from(el.attributes).forEach((attr) => el.removeAttribute(attr.name));
          if (!src || /^javascript:/i.test(src)) {
            el.parentNode?.removeChild(el);
            continue;
          }
          el.setAttribute('src', src);
          el.setAttribute('alt', alt);
          el.style.maxWidth = '100%';
          el.style.height = 'auto';
          el.style.borderRadius = '8px';
          el.style.display = 'block';
          continue;
        }

        const safeColor = el.style.color || el.getAttribute('color') || '';
        const safeFontSize = el.style.fontSize || '';

        Array.from(el.attributes).forEach((attr) => {
          el.removeAttribute(attr.name);
        });

        if (safeColor) {
          el.style.color = safeColor;
        }
        if (safeFontSize) {
          el.style.fontSize = safeFontSize;
        }

        walk(el);
      }
    }
  };

  walk(temp);
  return temp.innerHTML.trim();
}

function visualHtmlToBlocks(rawHtml: string): ContentBlock[] {
  const cleanHtml = sanitizeVisualHtml(rawHtml);
  if (!cleanHtml) return [];

  const container = document.createElement('div');
  container.innerHTML = cleanHtml;

  const blocks: ContentBlock[] = [];
  const blockTags = new Set(['P', 'H2', 'H3', 'BLOCKQUOTE', 'UL', 'DIV', 'FIGURE']);

  const pushTextOrSpecialBlock = (el: HTMLElement) => {
    const tag = el.tagName.toUpperCase();

    if (tag === 'FIGURE') {
      const img = el.querySelector('img');
      const src = img?.getAttribute('src')?.trim() || '';
      const figcap = el.querySelector('figcaption')?.textContent?.trim() || '';
      const alt = img?.getAttribute('alt')?.trim() || '';
      const caption = figcap || (alt && alt !== 'Article image' ? alt : undefined);
      if (src) {
        blocks.push({
          type: 'image',
          imageUrl: src,
          caption,
        });
      }
      return;
    }

    const innerHtml = el.innerHTML.trim();
    const plainText = (el.textContent || '').trim();
    if (!innerHtml && !plainText) return;

    const toolMatch = plainText.match(/^\[tool:([^\]]+)\]\s*(.*)$/);
    if (toolMatch) {
      blocks.push({
        type: 'tool',
        toolId: toolMatch[1].trim(),
        caption: toolMatch[2]?.trim() || undefined,
      });
      return;
    }

    if (tag === 'H2' || tag === 'H3') {
      blocks.push({ type: 'heading', text: innerHtml });
    } else if (tag === 'BLOCKQUOTE') {
      blocks.push({ type: 'quote', text: innerHtml });
    } else {
      blocks.push({ type: 'paragraph', text: innerHtml });
    }
  };

  Array.from(container.childNodes).forEach((node) => {
    if (node.nodeType === Node.TEXT_NODE) {
      const txt = (node.textContent || '').trim();
      if (txt) {
        blocks.push({ type: 'paragraph', text: escapeHtml(txt) });
      }
      return;
    }

    if (node.nodeType === Node.ELEMENT_NODE) {
      const el = node as HTMLElement;
      const tag = el.tagName.toUpperCase();

      if (tag === 'UL') {
        const items = Array.from(el.querySelectorAll('li'))
          .map((li) => li.innerHTML.trim())
          .filter(Boolean);
        if (items.length > 0) {
          blocks.push({ type: 'list', items });
        }
        return;
      }

      if (blockTags.has(tag)) {
        pushTextOrSpecialBlock(el);
      } else {
        blocks.push({ type: 'paragraph', text: el.outerHTML });
      }
    }
  });

  return blocks;
}

export function StudioPage({
  initialArticles,
  initialTools,
  initialNotifications,
}: StudioPageProps) {
  const [activeTab, setActiveTab] = useState<StudioTab>('articles');
  const [articles, setArticles] = useState<ArticlePost[]>(initialArticles);
  const [tools, setTools] = useState<AffiliateTool[]>(initialTools);
  const [notifications, setNotifications] = useState<SiteNotification[]>(initialNotifications);

  const [saving, setSaving] = useState(false);
  const [statusMsg, setStatusMsg] = useState<{ type: 'ok' | 'err'; text: string } | null>(null);

  // Article form state
  const [editingArticleId, setEditingArticleId] = useState<string | null>(null);
  const [title, setTitle] = useState('');
  const [subtitle, setSubtitle] = useState('');
  const [category, setCategory] = useState<ArticleCategory>('Trending Tools');
  const [tagsInput, setTagsInput] = useState('Software, Productivity');
  const [coverImage, setCoverImage] = useState(
    'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80'
  );
  const [readTime, setReadTime] = useState('4 min read');
  const [featured, setFeatured] = useState(true);
  const [hasCanvasContent, setHasCanvasContent] = useState(false);

  // Image insertion panel state (PC upload or Internet URL)
  const [imageModalOpen, setImageModalOpen] = useState(false);
  const [imageSourceMode, setImageSourceMode] = useState<'url' | 'pc'>('url');
  const [imageUrlInput, setImageUrlInput] = useState('');
  const [previewImageUrl, setPreviewImageUrl] = useState('');
  const [imageCaptionInput, setImageCaptionInput] = useState('');
  const [uploadingPcImage, setUploadingPcImage] = useState(false);
  const [imageError, setImageError] = useState('');
  const pcFileInputRef = useRef<HTMLInputElement | null>(null);

  // Canva-style visual editor refs & floating toolbar
  const editorRef = useRef<HTMLDivElement | null>(null);
  const formRef = useRef<HTMLFormElement | null>(null);
  const savedRangeRef = useRef<Range | null>(null);
  const [floatingBar, setFloatingBar] = useState<FloatingBarState>({
    visible: false,
    top: 0,
    left: 0,
  });

  // Tool form state
  const [editingToolId, setEditingToolId] = useState<string | null>(null);
  const [toolName, setToolName] = useState('');
  const [toolTagline, setToolTagline] = useState('');
  const [toolCategory, setToolCategory] = useState<ToolCategory>('Productivity');
  const [toolPricing, setToolPricing] = useState<ToolPricing>('Freemium');
  const [toolUrl, setToolUrl] = useState('');
  const [toolLogoText, setToolLogoText] = useState('');
  const [toolAccentColor, setToolAccentColor] = useState('#0f766e');

  // Notification form state
  const [notifTitle, setNotifTitle] = useState('');
  const [notifMessage, setNotifMessage] = useState('');
  const [notifLink, setNotifLink] = useState('/');

  const isLocalHost =
    typeof window !== 'undefined' &&
    (window.location.hostname === 'localhost' || window.location.hostname === '127.0.0.1');

  const syncCanvasState = () => {
    const editor = editorRef.current;
    const text = (editor?.textContent || '').trim();
    const hasImg = Boolean(editor?.querySelector('img'));
    setHasCanvasContent(Boolean(text || hasImg));
  };

  const captureCurrentEditorSelection = () => {
    const editor = editorRef.current;
    if (!editor) return;
    const sel = window.getSelection();
    if (sel && sel.rangeCount > 0) {
      const range = sel.getRangeAt(0);
      if (editor.contains(range.commonAncestorContainer)) {
        savedRangeRef.current = range.cloneRange();
      }
    }
  };

  const updateFloatingBarFromSelection = () => {
    const editor = editorRef.current;
    const form = formRef.current;
    if (!editor || !form) return;

    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0 || sel.isCollapsed) {
      setFloatingBar((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    const range = sel.getRangeAt(0);
    if (!editor.contains(range.commonAncestorContainer)) {
      setFloatingBar((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      return;
    }

    savedRangeRef.current = range.cloneRange();
    const rect = range.getBoundingClientRect();
    const formRect = form.getBoundingClientRect();

    if (!rect.width && !rect.height) return;

    const rawTop = rect.top - formRect.top - 46;
    const rawLeft = rect.left - formRect.left + rect.width / 2;

    setFloatingBar({
      visible: true,
      top: Math.max(8, rawTop),
      left: Math.max(125, Math.min(rawLeft, formRect.width - 135)),
    });
  };

  useEffect(() => {
    const onSelectionChange = () => {
      updateFloatingBarFromSelection();
    };
    const onMouseDownOutside = (e: MouseEvent) => {
      const target = e.target as HTMLElement;
      if (!target.closest('.canva-floating-bar') && !target.closest('.canva-rich-editor')) {
        setFloatingBar((prev) => (prev.visible ? { ...prev, visible: false } : prev));
      }
    };

    document.addEventListener('selectionchange', onSelectionChange);
    document.addEventListener('mousedown', onMouseDownOutside);
    return () => {
      document.removeEventListener('selectionchange', onSelectionChange);
      document.removeEventListener('mousedown', onMouseDownOutside);
    };
  }, []);

  const restoreSelection = () => {
    const editor = editorRef.current;
    if (!editor) return null;
    editor.focus();

    const sel = window.getSelection();
    if (!sel) return null;

    if (savedRangeRef.current && editor.contains(savedRangeRef.current.commonAncestorContainer)) {
      sel.removeAllRanges();
      sel.addRange(savedRangeRef.current);
      return savedRangeRef.current;
    }

    const fallbackRange = document.createRange();
    fallbackRange.selectNodeContents(editor);
    fallbackRange.collapse(false);
    sel.removeAllRanges();
    sel.addRange(fallbackRange);
    savedRangeRef.current = fallbackRange.cloneRange();
    return fallbackRange;
  };

  const handleToggleBold = () => {
    restoreSelection();
    document.execCommand('bold', false);
    syncCanvasState();
    updateFloatingBarFromSelection();
  };

  const handleChangeTextSize = (size: 'sm' | 'md' | 'lg') => {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const extracted = range.extractContents();
    const span = document.createElement('span');

    if (size === 'lg') {
      span.style.fontSize = '1.35em';
    } else if (size === 'sm') {
      span.style.fontSize = '0.88em';
    } else {
      span.style.fontSize = '1em';
    }

    span.appendChild(extracted);
    range.insertNode(span);

    sel.removeAllRanges();
    const nextRange = document.createRange();
    nextRange.selectNodeContents(span);
    sel.addRange(nextRange);
    savedRangeRef.current = nextRange.cloneRange();

    syncCanvasState();
    updateFloatingBarFromSelection();
  };

  const handleChangeTextColor = (hex: string) => {
    restoreSelection();
    const sel = window.getSelection();
    if (!sel || sel.rangeCount === 0) return;

    const range = sel.getRangeAt(0);
    const extracted = range.extractContents();
    const span = document.createElement('span');
    span.style.color = hex;
    span.appendChild(extracted);
    range.insertNode(span);

    sel.removeAllRanges();
    const nextRange = document.createRange();
    nextRange.selectNodeContents(span);
    sel.addRange(nextRange);
    savedRangeRef.current = nextRange.cloneRange();

    syncCanvasState();
    updateFloatingBarFromSelection();
  };

  const openImageInsertModal = () => {
    captureCurrentEditorSelection();
    setImageError('');
    setImageUrlInput('');
    setPreviewImageUrl('');
    setImageCaptionInput('');
    setImageSourceMode('url');
    setImageModalOpen(true);
  };

  const handleLoadUrlImage = () => {
    const trimmed = imageUrlInput.trim();
    if (!trimmed) {
      setImageError('Please enter a valid image URL.');
      return;
    }
    if (/^javascript:/i.test(trimmed)) {
      setImageError('Invalid image URL.');
      return;
    }
    setImageError('');
    setPreviewImageUrl(trimmed);
  };

  const handlePcFileSelect = async (e: React.ChangeEvent<HTMLInputElement>) => {
    const file = e.target.files?.[0];
    if (!file) return;

    setUploadingPcImage(true);
    setImageError('');

    try {
      const base64Data = await new Promise<string>((resolve, reject) => {
        const reader = new FileReader();
        reader.onload = () => resolve(String(reader.result || ''));
        reader.onerror = () => reject(new Error('Failed to read file'));
        reader.readAsDataURL(file);
      });

      const res = await fetch('/api/studio-upload', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ fileName: file.name, base64Data }),
      });

      const data = await res.json();
      if (!res.ok || !data.ok || !data.url) {
        throw new Error(data.error || 'Upload failed');
      }

      setPreviewImageUrl(data.url);
    } catch {
      setImageError('Could not upload image from PC. Make sure "npm run dev" is running.');
    } finally {
      setUploadingPcImage(false);
    }
  };

  const handleInsertImageAtCursor = () => {
    const finalSrc = (previewImageUrl || imageUrlInput).trim();
    if (!finalSrc || /^javascript:/i.test(finalSrc)) {
      setImageError('Load or upload an image first.');
      return;
    }

    const editor = editorRef.current;
    if (!editor) return;

    const range = restoreSelection();
    if (!range) return;

    // Move out of an inline element if cursor is inside one so figure sits cleanly as a block
    let anchor: Node | null = range.startContainer;
    while (anchor && anchor !== editor && anchor.nodeType === Node.TEXT_NODE) {
      anchor = anchor.parentNode;
    }

    const figure = document.createElement('figure');
    figure.setAttribute('data-studio-image', 'true');
    figure.style.margin = '18px 0';

    const img = document.createElement('img');
    img.src = finalSrc;
    img.alt = imageCaptionInput.trim() || 'Article image';
    img.style.maxWidth = '100%';
    img.style.height = 'auto';
    img.style.borderRadius = '8px';
    img.style.display = 'block';
    figure.appendChild(img);

    if (imageCaptionInput.trim()) {
      const figcaption = document.createElement('figcaption');
      figcaption.textContent = imageCaptionInput.trim();
      figcaption.style.fontSize = '0.84rem';
      figcaption.style.color = 'var(--text-muted)';
      figcaption.style.marginTop = '6px';
      figure.appendChild(figcaption);
    }

    const trailingP = document.createElement('p');
    trailingP.innerHTML = '<br />';

    range.deleteContents();
    if (anchor && anchor !== editor && anchor.parentNode) {
      anchor.parentNode.insertBefore(figure, anchor.nextSibling);
      anchor.parentNode.insertBefore(trailingP, figure.nextSibling);
    } else {
      range.insertNode(figure);
      figure.parentNode?.insertBefore(trailingP, figure.nextSibling);
    }

    const sel = window.getSelection();
    if (sel) {
      const nextRange = document.createRange();
      nextRange.setStart(trailingP, 0);
      nextRange.collapse(true);
      sel.removeAllRanges();
      sel.addRange(nextRange);
      savedRangeRef.current = nextRange.cloneRange();
    }

    setImageModalOpen(false);
    setPreviewImageUrl('');
    setImageUrlInput('');
    setImageCaptionInput('');
    syncCanvasState();
  };

  const resetArticleForm = () => {
    setEditingArticleId(null);
    setTitle('');
    setSubtitle('');
    setCategory('Trending Tools');
    setTagsInput('Software, Productivity');
    setCoverImage(
      'https://images.unsplash.com/photo-1555066931-4365d14bab8c?auto=format&fit=crop&w=1200&q=80'
    );
    setReadTime('4 min read');
    setFeatured(true);
    setHasCanvasContent(false);
    if (editorRef.current) {
      editorRef.current.innerHTML = '';
    }
    setFloatingBar((prev) => ({ ...prev, visible: false }));
  };

  const handleEditArticle = (post: ArticlePost) => {
    setEditingArticleId(post.id);
    setTitle(post.title);
    setSubtitle(post.subtitle);
    setCategory(post.category);
    setTagsInput(post.tags.join(', '));
    setCoverImage(post.coverImage);
    setReadTime(post.readTime);
    setFeatured(Boolean(post.featured));

    const html = blocksToVisualHtml(post.blocks);
    if (editorRef.current) {
      editorRef.current.innerHTML = html;
    }
    syncCanvasState();
    window.scrollTo({ top: 0, behavior: 'smooth' });
  };

  const handleSaveArticleItem = (e: React.FormEvent) => {
    e.preventDefault();
    const rawHtml = editorRef.current?.innerHTML || '';
    const plain = (editorRef.current?.textContent || '').trim();
    const hasImg = Boolean(editorRef.current?.querySelector('img'));
    if (!title.trim() || (!plain && !hasImg)) return;

    const parsedBlocks = visualHtmlToBlocks(rawHtml);
    const parsedTags = tagsInput
      .split(',')
      .map((t) => t.trim())
      .filter(Boolean);

    const today = new Date().toLocaleDateString('en-US', {
      month: 'short',
      day: 'numeric',
      year: 'numeric',
    });

    if (editingArticleId) {
      setArticles((prev) =>
        prev.map((item) =>
          item.id === editingArticleId
            ? {
                ...item,
                title: title.trim(),
                slug: slugify(title),
                subtitle: subtitle.trim(),
                category,
                tags: parsedTags,
                coverImage: coverImage.trim(),
                readTime: readTime.trim() || '4 min read',
                featured,
                blocks: parsedBlocks,
              }
            : item
        )
      );
    } else {
      const newPost: ArticlePost = {
        id: `post-${Date.now()}`,
        slug: slugify(title),
        title: title.trim(),
        subtitle: subtitle.trim(),
        category,
        tags: parsedTags,
        publishedAt: today,
        readTime: readTime.trim() || '4 min read',
        likes: 12,
        featured,
        coverImage: coverImage.trim(),
        blocks: parsedBlocks,
      };
      setArticles((prev) => [newPost, ...prev]);
    }

    resetArticleForm();
    setStatusMsg({
      type: 'ok',
      text: 'Article saved with live visual formatting & images. Click "Save All to Disk" to write JSON files.',
    });
  };

  const handleDeleteArticle = (id: string) => {
    setArticles((prev) => prev.filter((item) => item.id !== id));
    if (editingArticleId === id) resetArticleForm();
  };

  const resetToolForm = () => {
    setEditingToolId(null);
    setToolName('');
    setToolTagline('');
    setToolCategory('Productivity');
    setToolPricing('Freemium');
    setToolUrl('');
    setToolLogoText('');
    setToolAccentColor('#0f766e');
  };

  const handleEditTool = (tool: AffiliateTool) => {
    setEditingToolId(tool.id);
    setToolName(tool.name);
    setToolTagline(tool.tagline);
    setToolCategory(tool.category);
    setToolPricing(tool.pricing);
    setToolUrl(tool.affiliateUrl === '#' ? '' : tool.affiliateUrl);
    setToolLogoText(tool.logoText);
    setToolAccentColor(tool.accentColor);
  };

  const handleSaveToolItem = (e: React.FormEvent) => {
    e.preventDefault();
    if (!toolName.trim()) return;

    const cleanUrl = toolUrl.trim() || '#';
    const cleanBadge = (toolLogoText.trim() || toolName.trim().charAt(0)).toUpperCase();

    if (editingToolId) {
      setTools((prev) =>
        prev.map((t) =>
          t.id === editingToolId
            ? {
                ...t,
                name: toolName.trim(),
                tagline: toolTagline.trim(),
                category: toolCategory,
                pricing: toolPricing,
                affiliateUrl: cleanUrl,
                badge: cleanBadge,
                logoText: cleanBadge,
                accentColor: toolAccentColor,
              }
            : t
        )
      );
    } else {
      const newTool: AffiliateTool = {
        id: slugify(toolName) || `tool-${Date.now()}`,
        name: toolName.trim(),
        tagline: toolTagline.trim(),
        category: toolCategory,
        pricing: toolPricing,
        affiliateUrl: cleanUrl,
        badge: cleanBadge,
        logoText: cleanBadge,
        accentColor: toolAccentColor,
      };
      setTools((prev) => [...prev, newTool]);
    }

    resetToolForm();
    setStatusMsg({
      type: 'ok',
      text: 'Tool updated in Studio list. Click "Save All to Disk" to persist changes.',
    });
  };

  const handleAddNotification = (e: React.FormEvent) => {
    e.preventDefault();
    if (!notifTitle.trim() || !notifMessage.trim()) return;

    const newItem: SiteNotification = {
      id: `notif-${Date.now()}`,
      title: notifTitle.trim(),
      message: notifMessage.trim(),
      link: notifLink.trim() || '/',
      createdAt: 'Just now',
    };

    setNotifications((prev) => [newItem, ...prev]);
    setNotifTitle('');
    setNotifMessage('');
    setNotifLink('/');
    setStatusMsg({
      type: 'ok',
      text: 'Notification added. Click "Save All to Disk" to save.',
    });
  };

  const handlePersistToDisk = async () => {
    setSaving(true);
    setStatusMsg(null);
    try {
      const response = await fetch('/api/studio-save', {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        body: JSON.stringify({ articles, tools, notifications }),
      });

      if (!response.ok) {
        throw new Error('Failed to save files via local Vite server');
      }

      setStatusMsg({
        type: 'ok',
        text: 'Saved directly to src/data/articles.json, tools.json, and notifications.json!',
      });
    } catch {
      setStatusMsg({
        type: 'err',
        text: 'Could not write files. Make sure you are running locally with "npm run dev".',
      });
    } finally {
      setSaving(false);
    }
  };

  if (!isLocalHost) {
    return (
      <div className="article-reader" style={{ textAlign: 'center', paddingTop: 80 }}>
        <h1 className="article-h1">Local Studio Only</h1>
        <p className="article-subtitle">
          Find Studio is only accessible on localhost during local authoring.
        </p>
        <Link to="/" className="tool-cta-btn">
          Return to Feed
        </Link>
      </div>
    );
  }

  return (
    <div style={{ maxWidth: 1120, margin: '0 auto', padding: '32px 24px 80px' }}>
      <div
        style={{
          display: 'flex',
          flexWrap: 'wrap',
          alignItems: 'center',
          justifyContent: 'space-between',
          gap: 16,
          paddingBottom: 20,
          borderBottom: '1px solid var(--border-color)',
          marginBottom: 24,
        }}
      >
        <div>
          <Link
            to="/"
            style={{
              display: 'inline-flex',
              alignItems: 'center',
              gap: 6,
              fontSize: '0.84rem',
              color: 'var(--text-muted)',
              marginBottom: 6,
            }}
          >
            <ArrowLeft size={15} />
            <span>Back to Live Preview</span>
          </Link>
          <h1 style={{ fontFamily: 'var(--font-display)', fontSize: '1.75rem', fontWeight: 800 }}>
            Find Local Studio
          </h1>
          <p style={{ fontSize: '0.88rem', color: 'var(--text-secondary)' }}>
            Write articles, manage affiliate links, and publish updates directly to local JSON files.
          </p>
        </div>

        <button
          type="button"
          className="tool-cta-btn"
          style={{ padding: '10px 18px', fontSize: '0.88rem' }}
          onClick={handlePersistToDisk}
          disabled={saving}
        >
          <Save size={16} />
          <span>{saving ? 'Saving...' : 'Save All to Disk'}</span>
        </button>
      </div>

      {statusMsg && (
        <div
          style={{
            display: 'flex',
            alignItems: 'center',
            gap: 10,
            padding: '12px 16px',
            borderRadius: 10,
            marginBottom: 22,
            fontSize: '0.88rem',
            backgroundColor: statusMsg.type === 'ok' ? 'var(--accent-soft)' : '#fef2f2',
            color: statusMsg.type === 'ok' ? 'var(--accent-primary)' : '#b91c1c',
            border: '1px solid var(--border-color)',
          }}
        >
          {statusMsg.type === 'ok' ? <CheckCircle2 size={18} /> : <AlertCircle size={18} />}
          <span>{statusMsg.text}</span>
        </div>
      )}

      {/* Studio Tabs */}
      <div className="tabs-bar">
        <button
          type="button"
          className={`tab-btn ${activeTab === 'articles' ? 'active' : ''}`}
          onClick={() => setActiveTab('articles')}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <FileText size={15} />
            <span>Articles ({articles.length})</span>
          </span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'tools' ? 'active' : ''}`}
          onClick={() => setActiveTab('tools')}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Wrench size={15} />
            <span>Affiliate Tools ({tools.length})</span>
          </span>
        </button>
        <button
          type="button"
          className={`tab-btn ${activeTab === 'notifications' ? 'active' : ''}`}
          onClick={() => setActiveTab('notifications')}
        >
          <span style={{ display: 'inline-flex', alignItems: 'center', gap: 7 }}>
            <Bell size={15} />
            <span>Notifications ({notifications.length})</span>
          </span>
        </button>
      </div>

      {/* ARTICLES TAB */}
      {activeTab === 'articles' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1.4fr 0.85fr', gap: 36 }}>
          <form
            ref={formRef}
            onSubmit={handleSaveArticleItem}
            className="feedback-form"
            style={{ marginTop: 0, position: 'relative' }}
          >
            {/* Canva-style Floating Selection Toolbar */}
            {floatingBar.visible && (
              <div
                className="canva-floating-bar"
                style={{
                  position: 'absolute',
                  top: floatingBar.top,
                  left: floatingBar.left,
                  transform: 'translateX(-50%)',
                  zIndex: 30,
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '6px 10px',
                  borderRadius: 10,
                  backgroundColor: '#111827',
                  color: '#ffffff',
                  boxShadow: '0 10px 25px rgba(0, 0, 0, 0.25)',
                  border: '1px solid rgba(255, 255, 255, 0.14)',
                }}
              >
                <button
                  type="button"
                  title="Bold"
                  onMouseDown={(e) => e.preventDefault()}
                  onClick={handleToggleBold}
                  style={{
                    display: 'inline-flex',
                    alignItems: 'center',
                    justifyContent: 'center',
                    width: 26,
                    height: 26,
                    borderRadius: 6,
                    border: 'none',
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    color: '#ffffff',
                    cursor: 'pointer',
                  }}
                >
                  <Bold size={14} />
                </button>

                <select
                  aria-label="Text Size"
                  defaultValue="md"
                  onMouseDown={(e) => e.stopPropagation()}
                  onChange={(e) => handleChangeTextSize(e.target.value as 'sm' | 'md' | 'lg')}
                  style={{
                    backgroundColor: 'rgba(255,255,255,0.12)',
                    color: '#ffffff',
                    border: 'none',
                    borderRadius: 6,
                    padding: '4px 6px',
                    fontSize: '0.75rem',
                    cursor: 'pointer',
                    outline: 'none',
                  }}
                >
                  <option value="sm" style={{ color: '#111827' }}>
                    Small
                  </option>
                  <option value="md" style={{ color: '#111827' }}>
                    Normal
                  </option>
                  <option value="lg" style={{ color: '#111827' }}>
                    Large
                  </option>
                </select>

                <div style={{ display: 'inline-flex', alignItems: 'center', gap: 4, marginLeft: 2 }}>
                  {COLOR_SWATCHES.map((hex) => (
                    <button
                      key={hex}
                      type="button"
                      title={`Text color ${hex}`}
                      onMouseDown={(e) => e.preventDefault()}
                      onClick={() => handleChangeTextColor(hex)}
                      style={{
                        width: 15,
                        height: 15,
                        borderRadius: '50%',
                        backgroundColor: hex,
                        border: '1.5px solid rgba(255,255,255,0.75)',
                        cursor: 'pointer',
                      }}
                    />
                  ))}
                </div>
              </div>
            )}

            <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
              {editingArticleId ? 'Edit Article' : 'New Article'}
            </h2>

            <input
              className="feedback-input"
              placeholder="Article Title"
              value={title}
              onChange={(e) => setTitle(e.target.value)}
              required
            />

            <input
              className="feedback-input"
              placeholder="Short Subtitle / Summary"
              value={subtitle}
              onChange={(e) => setSubtitle(e.target.value)}
              required
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <select
                className="feedback-input"
                value={category}
                onChange={(e) => setCategory(e.target.value as ArticleCategory)}
              >
                <option value="Trending Tools">Trending Tools</option>
                <option value="Latest Topics">Latest Topics</option>
                <option value="Best Software">Best Software</option>
                <option value="Guides & Reviews">Guides &amp; Reviews</option>
              </select>

              <input
                className="feedback-input"
                placeholder="Read time (e.g. 5 min read)"
                value={readTime}
                onChange={(e) => setReadTime(e.target.value)}
              />
            </div>

            <input
              className="feedback-input"
              placeholder="Tags (comma separated: Productivity, AI, SaaS)"
              value={tagsInput}
              onChange={(e) => setTagsInput(e.target.value)}
            />

            <input
              className="feedback-input"
              placeholder="Cover Image URL"
              value={coverImage}
              onChange={(e) => setCoverImage(e.target.value)}
            />

            {/* Insert Image trigger at cursor position */}
            <div
              style={{
                display: 'flex',
                alignItems: 'center',
                justifyContent: 'space-between',
                gap: 10,
                marginBottom: 8,
              }}
            >
              <button
                type="button"
                className="tag-pill"
                style={{
                  display: 'inline-flex',
                  alignItems: 'center',
                  gap: 6,
                  padding: '5px 12px',
                  fontSize: '0.78rem',
                }}
                onMouseDown={(e) => {
                  e.preventDefault();
                  captureCurrentEditorSelection();
                }}
                onClick={openImageInsertModal}
              >
                <ImagePlus size={14} />
                <span>Add Image at Cursor</span>
              </button>

              <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                Click any spot in text to place an image
              </span>
            </div>

            {/* Image Picker Drawer/Card (PC Upload or Internet URL) */}
            {imageModalOpen && (
              <div
                style={{
                  border: '1px solid var(--border-color)',
                  backgroundColor: 'var(--bg-card)',
                  borderRadius: 10,
                  padding: 14,
                  marginBottom: 12,
                }}
              >
                <div
                  style={{
                    display: 'flex',
                    alignItems: 'center',
                    justifyContent: 'space-between',
                    marginBottom: 10,
                  }}
                >
                  <div style={{ display: 'flex', gap: 8 }}>
                    <button
                      type="button"
                      className={`tag-pill ${imageSourceMode === 'url' ? 'active' : ''}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        fontSize: '0.76rem',
                      }}
                      onClick={() => {
                        setImageSourceMode('url');
                        setImageError('');
                      }}
                    >
                      <Link2 size={13} />
                      <span>From Internet URL</span>
                    </button>

                    <button
                      type="button"
                      className={`tag-pill ${imageSourceMode === 'pc' ? 'active' : ''}`}
                      style={{
                        display: 'inline-flex',
                        alignItems: 'center',
                        gap: 5,
                        padding: '4px 10px',
                        fontSize: '0.76rem',
                      }}
                      onClick={() => {
                        setImageSourceMode('pc');
                        setImageError('');
                      }}
                    >
                      <Upload size={13} />
                      <span>Upload from PC</span>
                    </button>
                  </div>

                  <button
                    type="button"
                    className="icon-btn"
                    style={{ width: 28, height: 28 }}
                    onClick={() => setImageModalOpen(false)}
                    title="Close image picker"
                  >
                    <X size={14} />
                  </button>
                </div>

                {imageSourceMode === 'url' ? (
                  <div style={{ display: 'flex', gap: 8, marginBottom: 10 }}>
                    <input
                      type="url"
                      className="feedback-input"
                      style={{ marginBottom: 0 }}
                      placeholder="Paste image URL from the web..."
                      value={imageUrlInput}
                      onChange={(e) => setImageUrlInput(e.target.value)}
                    />
                    <button
                      type="button"
                      className="tool-cta-btn"
                      style={{ borderRadius: 8, flexShrink: 0 }}
                      onClick={handleLoadUrlImage}
                    >
                      Load Image
                    </button>
                  </div>
                ) : (
                  <div style={{ marginBottom: 10 }}>
                    <input
                      ref={pcFileInputRef}
                      type="file"
                      accept="image/*"
                      onChange={handlePcFileSelect}
                      style={{ fontSize: '0.82rem' }}
                    />
                    {uploadingPcImage && (
                      <p style={{ fontSize: '0.78rem', color: 'var(--text-muted)', marginTop: 4 }}>
                        Uploading image from PC...
                      </p>
                    )}
                  </div>
                )}

                {imageError && (
                  <p style={{ fontSize: '0.78rem', color: '#b91c1c', marginBottom: 8 }}>
                    {imageError}
                  </p>
                )}

                {previewImageUrl && (
                  <div style={{ marginBottom: 10 }}>
                    <img
                      src={previewImageUrl}
                      alt="Preview"
                      onError={() => setImageError('Could not load image preview from this source.')}
                      style={{
                        maxWidth: '100%',
                        maxHeight: 190,
                        borderRadius: 8,
                        border: '1px solid var(--border-color)',
                        display: 'block',
                      }}
                    />
                  </div>
                )}

                <input
                  className="feedback-input"
                  placeholder="Optional caption below image..."
                  value={imageCaptionInput}
                  onChange={(e) => setImageCaptionInput(e.target.value)}
                />

                <button
                  type="button"
                  className="tool-cta-btn"
                  style={{ borderRadius: 8, padding: '7px 14px' }}
                  onClick={handleInsertImageAtCursor}
                  disabled={!previewImageUrl && !imageUrlInput.trim()}
                >
                  <ImagePlus size={14} />
                  <span>Insert Image Here</span>
                </button>
              </div>
            )}

            {/* Visual Rich-Text Canvas */}
            <div style={{ position: 'relative', marginBottom: 14 }}>
              {!hasCanvasContent && (
                <div
                  style={{
                    position: 'absolute',
                    top: 12,
                    left: 14,
                    pointerEvents: 'none',
                    color: 'var(--text-muted)',
                    fontSize: '0.9rem',
                  }}
                >
                  Write your article here, select text to style live, or place images anywhere...
                </div>
              )}
              <div
                ref={editorRef}
                contentEditable
                suppressContentEditableWarning
                className="canva-rich-editor feedback-textarea"
                style={{
                  minHeight: 420,
                  lineHeight: 1.7,
                  resize: 'vertical',
                  overflowY: 'auto',
                  outline: 'none',
                }}
                onInput={() => {
                  syncCanvasState();
                  captureCurrentEditorSelection();
                  updateFloatingBarFromSelection();
                }}
                onMouseUp={() => {
                  captureCurrentEditorSelection();
                  updateFloatingBarFromSelection();
                }}
                onKeyUp={() => {
                  captureCurrentEditorSelection();
                  updateFloatingBarFromSelection();
                }}
                onBlur={captureCurrentEditorSelection}
              />
            </div>

            <label
              style={{
                display: 'flex',
                alignItems: 'center',
                gap: 8,
                fontSize: '0.86rem',
                marginBottom: 14,
                cursor: 'pointer',
              }}
            >
              <input
                type="checkbox"
                checked={featured}
                onChange={(e) => setFeatured(e.target.checked)}
              />
              <span>Mark as Featured &amp; Editor&apos;s Pick</span>
            </label>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="tool-cta-btn" style={{ padding: '8px 16px' }}>
                <Plus size={15} />
                <span>{editingArticleId ? 'Update Article' : 'Add to Articles'}</span>
              </button>
              {editingArticleId && (
                <button type="button" className="tag-pill" onClick={resetArticleForm}>
                  Cancel Edit
                </button>
              )}
            </div>
          </form>

          <div>
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Published Articles</h2>
            {articles.map((post) => (
              <div
                key={post.id}
                className="tool-mini-card"
                style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}
              >
                <div>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)' }}>
                    {post.category} • {post.publishedAt}
                  </div>
                  <strong style={{ fontSize: '0.94rem', display: 'block', margin: '3px 0' }}>
                    {post.title}
                  </strong>
                  <code style={{ fontSize: '0.74rem', color: 'var(--accent-primary)' }}>
                    /article/{post.slug}
                  </code>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Edit article"
                    onClick={() => handleEditArticle(post)}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Delete article"
                    onClick={() => handleDeleteArticle(post.id)}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* TOOLS TAB */}
      {activeTab === 'tools' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36 }}>
          <form onSubmit={handleSaveToolItem} className="feedback-form" style={{ marginTop: 0 }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>
              {editingToolId ? 'Edit Affiliate Tool' : 'Add Affiliate Tool'}
            </h2>

            <input
              className="feedback-input"
              placeholder="Tool Name (e.g. Notion AI)"
              value={toolName}
              onChange={(e) => setToolName(e.target.value)}
              required
            />

            <input
              className="feedback-input"
              placeholder="Short Tagline / Description"
              value={toolTagline}
              onChange={(e) => setToolTagline(e.target.value)}
              required
            />

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 10 }}>
              <select
                className="feedback-input"
                value={toolCategory}
                onChange={(e) => setToolCategory(e.target.value as ToolCategory)}
              >
                <option value="Productivity">Productivity</option>
                <option value="AI & Automation">AI &amp; Automation</option>
                <option value="Design">Design</option>
                <option value="Marketing">Marketing</option>
                <option value="Dev Tools">Dev Tools</option>
              </select>

              <select
                className="feedback-input"
                value={toolPricing}
                onChange={(e) => setToolPricing(e.target.value as ToolPricing)}
              >
                <option value="Freemium">Freemium</option>
                <option value="Free Trial">Free Trial</option>
                <option value="Free">Free</option>
                <option value="Paid">Paid</option>
              </select>
            </div>

            <div style={{ display: 'grid', gridTemplateColumns: '1fr 90px', gap: 10 }}>
              <input
                className="feedback-input"
                placeholder="Your Affiliate URL (leave empty for #)"
                value={toolUrl}
                onChange={(e) => setToolUrl(e.target.value)}
              />

              <input
                className="feedback-input"
                placeholder="Badge"
                maxLength={2}
                value={toolLogoText}
                onChange={(e) => setToolLogoText(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', alignItems: 'center', gap: 10, marginBottom: 14 }}>
              <label style={{ fontSize: '0.84rem', color: 'var(--text-secondary)' }}>
                Badge Color:
              </label>
              <input
                type="color"
                value={toolAccentColor}
                onChange={(e) => setToolAccentColor(e.target.value)}
              />
            </div>

            <div style={{ display: 'flex', gap: 10 }}>
              <button type="submit" className="tool-cta-btn" style={{ padding: '8px 16px' }}>
                <Plus size={15} />
                <span>{editingToolId ? 'Update Tool' : 'Add Tool'}</span>
              </button>
              {editingToolId && (
                <button type="button" className="tag-pill" onClick={resetToolForm}>
                  Cancel
                </button>
              )}
            </div>
          </form>

          <div>
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Configured Affiliate Tools</h2>
            {tools.map((tool) => (
              <div
                key={tool.id}
                className="tool-mini-card"
                style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}
              >
                <div>
                  <div style={{ display: 'flex', alignItems: 'center', gap: 8 }}>
                    <span
                      className="tool-logo-badge"
                      style={{ backgroundColor: tool.accentColor }}
                    >
                      {tool.logoText}
                    </span>
                    <strong>{tool.name}</strong>
                    <span className="category-chip">{tool.pricing}</span>
                  </div>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 6 }}>
                    {tool.tagline}
                  </p>
                  <div style={{ fontSize: '0.75rem', color: 'var(--text-muted)', marginTop: 4 }}>
                    ID: <code>{tool.id}</code> • Link: <code>{tool.affiliateUrl}</code>
                  </div>
                </div>

                <div style={{ display: 'flex', alignItems: 'center', gap: 6 }}>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Edit tool"
                    onClick={() => handleEditTool(tool)}
                  >
                    <Edit3 size={15} />
                  </button>
                  <button
                    type="button"
                    className="icon-btn"
                    title="Remove tool"
                    onClick={() => setTools((prev) => prev.filter((t) => t.id !== tool.id))}
                  >
                    <Trash2 size={15} />
                  </button>
                </div>
              </div>
            ))}
          </div>
        </div>
      )}

      {/* NOTIFICATIONS TAB */}
      {activeTab === 'notifications' && (
        <div style={{ display: 'grid', gridTemplateColumns: '1fr 1fr', gap: 36 }}>
          <form onSubmit={handleAddNotification} className="feedback-form" style={{ marginTop: 0 }}>
            <h2 style={{ fontSize: '1.1rem', marginBottom: 14 }}>Push Bell Notification</h2>

            <input
              className="feedback-input"
              placeholder="Notification Title"
              value={notifTitle}
              onChange={(e) => setNotifTitle(e.target.value)}
              required
            />

            <textarea
              className="feedback-textarea"
              rows={3}
              placeholder="Short update message for readers..."
              value={notifMessage}
              onChange={(e) => setNotifMessage(e.target.value)}
              required
            />

            <input
              className="feedback-input"
              placeholder="Target route (e.g. /article/your-slug or /)"
              value={notifLink}
              onChange={(e) => setNotifLink(e.target.value)}
            />

            <button type="submit" className="tool-cta-btn" style={{ padding: '8px 16px' }}>
              <Plus size={15} />
              <span>Add Notification</span>
            </button>
          </form>

          <div>
            <h2 style={{ fontSize: '1.05rem', marginBottom: 12 }}>Active Notifications</h2>
            {notifications.map((item) => (
              <div
                key={item.id}
                className="tool-mini-card"
                style={{ display: 'flex', justifyContent: 'space-between', gap: 12 }}
              >
                <div>
                  <strong style={{ fontSize: '0.9rem' }}>{item.title}</strong>
                  <p style={{ fontSize: '0.82rem', color: 'var(--text-secondary)', marginTop: 4 }}>
                    {item.message}
                  </p>
                  <span style={{ fontSize: '0.74rem', color: 'var(--text-muted)' }}>
                    Link: {item.link} • {item.createdAt}
                  </span>
                </div>
                <button
                  type="button"
                  className="icon-btn"
                  title="Delete notification"
                  onClick={() =>
                    setNotifications((prev) => prev.filter((n) => n.id !== item.id))
                  }
                >
                  <Trash2 size={15} />
                </button>
              </div>
            ))}
          </div>
        </div>
      )}
    </div>
  );
}