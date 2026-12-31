import { useEffect, useMemo, useRef, useState } from 'react';
import { createPortal } from 'react-dom';
import { ArrowUpRight, Check, ChevronDown, ChevronRight, Clock, Search, X } from 'lucide-react';
import { SeoHead } from '../components/SeoHead';
import { useHeaderSlot } from '../components/SiteLayout';
import {
  DEFAULT_AUTHOR_PROFILE,
  INSIGHTS_HERO,
  INTERNAL_SERVICE_LINKS,
  SITE_BRAND,
  type BlogAuthorProfile,
  type BlogCategory,
  type BlogPost,
} from '../data/blogConfig';
import { fetchAuthoritativeNowMs } from '../lib/availability';
import { buildBlogCollectionJsonLd, formatEditorialDate } from '../lib/blog';
import {
  fetchBlogAuthorSettings,
  listBlogCategories,
  listPublicBlogPosts,
} from '../lib/blogStore';

const PAGE_SIZE = 6;

interface InsightsPageProps {
  onNavigate: (path: string) => void;
}

function ArticleCard({
  post,
  onNavigate,
  wide = false,
}: {
  post: BlogPost;
  onNavigate: (path: string) => void;
  wide?: boolean;
}) {
  const href = `/insights/${post.slug}/`;
  const pubDate = formatEditorialDate(post.publishedAt || post.scheduledFor);

  return (
    <article
      data-edge-shine
      className={`group flex flex-col border border-[var(--border)] bg-[var(--card)] transition-colors duration-200 overflow-hidden ${
        wide ? 'lg:col-span-2 lg:grid lg:grid-cols-[1.15fr_1fr]' : ''
      }`}
    >
      <span className="edge-shine-ring" aria-hidden="true" />
      <a
        href={href}
        onClick={(e) => {
          e.preventDefault();
          onNavigate(href);
        }}
        className={`block relative overflow-hidden bg-[var(--surface-band)] ${
          wide ? 'aspect-[16/10] lg:aspect-auto lg:h-full' : 'aspect-[16/10]'
        }`}
      >
        {post.featuredImage ? (
          <img
            src={post.featuredImage}
            alt={post.featuredImageAlt || post.title}
            loading="lazy"
            decoding="async"
            referrerPolicy="no-referrer"
            className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.03]"
          />
        ) : (
          <div className="w-full h-full flex items-center justify-center p-6 text-center bg-[var(--surface-band)]">
            <span className="font-display font-extrabold text-2xl tracking-tight text-[var(--foreground)]/20">
              {SITE_BRAND}
            </span>
          </div>
        )}
      </a>

      <div className="flex flex-col flex-1 p-6 sm:p-7">
        <div className="flex flex-wrap items-center gap-x-3 gap-y-1 text-[11px] font-bold uppercase tracking-[0.12em] text-primary mb-3">
          <span>{post.categoryName || 'Video Editing'}</span>
          {post.isSample && (
            <span className="text-muted-foreground font-semibold">· Sample</span>
          )}
        </div>

        <h3
          className={`font-display font-bold tracking-tight leading-[1.2] text-[var(--foreground)] group-hover:text-primary transition-colors mb-3 ${
            wide ? 'text-2xl sm:text-3xl' : 'text-xl sm:text-[1.32rem]'
          }`}
        >
          <a
            href={href}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(href);
            }}
          >
            {post.title}
          </a>
        </h3>

        <p className="text-sm leading-relaxed text-muted-foreground mb-6 line-clamp-3">
          {post.excerpt}
        </p>

        <div className="mt-auto pt-4 border-t border-[var(--border)] flex items-center justify-between gap-4 text-xs text-muted-foreground">
          <div className="flex flex-wrap items-center gap-x-3 gap-y-1">
            {pubDate && <time dateTime={post.publishedAt || post.scheduledFor}>{pubDate}</time>}
            <span aria-hidden="true">·</span>
            <span className="inline-flex items-center gap-1 tabular-nums">
              <Clock className="w-3.5 h-3.5" aria-hidden="true" />
              {post.readingTimeMinutes} min read
            </span>
          </div>
          <a
            href={href}
            onClick={(e) => {
              e.preventDefault();
              onNavigate(href);
            }}
            aria-label={`Read ${post.title}`}
            className="inline-flex items-center gap-1 text-xs font-semibold text-[var(--foreground)] group-hover:text-primary transition-colors shrink-0"
          >
            Read
            <ArrowUpRight className="w-3.5 h-3.5 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" aria-hidden="true" />
          </a>
        </div>
      </div>
    </article>
  );
}

export function InsightsPage({ onNavigate }: InsightsPageProps) {
  const headerSlot = useHeaderSlot();
  const [posts, setPosts] = useState<BlogPost[]>([]);
  const [categories, setCategories] = useState<BlogCategory[]>([]);
  const [author, setAuthor] = useState<BlogAuthorProfile>(DEFAULT_AUTHOR_PROFILE);
  const [usingSamples, setUsingSamples] = useState(false);
  const [loading, setLoading] = useState(true);
  const [selectedCategory, setSelectedCategory] = useState<string>(() => {
    const params = new URLSearchParams(window.location.search);
    return params.get('category') || 'all';
  });
  const [searchTerm, setSearchTerm] = useState('');
  const [visibleCount, setVisibleCount] = useState(PAGE_SIZE);
  const [categoryMenuOpen, setCategoryMenuOpen] = useState(false);
  const [videoEditingExpanded, setVideoEditingExpanded] = useState(false);
  const categoryMenuRef = useRef<HTMLDivElement | null>(null);

  useEffect(() => {
    if (!categoryMenuOpen) {
      setVideoEditingExpanded(false);
      return;
    }
    const handlePointerDown = (event: MouseEvent) => {
      if (
        categoryMenuRef.current &&
        !categoryMenuRef.current.contains(event.target as Node)
      ) {
        setCategoryMenuOpen(false);
      }
    };
    const handleKeyDown = (event: KeyboardEvent) => {
      if (event.key === 'Escape') {
        setCategoryMenuOpen(false);
      }
    };
    document.addEventListener('mousedown', handlePointerDown);
    document.addEventListener('keydown', handleKeyDown);
    return () => {
      document.removeEventListener('mousedown', handlePointerDown);
      document.removeEventListener('keydown', handleKeyDown);
    };
  }, [categoryMenuOpen]);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAuthoritativeNowMs()
      .then((clock) =>
        Promise.all([
          listPublicBlogPosts(clock.nowMs),
          listBlogCategories(),
          fetchBlogAuthorSettings(),
        ]),
      )
      .then(([postResult, cats, authorData]) => {
        if (!active) return;
        setPosts(postResult.posts);
        setUsingSamples(postResult.usingStarterSamples);
        setCategories(cats);
        setAuthor(authorData);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, []);

  const jsonLd = useMemo(
    () => buildBlogCollectionJsonLd(window.location.origin),
    [],
  );

  const VIDEO_EDITING_SUB_SLUGS = ['long-form-video', 'short-form-video'] as const;

  const menuCategories = useMemo(() => {
    const normalized: BlogCategory[] = [];
    const seen = new Set<string>();

    const pushUnique = (cat: BlogCategory) => {
      if (seen.has(cat.slug)) return;
      seen.add(cat.slug);
      normalized.push(cat);
    };

    for (const cat of categories) {
      if (cat.slug === 'storytelling-sound-design') {
        pushUnique({
          id: 'storytelling',
          name: 'Storytelling',
          slug: 'storytelling',
          description: 'Narrative structure, emotional beats, pacing, and viewer engagement.',
          sortOrder: cat.sortOrder,
        });
        pushUnique({
          id: 'sound-design',
          name: 'Sound Design',
          slug: 'sound-design',
          description: 'Music timing, dialogue polish, room tone, and subtle audio layering.',
          sortOrder: cat.sortOrder + 0.1,
        });
      } else {
        pushUnique(cat);
      }
    }

    const findOrDefault = (slug: string, fallback: BlogCategory): BlogCategory => {
      const existing = normalized.find((c) => c.slug === slug);
      return existing ?? fallback;
    };

    const videoEditingCat = findOrDefault('video-editing', {
      id: 'video-editing',
      name: 'Video Editing',
      slug: 'video-editing',
      description: 'Core craft, workflow habits, and practical post-production thinking.',
      sortOrder: 0,
    });

    const subCategories: BlogCategory[] = [
      {
        ...findOrDefault('long-form-video', {
          id: 'long-form-video',
          name: 'Long-Form',
          slug: 'long-form-video',
          description: 'Structure, pacing, and narrative clarity for YouTube and interviews.',
          sortOrder: 1,
        }),
        name: 'Long-Form',
      },
      {
        ...findOrDefault('short-form-video', {
          id: 'short-form-video',
          name: 'Short-Form',
          slug: 'short-form-video',
          description: 'Reels, Shorts, and TikTok edits designed to hook without gimmicks.',
          sortOrder: 2,
        }),
        name: 'Short-Form',
      },
    ];

    const otherCategories = normalized.filter(
      (c) =>
        c.slug !== 'video-editing' &&
        c.slug !== 'long-form-video' &&
        c.slug !== 'short-form-video',
    );

    return { videoEditingCat, subCategories, otherCategories };
  }, [categories]);

  const matchesSelectedCategory = (post: BlogPost, selected: string): boolean => {
    if (selected === 'all') return true;
    if (selected === 'video-editing') {
      return (
        post.categorySlug === 'video-editing' ||
        post.categorySlug === 'long-form-video' ||
        post.categorySlug === 'short-form-video'
      );
    }
    if (selected === 'sound-design') {
      return (
        post.categorySlug === 'sound-design' ||
        post.categorySlug === 'storytelling-sound-design'
      );
    }
    return post.categorySlug === selected;
  };

  const featuredPost = useMemo(() => {
    if (selectedCategory !== 'all' || searchTerm.trim()) return null;
    return posts.find((p) => p.featured) ?? posts[0] ?? null;
  }, [posts, selectedCategory, searchTerm]);

  const filteredPosts = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return posts.filter((post) => {
      if (featuredPost && post.id === featuredPost.id) return false;
      if (!matchesSelectedCategory(post, selectedCategory)) return false;
      if (!q) return true;
      return (
        post.title.toLowerCase().includes(q) ||
        post.excerpt.toLowerCase().includes(q) ||
        post.categoryName.toLowerCase().includes(q)
      );
    });
  }, [posts, featuredPost, selectedCategory, searchTerm]);

  const visiblePosts = filteredPosts.slice(0, visibleCount);
  const hasMore = filteredPosts.length > visibleCount;

  const categoryCounts = useMemo(() => {
    const map = new Map<string, number>();
    for (const p of posts) {
      map.set(p.categorySlug, (map.get(p.categorySlug) ?? 0) + 1);
      if (p.categorySlug === 'storytelling-sound-design') {
        map.set('sound-design', (map.get('sound-design') ?? 0) + 1);
      }
      if (
        p.categorySlug === 'long-form-video' ||
        p.categorySlug === 'short-form-video'
      ) {
        map.set('video-editing', (map.get('video-editing') ?? 0) + 1);
      }
    }
    return map;
  }, [posts]);

  const handleSelectCategory = (slug: string) => {
    setSelectedCategory(slug);
    setVisibleCount(PAGE_SIZE);
    setCategoryMenuOpen(false);
    const nextUrl = slug === 'all' ? '/insights/' : `/insights/?category=${encodeURIComponent(slug)}`;
    window.history.replaceState({}, '', nextUrl);
  };

  const activeCategoryLabel = (() => {
    if (selectedCategory === 'all') return `All categories (${posts.length})`;
    if (VIDEO_EDITING_SUB_SLUGS.includes(selectedCategory as (typeof VIDEO_EDITING_SUB_SLUGS)[number])) {
      const sub = menuCategories.subCategories.find((c) => c.slug === selectedCategory);
      return `Video Editing / ${sub?.name ?? selectedCategory} (${categoryCounts.get(selectedCategory) ?? 0})`;
    }
    if (selectedCategory === 'video-editing') {
      return `${menuCategories.videoEditingCat.name} (${categoryCounts.get('video-editing') ?? 0})`;
    }
    const found = menuCategories.otherCategories.find((c) => c.slug === selectedCategory);
    return `${found?.name ?? selectedCategory} (${categoryCounts.get(selectedCategory) ?? 0})`;
  })();

  const filterControls = (
    <div className="w-full lg:w-auto flex flex-col sm:flex-row items-stretch sm:items-center gap-2.5">
      {/* Search bar (left) */}
      <div className="w-full sm:flex-1 lg:flex-none lg:w-64 xl:w-72 relative">
        <Search
          className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2 pointer-events-none"
          aria-hidden="true"
        />
        <input
          type="search"
          value={searchTerm}
          onChange={(e) => {
            setSearchTerm(e.target.value);
            setVisibleCount(PAGE_SIZE);
          }}
          placeholder="Search insights..."
          aria-label="Search articles"
          className="w-full h-10 pl-9 pr-9 bg-[var(--card)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder:text-muted-foreground focus:border-primary focus:outline-none"
        />
        {searchTerm && (
          <button
            type="button"
            onClick={() => setSearchTerm('')}
            aria-label="Clear search"
            className="absolute right-2.5 top-1/2 -translate-y-1/2 text-muted-foreground hover:text-[var(--foreground)]"
          >
            <X className="w-4 h-4" />
          </button>
        )}
      </div>

      {/* Category dropdown (right) */}
      <div ref={categoryMenuRef} className="relative w-full sm:w-56 shrink-0">
        <button
          type="button"
          aria-haspopup="listbox"
          aria-expanded={categoryMenuOpen}
          aria-label="Filter articles by category"
          onClick={() => setCategoryMenuOpen((open) => !open)}
          className={`w-full h-10 px-3.5 bg-[var(--card)] border text-sm font-medium flex items-center justify-between gap-2.5 transition-colors ${
            categoryMenuOpen || selectedCategory !== 'all'
              ? 'border-primary text-[var(--foreground)]'
              : 'border-[var(--border)] text-[var(--foreground)] hover:border-primary'
          }`}
        >
          <span className="truncate tabular-nums">{activeCategoryLabel}</span>
          <ChevronDown
            className={`w-4 h-4 shrink-0 text-muted-foreground transition-transform duration-200 ${
              categoryMenuOpen ? 'rotate-180 text-primary' : ''
            }`}
            aria-hidden="true"
          />
        </button>

        {categoryMenuOpen && (
          <div
            role="listbox"
            aria-label="Article categories"
            className="absolute left-0 right-0 sm:left-auto sm:w-68 top-[calc(100%+6px)] z-50 border border-[var(--border)] bg-[var(--card)] shadow-[0_18px_40px_oklch(0%_0_0_/_0.16)] dark:shadow-[0_20px_48px_oklch(0%_0_0_/_0.52)] max-h-96 overflow-y-auto py-1"
          >
            <button
              type="button"
              role="option"
              aria-selected={selectedCategory === 'all'}
              onClick={() => handleSelectCategory('all')}
              className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                selectedCategory === 'all'
                  ? 'bg-[var(--tint-band)] text-primary'
                  : 'hover:bg-[var(--secondary)] text-[var(--foreground)]'
              }`}
            >
              <span className="text-sm font-semibold">All categories</span>
              <span className="inline-flex items-center gap-2 text-xs text-muted-foreground tabular-nums shrink-0">
                {posts.length}
                {selectedCategory === 'all' && (
                  <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                )}
              </span>
            </button>

            <div className="my-1 border-t border-[var(--border)]" />

            {/* Video Editing parent — subcategories collapsed behind small arrow */}
            <div>
              <div
                className={`w-full flex items-stretch transition-colors ${
                  selectedCategory === 'video-editing'
                    ? 'bg-[var(--tint-band)] text-primary'
                    : 'hover:bg-[var(--secondary)] text-[var(--foreground)]'
                }`}
              >
                <button
                  type="button"
                  role="option"
                  aria-selected={selectedCategory === 'video-editing'}
                  onClick={() => handleSelectCategory('video-editing')}
                  className="flex-1 min-w-0 text-left pl-4 pr-2 py-2.5 flex items-center justify-between gap-3"
                >
                  <span className="text-sm font-semibold truncate">
                    {menuCategories.videoEditingCat.name}
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs text-muted-foreground tabular-nums shrink-0">
                    {categoryCounts.get('video-editing') ?? 0}
                    {selectedCategory === 'video-editing' && (
                      <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    )}
                  </span>
                </button>

                <button
                  type="button"
                  aria-expanded={videoEditingExpanded}
                  aria-label={
                    videoEditingExpanded
                      ? 'Collapse Video Editing subcategories'
                      : 'Expand Video Editing subcategories'
                  }
                  onClick={(e) => {
                    e.stopPropagation();
                    setVideoEditingExpanded((open) => !open);
                  }}
                  className="w-10 shrink-0 flex items-center justify-center text-muted-foreground hover:text-primary transition-colors border-l border-transparent hover:border-[var(--border)]"
                >
                  <ChevronRight
                    className={`w-3.5 h-3.5 transition-transform duration-200 ${
                      videoEditingExpanded ? 'rotate-90 text-primary' : ''
                    }`}
                    aria-hidden="true"
                  />
                </button>
              </div>

              {videoEditingExpanded && (
                <div className="ml-5 pl-3 border-l border-[var(--border)] my-1 space-y-0.5">
                  {menuCategories.subCategories.map((sub) => {
                    const active = selectedCategory === sub.slug;
                    const count = categoryCounts.get(sub.slug) ?? 0;
                    return (
                      <button
                        key={sub.id}
                        type="button"
                        role="option"
                        aria-selected={active}
                        onClick={() => handleSelectCategory(sub.slug)}
                        className={`w-full text-left px-3 py-2 flex items-center justify-between gap-3 transition-colors ${
                          active
                            ? 'bg-[var(--tint-band)] text-primary'
                            : 'hover:bg-[var(--secondary)] text-[var(--foreground)]'
                        }`}
                      >
                        <span className="text-[13px] font-medium truncate">
                          {sub.name}
                        </span>
                        <span className="inline-flex items-center gap-2 text-xs text-muted-foreground tabular-nums shrink-0">
                          {count}
                          {active && (
                            <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                          )}
                        </span>
                      </button>
                    );
                  })}
                </div>
              )}
            </div>

            {menuCategories.otherCategories.map((cat) => {
              const active = selectedCategory === cat.slug;
              const count = categoryCounts.get(cat.slug) ?? 0;
              return (
                <button
                  key={cat.id}
                  type="button"
                  role="option"
                  aria-selected={active}
                  onClick={() => handleSelectCategory(cat.slug)}
                  className={`w-full text-left px-4 py-2.5 flex items-center justify-between gap-3 transition-colors ${
                    active
                      ? 'bg-[var(--tint-band)] text-primary'
                      : 'hover:bg-[var(--secondary)] text-[var(--foreground)]'
                  }`}
                >
                  <span className="text-sm font-semibold truncate">
                    {cat.name}
                  </span>
                  <span className="inline-flex items-center gap-2 text-xs text-muted-foreground tabular-nums shrink-0">
                    {count}
                    {active && (
                      <Check className="w-3.5 h-3.5 text-primary" aria-hidden="true" />
                    )}
                  </span>
                </button>
              );
            })}
          </div>
        )}
      </div>
    </div>
  );

  return (
    <>
      {headerSlot && createPortal(filterControls, headerSlot)}
      <SeoHead
        title={`Insights — Video Editing & Storytelling | ${SITE_BRAND}`}
        description="Thoughts, techniques, creative processes, and insights into the art of video editing and visual storytelling by Aqeel Ahmad."
        canonical={`${window.location.origin}/insights/`}
        ogType="website"
        ogImage={posts[0]?.featuredImage || '/assets/insights/pacing-editorial.jpg'}
        jsonLd={jsonLd}
      />

      <h1 className="sr-only">
        {INSIGHTS_HERO.heading}. {INSIGHTS_HERO.subtitle}
      </h1>

      {/* Featured Article */}
      {!loading && featuredPost && (
        <section className="band-surface pt-10 sm:pt-14 pb-16 sm:pb-20">
          <div className="page-width">
            <div className="flex items-center justify-between gap-4 mb-8">
              <span className="eyebrow">Featured insight</span>
              <span className="text-xs font-semibold text-muted-foreground uppercase tracking-[0.12em]">
                {featuredPost.categoryName}
              </span>
            </div>

            <article
              data-edge-shine
              className="group grid grid-cols-1 lg:grid-cols-[1.2fr_1fr] border border-[var(--border)] bg-[var(--card)] transition-colors overflow-hidden"
            >
              <span className="edge-shine-ring" aria-hidden="true" />
              <a
                href={`/insights/${featuredPost.slug}/`}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(`/insights/${featuredPost.slug}/`);
                }}
                className="block aspect-[16/10] lg:aspect-auto overflow-hidden bg-[var(--surface-band)]"
              >
                {featuredPost.featuredImage && (
                  <img
                    src={featuredPost.featuredImage}
                    alt={featuredPost.featuredImageAlt || featuredPost.title}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover transition-transform duration-700 ease-out group-hover:scale-[1.03]"
                  />
                )}
              </a>

              <div className="p-7 sm:p-10 lg:p-12 flex flex-col justify-center">
                <div className="flex flex-wrap items-center gap-3 text-[11px] font-bold uppercase tracking-[0.14em] text-primary mb-4">
                  <span>{featuredPost.categoryName}</span>
                  {featuredPost.isSample && (
                    <span className="text-muted-foreground">· Sample</span>
                  )}
                </div>

                <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight leading-[1.1] mb-4 group-hover:text-primary transition-colors">
                  <a
                    href={`/insights/${featuredPost.slug}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/insights/${featuredPost.slug}/`);
                    }}
                  >
                    {featuredPost.title}
                  </a>
                </h2>

                <p className="text-[15px] sm:text-base leading-relaxed text-muted-foreground mb-7">
                  {featuredPost.excerpt}
                </p>

                <div className="flex flex-wrap items-center justify-between gap-4 pt-5 border-t border-[var(--border)]">
                  <div className="text-xs text-muted-foreground flex items-center gap-3">
                    <span>{featuredPost.authorName}</span>
                    <span aria-hidden="true">·</span>
                    <span className="tabular-nums">
                      {featuredPost.readingTimeMinutes} min read
                    </span>
                  </div>

                  <a
                    href={`/insights/${featuredPost.slug}/`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/insights/${featuredPost.slug}/`);
                    }}
                    className="inline-flex items-center gap-1.5 h-10 px-5 bg-primary text-primary-foreground text-xs font-semibold hover:opacity-90 transition-opacity"
                  >
                    Read article
                    <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                  </a>
                </div>
              </div>
            </article>
          </div>
        </section>
      )}

      {/* Search, Filters & Bento Grid */}
      <section className="section-space band-canvas">
        <div className="page-width space-y-10">
          <div className="flex flex-col lg:flex-row lg:items-end justify-between gap-6">
            <div>
              <span className="eyebrow mb-3">Latest articles</span>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight">
                Editorial archive<span className="text-primary">.</span>
              </h2>
            </div>

            {!headerSlot && filterControls}
          </div>

          {loading ? (
            <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
              {[0, 1, 2].map((i) => (
                <div
                  key={i}
                  className="h-96 border border-[var(--border)] bg-[var(--surface-band)] animate-pulse"
                />
              ))}
            </div>
          ) : visiblePosts.length > 0 ? (
            <>
              <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
                {visiblePosts.map((post, idx) => (
                  <ArticleCard
                    key={post.id}
                    post={post}
                    onNavigate={onNavigate}
                    wide={visiblePosts.length >= 4 && idx === 0}
                  />
                ))}
              </div>

              {hasMore && (
                <div className="flex justify-center pt-4">
                  <button
                    type="button"
                    onClick={() => setVisibleCount((prev) => prev + PAGE_SIZE)}
                    className="inline-flex items-center gap-2 h-11 px-7 border border-[var(--border)] bg-[var(--card)] text-xs font-bold uppercase tracking-[0.12em] hover:border-primary hover:text-primary transition-colors"
                  >
                    Load more articles
                  </button>
                </div>
              )}
            </>
          ) : (
            <div className="border border-[var(--border)] bg-[var(--card)] p-12 text-center space-y-4">
              <h3 className="font-display font-bold text-xl">
                No matching articles yet
              </h3>
              <p className="text-sm text-muted-foreground max-w-md mx-auto">
                Try clearing your search or choosing another topic to browse all published insights.
              </p>
              <button
                type="button"
                onClick={() => {
                  setSearchTerm('');
                  handleSelectCategory('all');
                }}
                className="h-10 px-5 bg-primary text-primary-foreground text-xs font-semibold"
              >
                Reset filters
              </button>
            </div>
          )}
        </div>
      </section>

      {/* Future-Ready Newsletter Slot (controlled from Studio Admin) */}
      {author.newsletterEnabled && (
        <section className="section-space band-canvas">
          <div className="page-width">
            <div className="border border-[var(--border)] bg-[var(--card)] p-8 sm:p-12 flex flex-col md:flex-row md:items-center justify-between gap-6">
              <div className="max-w-xl">
                <span className="eyebrow mb-2">Updates</span>
                <h2 className="font-display font-bold text-2xl sm:text-3xl mb-2">
                  {author.newsletterHeading || 'New notes from the timeline'}
                </h2>
                <p className="text-sm text-muted-foreground">
                  {author.newsletterCopy}
                </p>
              </div>
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/contact');
                }}
                className="inline-flex items-center gap-2 h-11 px-6 bg-primary text-primary-foreground text-xs font-semibold shrink-0"
              >
                Get in touch
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      )}

      {/* Internal Portfolio & Services Links */}
      <section className="section-space band-tint">
        <div className="page-width">
          <div className="flex flex-col md:flex-row md:items-end justify-between gap-4 mb-10">
            <div>
              <span className="eyebrow mb-3">From theory to timeline</span>
              <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight">
                See the craft in action<span className="text-primary">.</span>
              </h2>
            </div>
            <a
              href="/contact"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/contact');
              }}
              className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
            >
              Start a project
              <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
            </a>
          </div>

          <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
            {INTERNAL_SERVICE_LINKS.slice(0, 3).map((item) => (
              <a
                key={item.key}
                href={item.href}
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate(item.href);
                }}
                className="group p-6 border border-[var(--border)] bg-[var(--card)] hover:border-primary transition-colors flex flex-col justify-between gap-6"
              >
                <div>
                  <h3 className="font-display font-bold text-lg mb-2 group-hover:text-primary transition-colors">
                    {item.label}
                  </h3>
                  <p className="text-sm text-muted-foreground leading-relaxed">
                    {item.description}
                  </p>
                </div>
                <span className="inline-flex items-center gap-1.5 text-xs font-semibold text-primary">
                  Explore
                  <ArrowUpRight className="w-3.5 h-3.5" aria-hidden="true" />
                </span>
              </a>
            ))}
          </div>
        </div>
      </section>
    </>
  );
}
