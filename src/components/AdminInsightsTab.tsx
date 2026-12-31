import React, { useEffect, useMemo, useState } from 'react';
import {
  ExternalLink,
  Plus,
  Sparkles,
  Trash2,
} from 'lucide-react';
import {
  ARTICLE_FORMATS,
  DEFAULT_AUTHOR_PROFILE,
  INTERNAL_SERVICE_LINKS,
  type ArticleFormat,
  type ArticleStatus,
  type BlogAuthorProfile,
  type BlogCategory,
  type BlogPost,
} from '../data/blogConfig';
import { PROJECTS } from '../data/portfolio';
import {
  blogAuthorSchema,
  blogCategorySchema,
  estimateReadingTimeMinutes,
  slugify,
} from '../lib/blog';
import {
  deleteBlogCategory,
  deleteBlogPost,
  fetchBlogAuthorSettings,
  listBlogCategoriesAdmin,
  listBlogPostsAdmin,
  saveBlogAuthorSettings,
  saveBlogCategory,
  saveBlogPost,
  seedInsightsStarterContent,
} from '../lib/blogStore';

type InsightsSubTab = 'articles' | 'categories' | 'author';

interface AdminInsightsTabProps {
  onNotify: (msg: string) => void;
  onError: (msg: string) => void;
  onNavigate: (path: string) => void;
}

interface PostDraft {
  id: string | null;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  featuredImageAlt: string;
  authorName: string;
  categoryId: string;
  format: ArticleFormat;
  status: ArticleStatus;
  featured: boolean;
  publishedAt: string;
  scheduledFor: string;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  videoEmbedUrl: string;
  relatedSlugsText: string;
  portfolioSlugs: string[];
  serviceKeys: string[];
  resourceUrl: string;
  resourceLabel: string;
  isSample: boolean;
}

const EMPTY_DRAFT: PostDraft = {
  id: null,
  title: '',
  slug: '',
  excerpt: '',
  content: '',
  featuredImage: '',
  featuredImageAlt: '',
  authorName: DEFAULT_AUTHOR_PROFILE.name,
  categoryId: '',
  format: 'article',
  status: 'draft',
  featured: false,
  publishedAt: '',
  scheduledFor: '',
  seoTitle: '',
  seoDescription: '',
  canonicalUrl: '',
  ogTitle: '',
  ogDescription: '',
  ogImage: '',
  videoEmbedUrl: '',
  relatedSlugsText: '',
  portfolioSlugs: [],
  serviceKeys: ['services', 'contact'],
  resourceUrl: '',
  resourceLabel: '',
  isSample: false,
};

function toDateTimeLocalInput(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  const pad = (n: number) => String(n).padStart(2, '0');
  return `${d.getFullYear()}-${pad(d.getMonth() + 1)}-${pad(d.getDate())}T${pad(d.getHours())}:${pad(d.getMinutes())}`;
}

export function AdminInsightsTab({
  onNotify,
  onError,
  onNavigate,
}: AdminInsightsTabProps) {
  const [subTab, setSubTab] = useState<InsightsSubTab>('articles');
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [author, setAuthor] = useState<BlogAuthorProfile>(DEFAULT_AUTHOR_PROFILE);
  const [loading, setLoading] = useState(true);
  const [busy, setBusy] = useState(false);

  // Article editor state
  const [draft, setDraft] = useState<PostDraft>(EMPTY_DRAFT);
  const [slugLocked, setSlugLocked] = useState(false);
  const [statusFilter, setStatusFilter] = useState<'all' | ArticleStatus>('all');
  const [confirmDeletePostId, setConfirmDeletePostId] = useState<string | null>(null);

  // Category editor state
  const [editingCatId, setEditingCatId] = useState<string | null>(null);
  const [catName, setCatName] = useState('');
  const [catSlug, setCatSlug] = useState('');
  const [catDescription, setCatDescription] = useState('');
  const [catSortOrder, setCatSortOrder] = useState(0);

  const loadAll = async () => {
    setLoading(true);
    try {
      const [postList, catList, authorData] = await Promise.all([
        listBlogPostsAdmin(),
        listBlogCategoriesAdmin(),
        fetchBlogAuthorSettings(),
      ]);
      setPosts(postList);
      setCategories(catList);
      setAuthor(authorData);
      if (catList.length > 0 && !draft.categoryId) {
        setDraft((prev) => ({
          ...prev,
          categoryId: catList[0].id,
          authorName: authorData.name,
        }));
      }
    } catch {
      onError('Could not load Insights data. Check permissions and try again.');
    } finally {
      setLoading(false);
    }
  };

  useEffect(() => {
    loadAll();
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, []);

  const filteredPosts = useMemo(
    () =>
      posts.filter((p) =>
        statusFilter === 'all' ? true : p.status === statusFilter,
      ),
    [posts, statusFilter],
  );

  const inputClass =
    'w-full h-10 px-3 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] focus:border-primary focus:outline-none';
  const textareaClass =
    'w-full p-3 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] focus:border-primary focus:outline-none';

  const startNewPost = () => {
    setDraft({
      ...EMPTY_DRAFT,
      categoryId: categories[0]?.id || '',
      authorName: author.name || DEFAULT_AUTHOR_PROFILE.name,
    });
    setSlugLocked(false);
  };

  const editPost = (post: BlogPost) => {
    setDraft({
      id: post.id,
      title: post.title,
      slug: post.slug,
      excerpt: post.excerpt,
      content: post.content,
      featuredImage: post.featuredImage,
      featuredImageAlt: post.featuredImageAlt,
      authorName: post.authorName || author.name,
      categoryId: post.categoryId || categories[0]?.id || '',
      format: post.format,
      status: post.status,
      featured: post.featured,
      publishedAt: post.publishedAt,
      scheduledFor: toDateTimeLocalInput(post.scheduledFor),
      seoTitle: post.seoTitle,
      seoDescription: post.seoDescription,
      canonicalUrl: post.canonicalUrl,
      ogTitle: post.ogTitle,
      ogDescription: post.ogDescription,
      ogImage: post.ogImage,
      videoEmbedUrl: post.videoEmbedUrl,
      relatedSlugsText: post.relatedSlugs.join(', '),
      portfolioSlugs: post.portfolioSlugs,
      serviceKeys: post.serviceKeys,
      resourceUrl: post.resourceUrl,
      resourceLabel: post.resourceLabel,
      isSample: post.isSample,
    });
    setSlugLocked(true);
    setSubTab('articles');
  };

  const handleSeedStarter = async () => {
    setBusy(true);
    try {
      const res = await seedInsightsStarterContent();
      await loadAll();
      onNotify(
        `Starter ready: added ${res.categoriesSeeded} categories and ${res.postsSeeded} sample articles.`,
      );
    } catch {
      onError('Could not seed starter Insights content.');
    } finally {
      setBusy(false);
    }
  };

  const handleSavePost = async (overrideStatus?: ArticleStatus) => {
    const nextStatus = overrideStatus ?? draft.status;
    const category = categories.find((c) => c.id === draft.categoryId);
    if (!category) {
      onError('Create or select a category before saving an article.');
      return;
    }

    const cleanSlug = slugify(draft.slug || draft.title, 120);
    if (!cleanSlug) {
      onError('Enter a valid article title or slug.');
      return;
    }

    const scheduledIso =
      nextStatus === 'scheduled' && draft.scheduledFor
        ? new Date(draft.scheduledFor).toISOString()
        : '';

    if (nextStatus === 'scheduled' && (!scheduledIso || Number.isNaN(Date.parse(scheduledIso)))) {
      onError('Choose a valid future date and time to schedule this article.');
      return;
    }

    const relatedSlugs = draft.relatedSlugsText
      .split(',')
      .map((s) => slugify(s, 120))
      .filter(Boolean)
      .slice(0, 6);

    setBusy(true);
    try {
      const savedId = await saveBlogPost(
        {
          title: draft.title,
          slug: cleanSlug,
          excerpt: draft.excerpt,
          content: draft.content,
          featuredImage: draft.featuredImage,
          featuredImageAlt: draft.featuredImageAlt,
          authorName: draft.authorName || author.name,
          categoryId: category.id,
          categoryName: category.name,
          categorySlug: category.slug,
          format: draft.format,
          status: nextStatus,
          featured: draft.featured,
          readingTimeMinutes: estimateReadingTimeMinutes(draft.content),
          publishedAt:
            nextStatus === 'published'
              ? draft.publishedAt || new Date().toISOString()
              : draft.publishedAt,
          scheduledFor: scheduledIso,
          scheduledAtMs: scheduledIso ? Date.parse(scheduledIso) : 0,
          seoTitle: draft.seoTitle,
          seoDescription: draft.seoDescription,
          canonicalUrl: draft.canonicalUrl,
          ogTitle: draft.ogTitle,
          ogDescription: draft.ogDescription,
          ogImage: draft.ogImage,
          videoEmbedUrl: draft.videoEmbedUrl,
          relatedSlugs,
          portfolioSlugs: draft.portfolioSlugs.slice(0, 6),
          serviceKeys: draft.serviceKeys.slice(0, 6),
          resourceUrl: draft.resourceUrl,
          resourceLabel: draft.resourceLabel,
          isSample: draft.isSample,
        },
        draft.id ?? undefined,
      );

      const updated = await listBlogPostsAdmin();
      setPosts(updated);
      const justSaved = updated.find((p) => p.id === savedId);
      if (justSaved) editPost(justSaved);
      onNotify(
        nextStatus === 'published'
          ? 'Article published.'
          : nextStatus === 'scheduled'
            ? 'Article scheduled.'
            : 'Draft saved.',
      );
    } catch (err) {
      const msg = err instanceof Error ? err.message : 'Please check all fields and try again.';
      onError(msg.length > 160 ? 'Validation failed. Check URLs, slug, and required fields.' : msg);
    } finally {
      setBusy(false);
    }
  };

  const handleConfirmDeletePost = async (id: string) => {
    setBusy(true);
    try {
      await deleteBlogPost(id);
      setPosts((prev) => prev.filter((p) => p.id !== id));
      if (draft.id === id) startNewPost();
      setConfirmDeletePostId(null);
      onNotify('Article deleted.');
    } catch {
      onError('Could not delete article.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveCategory = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = blogCategorySchema.safeParse({
      name: catName,
      slug: slugify(catSlug || catName, 80),
      description: catDescription,
      sortOrder: Number(catSortOrder) || 0,
    });
    if (!parsed.success) {
      onError(parsed.error.issues[0]?.message || 'Check category details.');
      return;
    }

    setBusy(true);
    try {
      await saveBlogCategory(parsed.data, editingCatId ?? undefined);
      setCategories(await listBlogCategoriesAdmin());
      setEditingCatId(null);
      setCatName('');
      setCatSlug('');
      setCatDescription('');
      setCatSortOrder(categories.length);
      onNotify('Category saved.');
    } catch {
      onError('Could not save category.');
    } finally {
      setBusy(false);
    }
  };

  const handleDeleteCategory = async (id: string) => {
    setBusy(true);
    try {
      await deleteBlogCategory(id);
      setCategories((prev) => prev.filter((c) => c.id !== id));
      if (editingCatId === id) {
        setEditingCatId(null);
        setCatName('');
        setCatSlug('');
        setCatDescription('');
      }
      onNotify('Category removed.');
    } catch {
      onError('Could not remove category.');
    } finally {
      setBusy(false);
    }
  };

  const handleSaveAuthor = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = blogAuthorSchema.safeParse(author);
    if (!parsed.success) {
      onError(parsed.error.issues[0]?.message || 'Check author profile fields.');
      return;
    }

    setBusy(true);
    try {
      await saveBlogAuthorSettings(parsed.data);
      onNotify('Author & editorial settings saved.');
    } catch {
      onError('Could not save author settings.');
    } finally {
      setBusy(false);
    }
  };

  const toggleListValue = (
    field: 'portfolioSlugs' | 'serviceKeys',
    value: string,
  ) => {
    setDraft((prev) => {
      const exists = prev[field].includes(value);
      const next = exists
        ? prev[field].filter((v) => v !== value)
        : [...prev[field], value].slice(0, 6);
      return { ...prev, [field]: next };
    });
  };

  if (loading) {
    return (
      <div className="border border-[var(--border)] bg-[var(--card)] p-8 text-sm text-muted-foreground">
        Loading Insights studio...
      </div>
    );
  }

  return (
    <div className="space-y-6">
      <div className="flex flex-wrap items-center justify-between gap-4">
        <div className="flex flex-wrap items-center gap-2">
          {(
            [
              ['articles', `Articles (${posts.length})`],
              ['categories', `Categories (${categories.length})`],
              ['author', 'Author & Newsletter'],
            ] as const
          ).map(([key, label]) => (
            <button
              key={key}
              type="button"
              onClick={() => setSubTab(key)}
              className={`h-9 px-3.5 text-xs font-semibold border transition-colors ${
                subTab === key
                  ? 'bg-[var(--foreground)] border-[var(--foreground)] text-[var(--background)]'
                  : 'border-[var(--border)] hover:border-primary'
              }`}
            >
              {label}
            </button>
          ))}
        </div>

        <div className="flex flex-wrap items-center gap-2">
          {(categories.length === 0 || posts.length === 0) && (
            <button
              type="button"
              disabled={busy}
              onClick={handleSeedStarter}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 border border-primary/50 text-primary text-xs font-semibold hover:bg-primary hover:text-primary-foreground transition-colors disabled:opacity-50"
            >
              <Sparkles className="w-3.5 h-3.5" aria-hidden="true" />
              Import 7 categories &amp; samples
            </button>
          )}
          <a
            href="/insights/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/insights/');
            }}
            className="inline-flex items-center gap-1.5 h-9 px-3.5 border border-[var(--border)] text-xs font-semibold hover:border-primary hover:text-primary transition-colors"
          >
            View live blog
            <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
          </a>
        </div>
      </div>

      {/* ARTICLES SUB-TAB */}
      {subTab === 'articles' && (
        <div className="grid grid-cols-1 xl:grid-cols-[340px_1fr] gap-6 items-start">
          {/* Article list */}
          <aside className="border border-[var(--border)] bg-[var(--card)] p-4 space-y-4">
            <div className="flex items-center justify-between gap-2">
              <h2 className="font-display font-bold text-base">Articles</h2>
              <button
                type="button"
                onClick={startNewPost}
                className="inline-flex items-center gap-1 h-8 px-3 bg-primary text-primary-foreground text-xs font-semibold"
              >
                <Plus className="w-3.5 h-3.5" aria-hidden="true" />
                New
              </button>
            </div>

            <div className="flex flex-wrap gap-1.5">
              {(['all', 'published', 'draft', 'scheduled'] as const).map((st) => (
                <button
                  key={st}
                  type="button"
                  onClick={() => setStatusFilter(st)}
                  className={`px-2.5 py-1 text-[11px] font-semibold capitalize border ${
                    statusFilter === st
                      ? 'border-primary text-primary bg-[var(--tint-band)]'
                      : 'border-[var(--border)] text-muted-foreground'
                  }`}
                >
                  {st}
                </button>
              ))}
            </div>

            {filteredPosts.length === 0 ? (
              <p className="text-xs text-muted-foreground py-6 text-center">
                No articles yet. Create one or import the starter set above.
              </p>
            ) : (
              <div className="space-y-2 max-h-[640px] overflow-y-auto pr-1">
                {filteredPosts.map((post) => (
                  <button
                    key={post.id}
                    type="button"
                    onClick={() => editPost(post)}
                    className={`w-full text-left p-3 border transition-colors space-y-1.5 ${
                      draft.id === post.id
                        ? 'border-primary bg-[var(--tint-band)]'
                        : 'border-[var(--border)] hover:border-primary/60'
                    }`}
                  >
                    <div className="flex items-center justify-between gap-2">
                      <span className="text-[10px] font-bold uppercase tracking-[0.12em] text-primary">
                        {post.status}
                        {post.featured ? ' · Featured' : ''}
                      </span>
                      <span className="text-[10px] text-muted-foreground tabular-nums">
                        {post.readingTimeMinutes} min
                      </span>
                    </div>
                    <p className="text-sm font-semibold leading-snug line-clamp-2">
                      {post.title}
                    </p>
                    <p className="text-[11px] text-muted-foreground truncate">
                      {post.categoryName} · /{post.slug}/
                    </p>
                  </button>
                ))}
              </div>
            )}
          </aside>

          {/* Article editor */}
          <div className="border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 space-y-6">
            <div className="flex flex-wrap items-center justify-between gap-3 border-b border-[var(--border)] pb-4">
              <div>
                <h2 className="font-display font-bold text-xl">
                  {draft.id ? 'Edit article' : 'New article'}
                </h2>
                <p className="text-xs text-muted-foreground mt-0.5">
                  Content is stored in Firestore. Only published or due scheduled posts appear publicly and in /sitemap.xml.
                </p>
              </div>
              {draft.id && draft.slug && (
                <a
                  href={`/insights/${draft.slug}/`}
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate(`/insights/${draft.slug}/`);
                  }}
                  className="inline-flex items-center gap-1 text-xs font-semibold text-primary hover:underline"
                >
                  Open URL
                  <ExternalLink className="w-3.5 h-3.5" aria-hidden="true" />
                </a>
              )}
            </div>

            <div className="grid grid-cols-1 md:grid-cols-2 gap-4">
              <div className="md:col-span-2">
                <label htmlFor="post-title" className="block text-xs font-semibold mb-1.5">
                  Title *
                </label>
                <input
                  id="post-title"
                  type="text"
                  maxLength={140}
                  value={draft.title}
                  onChange={(e) => {
                    const val = e.target.value;
                    setDraft((prev) => ({
                      ...prev,
                      title: val,
                      slug: slugLocked ? prev.slug : slugify(val, 120),
                    }));
                  }}
                  className={inputClass}
                  placeholder="e.g., How to Pace Long-Form YouTube Edits"
                />
              </div>

              <div>
                <label htmlFor="post-slug" className="block text-xs font-semibold mb-1.5">
                  URL slug *
                </label>
                <input
                  id="post-slug"
                  type="text"
                  maxLength={120}
                  value={draft.slug}
                  onChange={(e) => {
                    setSlugLocked(true);
                    setDraft((prev) => ({ ...prev, slug: e.target.value }));
                  }}
                  className={inputClass}
                  placeholder="how-to-pace-youtube-edits"
                />
              </div>

              <div>
                <label htmlFor="post-category" className="block text-xs font-semibold mb-1.5">
                  Category *
                </label>
                <select
                  id="post-category"
                  value={draft.categoryId}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, categoryId: e.target.value }))
                  }
                  className={inputClass}
                >
                  {categories.length === 0 && (
                    <option value="">Import or add a category first</option>
                  )}
                  {categories.map((cat) => (
                    <option key={cat.id} value={cat.id}>
                      {cat.name}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="post-format" className="block text-xs font-semibold mb-1.5">
                  Format
                </label>
                <select
                  id="post-format"
                  value={draft.format}
                  onChange={(e) =>
                    setDraft((prev) => ({
                      ...prev,
                      format: e.target.value as ArticleFormat,
                    }))
                  }
                  className={inputClass}
                >
                  {ARTICLE_FORMATS.map((f) => (
                    <option key={f.value} value={f.value}>
                      {f.label}
                    </option>
                  ))}
                </select>
              </div>

              <div>
                <label htmlFor="post-author" className="block text-xs font-semibold mb-1.5">
                  Author name
                </label>
                <input
                  id="post-author"
                  type="text"
                  maxLength={80}
                  value={draft.authorName}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, authorName: e.target.value }))
                  }
                  className={inputClass}
                />
              </div>

              <div className="md:col-span-2">
                <label htmlFor="post-excerpt" className="block text-xs font-semibold mb-1.5">
                  Short description / excerpt *
                </label>
                <textarea
                  id="post-excerpt"
                  rows={2}
                  maxLength={320}
                  value={draft.excerpt}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, excerpt: e.target.value }))
                  }
                  className={textareaClass}
                  placeholder="A crisp 1-2 sentence summary shown on cards and search results."
                />
              </div>

              <div className="md:col-span-2">
                <div className="flex flex-wrap items-center justify-between gap-2 mb-1.5">
                  <label htmlFor="post-content" className="text-xs font-semibold">
                    Article content (Markdown) *
                  </label>
                  <span className="text-[11px] text-muted-foreground">
                    Supports ## Heading, ### Subheading, **bold**, - list, &gt; quote, ![alt](url)
                  </span>
                </div>
                <textarea
                  id="post-content"
                  rows={14}
                  maxLength={60000}
                  value={draft.content}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, content: e.target.value }))
                  }
                  className={`${textareaClass} font-mono text-[13px] leading-relaxed`}
                  placeholder="## Start with a clear section heading&#10;&#10;Write your insight here..."
                />
              </div>

              <div>
                <label htmlFor="post-image" className="block text-xs font-semibold mb-1.5">
                  Featured image URL
                </label>
                <input
                  id="post-image"
                  type="text"
                  maxLength={400}
                  value={draft.featuredImage}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, featuredImage: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="/assets/insights/... or https://..."
                />
              </div>

              <div>
                <label htmlFor="post-image-alt" className="block text-xs font-semibold mb-1.5">
                  Featured image alt text
                </label>
                <input
                  id="post-image-alt"
                  type="text"
                  maxLength={220}
                  value={draft.featuredImageAlt}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, featuredImageAlt: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="Describe the image for accessibility & SEO"
                />
              </div>

              <div>
                <label htmlFor="post-video" className="block text-xs font-semibold mb-1.5">
                  Embedded video URL (YouTube / Vimeo)
                </label>
                <input
                  id="post-video"
                  type="url"
                  maxLength={300}
                  value={draft.videoEmbedUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, videoEmbedUrl: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="https://www.youtube.com/watch?v=..."
                />
              </div>

              <div>
                <label htmlFor="post-related" className="block text-xs font-semibold mb-1.5">
                  Related article slugs (comma-separated)
                </label>
                <input
                  id="post-related"
                  type="text"
                  value={draft.relatedSlugsText}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, relatedSlugsText: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="slug-one, slug-two"
                />
              </div>

              <div>
                <label htmlFor="post-resource-url" className="block text-xs font-semibold mb-1.5">
                  Downloadable resource URL (optional)
                </label>
                <input
                  id="post-resource-url"
                  type="url"
                  maxLength={300}
                  value={draft.resourceUrl}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, resourceUrl: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="https://..."
                />
              </div>

              <div>
                <label htmlFor="post-resource-label" className="block text-xs font-semibold mb-1.5">
                  Resource button label
                </label>
                <input
                  id="post-resource-label"
                  type="text"
                  maxLength={80}
                  value={draft.resourceLabel}
                  onChange={(e) =>
                    setDraft((prev) => ({ ...prev, resourceLabel: e.target.value }))
                  }
                  className={inputClass}
                  placeholder="Editing Checklist PDF"
                />
              </div>
            </div>

            {/* Internal Links */}
            <div className="border-t border-[var(--border)] pt-5 grid grid-cols-1 md:grid-cols-2 gap-6">
              <div>
                <p className="text-xs font-semibold mb-2">Link portfolio projects</p>
                <div className="flex flex-wrap gap-2">
                  {PROJECTS.map((project) => {
                    const active = draft.portfolioSlugs.includes(project.slug);
                    return (
                      <button
                        key={project.slug}
                        type="button"
                        onClick={() => toggleListValue('portfolioSlugs', project.slug)}
                        className={`px-2.5 py-1.5 text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'border-[var(--border)] hover:border-primary'
                        }`}
                      >
                        {project.title}
                      </button>
                    );
                  })}
                </div>
              </div>

              <div>
                <p className="text-xs font-semibold mb-2">Link service pages</p>
                <div className="flex flex-wrap gap-2">
                  {INTERNAL_SERVICE_LINKS.map((s) => {
                    const active = draft.serviceKeys.includes(s.key);
                    return (
                      <button
                        key={s.key}
                        type="button"
                        onClick={() => toggleListValue('serviceKeys', s.key)}
                        className={`px-2.5 py-1.5 text-[11px] font-semibold border transition-colors ${
                          active
                            ? 'bg-primary border-primary text-primary-foreground'
                            : 'border-[var(--border)] hover:border-primary'
                        }`}
                      >
                        {s.label}
                      </button>
                    );
                  })}
                </div>
              </div>
            </div>

            {/* SEO & Social Metadata */}
            <details className="border border-[var(--border)] bg-[var(--background)] p-4">
              <summary className="text-xs font-bold uppercase tracking-[0.12em] cursor-pointer">
                SEO &amp; Open Graph Metadata
              </summary>
              <div className="grid grid-cols-1 md:grid-cols-2 gap-4 pt-4">
                <div>
                  <label htmlFor="seo-title" className="block text-xs font-semibold mb-1.5">
                    SEO title (30–60 chars recommended)
                  </label>
                  <input
                    id="seo-title"
                    type="text"
                    maxLength={120}
                    value={draft.seoTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, seoTitle: e.target.value }))
                    }
                    className={inputClass}
                    placeholder="Defaults to article title"
                  />
                </div>
                <div>
                  <label htmlFor="seo-canonical" className="block text-xs font-semibold mb-1.5">
                    Canonical URL (optional)
                  </label>
                  <input
                    id="seo-canonical"
                    type="url"
                    maxLength={300}
                    value={draft.canonicalUrl}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, canonicalUrl: e.target.value }))
                    }
                    className={inputClass}
                    placeholder="https://..."
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="seo-desc" className="block text-xs font-semibold mb-1.5">
                    Meta description (120–160 chars recommended)
                  </label>
                  <textarea
                    id="seo-desc"
                    rows={2}
                    maxLength={220}
                    value={draft.seoDescription}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, seoDescription: e.target.value }))
                    }
                    className={textareaClass}
                    placeholder="Defaults to article excerpt"
                  />
                </div>
                <div>
                  <label htmlFor="og-title" className="block text-xs font-semibold mb-1.5">
                    Open Graph title
                  </label>
                  <input
                    id="og-title"
                    type="text"
                    maxLength={120}
                    value={draft.ogTitle}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, ogTitle: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div>
                  <label htmlFor="og-image" className="block text-xs font-semibold mb-1.5">
                    Open Graph image URL
                  </label>
                  <input
                    id="og-image"
                    type="text"
                    maxLength={400}
                    value={draft.ogImage}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, ogImage: e.target.value }))
                    }
                    className={inputClass}
                  />
                </div>
                <div className="md:col-span-2">
                  <label htmlFor="og-desc" className="block text-xs font-semibold mb-1.5">
                    Open Graph description
                  </label>
                  <textarea
                    id="og-desc"
                    rows={2}
                    maxLength={220}
                    value={draft.ogDescription}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, ogDescription: e.target.value }))
                    }
                    className={textareaClass}
                  />
                </div>
              </div>
            </details>

            {/* Publishing controls */}
            <div className="border-t border-[var(--border)] pt-5 space-y-4">
              <div className="flex flex-wrap items-center gap-6 text-xs">
                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.featured}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, featured: e.target.checked }))
                    }
                  />
                  Feature on Insights homepage
                </label>

                <label className="inline-flex items-center gap-2 font-semibold">
                  <input
                    type="checkbox"
                    checked={draft.isSample}
                    onChange={(e) =>
                      setDraft((prev) => ({ ...prev, isSample: e.target.checked }))
                    }
                  />
                  Label as sample article
                </label>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4 items-end">
                <div>
                  <label htmlFor="post-schedule" className="block text-xs font-semibold mb-1.5">
                    Schedule publish date &amp; time (optional)
                  </label>
                  <input
                    id="post-schedule"
                    type="datetime-local"
                    value={draft.scheduledFor}
                    onChange={(e) =>
                      setDraft((prev) => ({
                        ...prev,
                        scheduledFor: e.target.value,
                        status: e.target.value ? 'scheduled' : prev.status,
                      }))
                    }
                    className={inputClass}
                  />
                </div>
                <p className="text-[11px] text-muted-foreground pb-2">
                  Current state: <strong className="uppercase text-[var(--foreground)]">{draft.status}</strong>
                  {' · '}Est. read: {estimateReadingTimeMinutes(draft.content)} min
                </p>
              </div>

              <div className="flex flex-wrap items-center justify-between gap-3 pt-2">
                <div className="flex flex-wrap items-center gap-2">
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSavePost('published')}
                    className="h-10 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                  >
                    Publish
                  </button>
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => handleSavePost('draft')}
                    className="h-10 px-4 border border-[var(--border)] text-xs font-semibold hover:border-primary disabled:opacity-50"
                  >
                    Save draft
                  </button>
                  {draft.scheduledFor && (
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleSavePost('scheduled')}
                      className="h-10 px-4 border border-primary/50 text-primary text-xs font-semibold disabled:opacity-50"
                    >
                      Schedule
                    </button>
                  )}
                </div>

                {draft.id && (
                  <button
                    type="button"
                    disabled={busy}
                    onClick={() => setConfirmDeletePostId(draft.id)}
                    className="inline-flex items-center gap-1.5 h-10 px-4 border border-[var(--destructive)]/50 text-[var(--destructive)] text-xs font-semibold hover:bg-[var(--destructive)] hover:text-white transition-colors"
                  >
                    <Trash2 className="w-3.5 h-3.5" aria-hidden="true" />
                    Delete
                  </button>
                )}
              </div>
            </div>
          </div>
        </div>
      )}

      {/* CATEGORIES SUB-TAB */}
      {subTab === 'categories' && (
        <div className="grid grid-cols-1 lg:grid-cols-[1fr_380px] gap-6 items-start">
          <div className="border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
            {categories.length === 0 ? (
              <p className="p-8 text-sm text-muted-foreground text-center">
                No categories configured yet.
              </p>
            ) : (
              categories.map((cat) => (
                <div
                  key={cat.id}
                  className="p-5 flex items-start justify-between gap-4"
                >
                  <div className="space-y-1">
                    <h3 className="font-display font-bold text-base">
                      {cat.name}
                    </h3>
                    <p className="text-xs text-primary font-mono">/{cat.slug}</p>
                    <p className="text-xs text-muted-foreground max-w-md">
                      {cat.description}
                    </p>
                  </div>
                  <div className="flex items-center gap-2 shrink-0">
                    <button
                      type="button"
                      onClick={() => {
                        setEditingCatId(cat.id);
                        setCatName(cat.name);
                        setCatSlug(cat.slug);
                        setCatDescription(cat.description);
                        setCatSortOrder(cat.sortOrder);
                      }}
                      className="h-8 px-3 border border-[var(--border)] text-xs font-semibold hover:border-primary"
                    >
                      Edit
                    </button>
                    <button
                      type="button"
                      disabled={busy}
                      onClick={() => handleDeleteCategory(cat.id)}
                      className="h-8 px-2.5 border border-[var(--border)] text-[var(--destructive)] hover:border-[var(--destructive)]"
                      aria-label={`Delete ${cat.name}`}
                    >
                      <Trash2 className="w-3.5 h-3.5" />
                    </button>
                  </div>
                </div>
              ))
            )}
          </div>

          <form
            onSubmit={handleSaveCategory}
            className="border border-[var(--border)] bg-[var(--card)] p-6 space-y-4"
          >
            <h2 className="font-display font-bold text-lg">
              {editingCatId ? 'Edit category' : 'Add category'}
            </h2>
            <div>
              <label htmlFor="cat-name" className="block text-xs font-semibold mb-1.5">
                Name *
              </label>
              <input
                id="cat-name"
                type="text"
                maxLength={60}
                value={catName}
                onChange={(e) => {
                  setCatName(e.target.value);
                  if (!editingCatId) setCatSlug(slugify(e.target.value, 80));
                }}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label htmlFor="cat-slug" className="block text-xs font-semibold mb-1.5">
                Slug *
              </label>
              <input
                id="cat-slug"
                type="text"
                maxLength={80}
                value={catSlug}
                onChange={(e) => setCatSlug(e.target.value)}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label htmlFor="cat-desc" className="block text-xs font-semibold mb-1.5">
                Description
              </label>
              <textarea
                id="cat-desc"
                rows={3}
                maxLength={220}
                value={catDescription}
                onChange={(e) => setCatDescription(e.target.value)}
                className={textareaClass}
              />
            </div>
            <div>
              <label htmlFor="cat-order" className="block text-xs font-semibold mb-1.5">
                Sort order
              </label>
              <input
                id="cat-order"
                type="number"
                min={0}
                max={1000}
                value={catSortOrder}
                onChange={(e) => setCatSortOrder(Number(e.target.value))}
                className={inputClass}
              />
            </div>
            <div className="flex items-center gap-2 pt-1">
              <button
                type="submit"
                disabled={busy}
                className="h-10 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
              >
                {editingCatId ? 'Update category' : 'Add category'}
              </button>
              {editingCatId && (
                <button
                  type="button"
                  onClick={() => {
                    setEditingCatId(null);
                    setCatName('');
                    setCatSlug('');
                    setCatDescription('');
                  }}
                  className="h-10 px-4 border border-[var(--border)] text-xs font-semibold"
                >
                  Cancel
                </button>
              )}
            </div>
          </form>
        </div>
      )}

      {/* AUTHOR & NEWSLETTER SUB-TAB */}
      {subTab === 'author' && (
        <form
          onSubmit={handleSaveAuthor}
          className="max-w-2xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 space-y-5"
        >
          <div>
            <h2 className="font-display font-bold text-xl mb-1">
              Author profile &amp; newsletter slot
            </h2>
            <p className="text-xs text-muted-foreground">
              Displayed on individual articles and output in Schema.org Person structured data.
            </p>
          </div>

          <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
            <div>
              <label htmlFor="author-name" className="block text-xs font-semibold mb-1.5">
                Author name
              </label>
              <input
                id="author-name"
                type="text"
                maxLength={80}
                value={author.name}
                onChange={(e) => setAuthor({ ...author, name: e.target.value })}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label htmlFor="author-brand" className="block text-xs font-semibold mb-1.5">
                Brand
              </label>
              <input
                id="author-brand"
                type="text"
                maxLength={80}
                value={author.brand}
                onChange={(e) => setAuthor({ ...author, brand: e.target.value })}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label htmlFor="author-role" className="block text-xs font-semibold mb-1.5">
                Professional role
              </label>
              <input
                id="author-role"
                type="text"
                maxLength={80}
                value={author.role}
                onChange={(e) => setAuthor({ ...author, role: e.target.value })}
                className={inputClass}
                required
              />
            </div>
            <div>
              <label htmlFor="author-avatar" className="block text-xs font-semibold mb-1.5">
                Avatar URL (optional)
              </label>
              <input
                id="author-avatar"
                type="text"
                maxLength={400}
                value={author.avatarUrl}
                onChange={(e) => setAuthor({ ...author, avatarUrl: e.target.value })}
                className={inputClass}
                placeholder="https://... or /assets/..."
              />
            </div>
          </div>

          <div>
            <label htmlFor="author-bio" className="block text-xs font-semibold mb-1.5">
              Biography
            </label>
            <textarea
              id="author-bio"
              rows={4}
              maxLength={600}
              value={author.bio}
              onChange={(e) => setAuthor({ ...author, bio: e.target.value })}
              className={textareaClass}
            />
          </div>

          <div className="border-t border-[var(--border)] pt-5 space-y-4">
            <label className="inline-flex items-center gap-2 text-xs font-semibold">
              <input
                type="checkbox"
                checked={author.newsletterEnabled}
                onChange={(e) =>
                  setAuthor({ ...author, newsletterEnabled: e.target.checked })
                }
              />
              Show optional newsletter / updates callout on /insights/
            </label>

            <div className="grid grid-cols-1 gap-4">
              <div>
                <label htmlFor="nl-heading" className="block text-xs font-semibold mb-1.5">
                  Updates heading
                </label>
                <input
                  id="nl-heading"
                  type="text"
                  maxLength={120}
                  value={author.newsletterHeading}
                  onChange={(e) =>
                    setAuthor({ ...author, newsletterHeading: e.target.value })
                  }
                  className={inputClass}
                />
              </div>
              <div>
                <label htmlFor="nl-copy" className="block text-xs font-semibold mb-1.5">
                  Updates description
                </label>
                <textarea
                  id="nl-copy"
                  rows={2}
                  maxLength={240}
                  value={author.newsletterCopy}
                  onChange={(e) =>
                    setAuthor({ ...author, newsletterCopy: e.target.value })
                  }
                  className={textareaClass}
                />
              </div>
            </div>
          </div>

          <button
            type="submit"
            disabled={busy}
            className="h-10 px-6 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
          >
            Save author settings
          </button>
        </form>
      )}

      {confirmDeletePostId && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Delete article?</h3>
            <p className="text-sm text-muted-foreground">
              This will permanently remove the article from Firestore.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeletePostId(null)}
                className="h-9 px-4 border border-[var(--border)] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busy}
                onClick={() => handleConfirmDeletePost(confirmDeletePostId)}
                className="h-9 px-4 bg-[var(--destructive)] text-white text-xs font-semibold"
              >
                Delete
              </button>
            </div>
          </div>
        </div>
      )}
    </div>
  );
}
