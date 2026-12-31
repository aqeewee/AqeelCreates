import { useEffect, useMemo, useState } from 'react';
import { ArrowLeft, ArrowUpRight, Clock, Download, ExternalLink } from 'lucide-react';
import { ArticleBody } from '../components/ArticleBody';
import { InsightsShareBar } from '../components/InsightsShareBar';
import { SeoHead } from '../components/SeoHead';
import {
  ARTICLE_FORMATS,
  DEFAULT_AUTHOR_PROFILE,
  INTERNAL_SERVICE_LINKS,
  SITE_BRAND,
  type BlogAuthorProfile,
  type BlogPost,
} from '../data/blogConfig';
import { PROJECTS } from '../data/portfolio';
import { fetchAuthoritativeNowMs } from '../lib/availability';
import {
  buildArticleJsonLd,
  formatEditorialDate,
  isSafeHttpUrl,
  parseArticleBlocks,
  parseVideoEmbedUrl,
} from '../lib/blog';
import {
  fetchBlogAuthorSettings,
  fetchPublicBlogPostBySlug,
  listPublicBlogPosts,
} from '../lib/blogStore';

interface InsightArticlePageProps {
  slug: string;
  onNavigate: (path: string) => void;
}

export function InsightArticlePage({
  slug,
  onNavigate,
}: InsightArticlePageProps) {
  const [post, setPost] = useState<BlogPost | null>(null);
  const [allPosts, setAllPosts] = useState<BlogPost[]>([]);
  const [author, setAuthor] = useState<BlogAuthorProfile>(DEFAULT_AUTHOR_PROFILE);
  const [loading, setLoading] = useState(true);

  useEffect(() => {
    let active = true;
    setLoading(true);
    fetchAuthoritativeNowMs()
      .then((clock) =>
        Promise.all([
          fetchPublicBlogPostBySlug(slug, clock.nowMs),
          listPublicBlogPosts(clock.nowMs),
          fetchBlogAuthorSettings(),
        ]),
      )
      .then(([result, listResult, authorData]) => {
        if (!active) return;
        setPost(result.post);
        setAllPosts(listResult.posts);
        setAuthor(authorData);
      })
      .finally(() => {
        if (active) setLoading(false);
      });
    return () => {
      active = false;
    };
  }, [slug]);

  const parsed = useMemo(
    () => parseArticleBlocks(post?.content || ''),
    [post?.content],
  );

  const embedUrl = useMemo(
    () => (post?.videoEmbedUrl ? parseVideoEmbedUrl(post.videoEmbedUrl) : null),
    [post?.videoEmbedUrl],
  );

  const relatedPosts = useMemo(() => {
    if (!post) return [];
    const others = allPosts.filter((p) => p.slug !== post.slug);
    const chosen: BlogPost[] = [];
    for (const s of post.relatedSlugs) {
      const found = others.find((p) => p.slug === s);
      if (found && !chosen.some((c) => c.slug === found.slug)) {
        chosen.push(found);
      }
    }
    for (const p of others) {
      if (chosen.length >= 3) break;
      if (p.categorySlug === post.categorySlug && !chosen.some((c) => c.slug === p.slug)) {
        chosen.push(p);
      }
    }
    for (const p of others) {
      if (chosen.length >= 3) break;
      if (!chosen.some((c) => c.slug === p.slug)) {
        chosen.push(p);
      }
    }
    return chosen.slice(0, 3);
  }, [allPosts, post]);

  const linkedProjects = useMemo(() => {
    if (!post) return [];
    const matched = post.portfolioSlugs
      .map((s) => PROJECTS.find((p) => p.slug === s))
      .filter((p): p is NonNullable<typeof p> => Boolean(p));
    return matched.length > 0 ? matched.slice(0, 2) : PROJECTS.slice(0, 2);
  }, [post]);

  const linkedServices = useMemo(() => {
    if (!post) return INTERNAL_SERVICE_LINKS.slice(0, 3);
    const matched = INTERNAL_SERVICE_LINKS.filter((s) =>
      post.serviceKeys.includes(s.key),
    );
    return matched.length > 0 ? matched.slice(0, 3) : INTERNAL_SERVICE_LINKS.slice(0, 3);
  }, [post]);

  const canonicalUrl = useMemo(() => {
    if (!post) return '';
    return post.canonicalUrl && isSafeHttpUrl(post.canonicalUrl)
      ? post.canonicalUrl
      : `${window.location.origin}/insights/${post.slug}/`;
  }, [post]);

  const jsonLd = useMemo(
    () => (post ? buildArticleJsonLd(post, author, window.location.origin) : undefined),
    [post, author],
  );

  if (loading) {
    return (
      <section className="section-space band-canvas">
        <div className="page-width max-w-4xl mx-auto space-y-6">
          <div className="h-6 w-32 bg-[var(--surface-band)] animate-pulse" />
          <div className="h-14 w-3/4 bg-[var(--surface-band)] animate-pulse" />
          <div className="h-80 w-full bg-[var(--surface-band)] animate-pulse" />
        </div>
      </section>
    );
  }

  if (!post) {
    return (
      <>
        <SeoHead
          title={`Article not found | ${SITE_BRAND}`}
          description="The requested article could not be found or is no longer published."
          robots="noindex, nofollow"
        />
        <section className="page-width py-24 sm:py-32 text-center flex flex-col items-center">
          <span className="eyebrow mb-4">404 · Not found</span>
          <h1 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight mb-4">
            Article unavailable<span className="text-primary">.</span>
          </h1>
          <p className="text-sm sm:text-base text-muted-foreground max-w-md mb-8">
            This insight may have been moved, unpublished, or the link might be mistyped.
          </p>
          <a
            href="/insights/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/insights/');
            }}
            className="inline-flex items-center gap-2 h-11 px-6 bg-primary text-primary-foreground text-xs font-semibold"
          >
            <ArrowLeft className="w-4 h-4" aria-hidden="true" />
            Browse all insights
          </a>
        </section>
      </>
    );
  }

  const formatLabel =
    ARTICLE_FORMATS.find((f) => f.value === post.format)?.label ?? 'Article';
  const publishedDate = formatEditorialDate(post.publishedAt || post.scheduledFor);
  const updatedIso = post.updatedAtMs
    ? new Date(post.updatedAtMs).toISOString()
    : post.publishedAt || '';
  const updatedDate = formatEditorialDate(updatedIso);
  const showUpdated = Boolean(
    updatedDate && publishedDate && updatedDate !== publishedDate,
  );

  return (
    <>
      <SeoHead
        title={post.seoTitle || `${post.title} | ${SITE_BRAND}`}
        description={post.seoDescription || post.excerpt}
        canonical={canonicalUrl}
        ogTitle={post.ogTitle || post.seoTitle || post.title}
        ogDescription={post.ogDescription || post.seoDescription || post.excerpt}
        ogImage={post.ogImage || post.featuredImage}
        ogType="article"
        publishedTime={post.publishedAt || post.scheduledFor}
        modifiedTime={updatedIso}
        authorName={post.authorName || author.name}
        jsonLd={jsonLd}
      />

      <article>
        {/* Article Header */}
        <header className="band-canvas pt-10 sm:pt-16 pb-12 sm:pb-16">
          <div className="page-width max-w-5xl mx-auto">
            <nav aria-label="Breadcrumb" className="mb-8">
              <ol className="flex flex-wrap items-center gap-2 text-xs text-muted-foreground">
                <li>
                  <a
                    href="/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/');
                    }}
                    className="hover:text-primary transition-colors"
                  >
                    Home
                  </a>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <a
                    href="/insights/"
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate('/insights/');
                    }}
                    className="hover:text-primary transition-colors"
                  >
                    Insights
                  </a>
                </li>
                <li aria-hidden="true">/</li>
                <li>
                  <a
                    href={`/insights/?category=${encodeURIComponent(post.categorySlug)}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/insights/?category=${encodeURIComponent(post.categorySlug)}`);
                    }}
                    className="hover:text-primary transition-colors"
                  >
                    {post.categoryName}
                  </a>
                </li>
              </ol>
            </nav>

            <div className="max-w-4xl">
              <div className="flex flex-wrap items-center gap-x-3 gap-y-1.5 text-[11px] font-bold uppercase tracking-[0.14em] text-primary mb-5">
                <span>{post.categoryName}</span>
                <span className="text-muted-foreground" aria-hidden="true">·</span>
                <span className="text-muted-foreground">{formatLabel}</span>
                {post.isSample && (
                  <>
                    <span className="text-muted-foreground" aria-hidden="true">·</span>
                    <span className="text-muted-foreground">Sample Article</span>
                  </>
                )}
              </div>

              <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-[3.6rem] tracking-tight leading-[1.06] mb-5">
                {post.title}
              </h1>

              <p className="text-lg sm:text-xl leading-relaxed text-muted-foreground mb-8 max-w-3xl">
                {post.excerpt}
              </p>

              <div className="flex flex-wrap items-center justify-between gap-4 py-5 border-t border-b border-[var(--border)] text-xs text-muted-foreground">
                <div className="flex flex-wrap items-center gap-x-4 gap-y-1.5">
                  <span className="font-semibold text-[var(--foreground)]">
                    By {post.authorName || author.name}
                  </span>
                  {publishedDate && (
                    <time dateTime={post.publishedAt || post.scheduledFor}>
                      Published {publishedDate}
                    </time>
                  )}
                  {showUpdated && (
                    <time dateTime={updatedIso}>Updated {updatedDate}</time>
                  )}
                  <span className="inline-flex items-center gap-1 tabular-nums">
                    <Clock className="w-3.5 h-3.5" aria-hidden="true" />
                    {post.readingTimeMinutes} min read
                  </span>
                </div>

                <InsightsShareBar url={canonicalUrl} title={post.title} />
              </div>
            </div>

            {post.featuredImage && (
              <figure className="mt-10 sm:mt-12">
                <div
                  data-edge-shine
                  className="aspect-[16/9] border border-[var(--border)] bg-[var(--surface-band)] overflow-hidden"
                >
                  <span className="edge-shine-ring" aria-hidden="true" />
                  <img
                    src={post.featuredImage}
                    alt={post.featuredImageAlt || post.title}
                    loading="eager"
                    decoding="async"
                    referrerPolicy="no-referrer"
                    className="w-full h-full object-cover"
                  />
                </div>
                {post.featuredImageAlt && (
                  <figcaption className="mt-3 text-xs text-muted-foreground">
                    {post.featuredImageAlt}
                  </figcaption>
                )}
              </figure>
            )}
          </div>
        </header>

        {/* Body + Sticky TOC */}
        <section className="section-space band-surface">
          <div
            className={`page-width max-w-5xl mx-auto grid grid-cols-1 gap-10 lg:gap-14 ${
              parsed.toc.length >= 2 ? 'lg:grid-cols-[240px_1fr]' : 'max-w-3xl'
            }`}
          >
            {parsed.toc.length >= 2 && (
              <aside className="lg:sticky lg:top-28 lg:self-start border-b lg:border-b-0 lg:border-r border-[var(--border)] pb-6 lg:pb-0 lg:pr-8">
                <h2 className="eyebrow mb-4">On this page</h2>
                <nav aria-label="Table of contents">
                  <ul className="space-y-2.5 text-sm">
                    {parsed.toc.map((item) => (
                      <li
                        key={item.id}
                        className={item.level === 3 ? 'pl-4 text-xs' : ''}
                      >
                        <a
                          href={`#${item.id}`}
                          className="text-muted-foreground hover:text-primary transition-colors leading-snug block"
                        >
                          {item.text}
                        </a>
                      </li>
                    ))}
                  </ul>
                </nav>
              </aside>
            )}

            <div className="min-w-0 max-w-[72ch] space-y-10">
              <ArticleBody blocks={parsed.blocks} onNavigate={onNavigate} />

              {embedUrl && (
                <div className="space-y-2">
                  <div className="aspect-video w-full border border-[var(--border)] bg-black overflow-hidden">
                    <iframe
                      src={embedUrl}
                      title={`${post.title} video embed`}
                      loading="lazy"
                      allow="accelerometer; autoplay; clipboard-write; encrypted-media; gyroscope; picture-in-picture"
                      allowFullScreen
                      className="w-full h-full border-0"
                    />
                  </div>
                </div>
              )}

              {post.resourceUrl && isSafeHttpUrl(post.resourceUrl) && (
                <div className="border border-primary/40 bg-[var(--tint-band)] p-6 flex flex-col sm:flex-row sm:items-center justify-between gap-4">
                  <div>
                    <span className="eyebrow text-primary mb-1">
                      Downloadable resource
                    </span>
                    <p className="text-sm font-semibold text-[var(--foreground)]">
                      {post.resourceLabel || 'Open companion resource'}
                    </p>
                  </div>
                  <a
                    href={post.resourceUrl}
                    target="_blank"
                    rel="noopener noreferrer"
                    className="inline-flex items-center gap-2 h-10 px-5 bg-primary text-primary-foreground text-xs font-semibold shrink-0"
                  >
                    <Download className="w-3.5 h-3.5" aria-hidden="true" />
                    Open resource
                    <ExternalLink className="w-3 h-3" aria-hidden="true" />
                  </a>
                </div>
              )}

              {/* Share bottom bar */}
              <div className="pt-8 border-t border-[var(--border)] flex flex-wrap items-center justify-between gap-4">
                <a
                  href="/insights/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/insights/');
                  }}
                  className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
                >
                  <ArrowLeft className="w-3.5 h-3.5" aria-hidden="true" />
                  Back to Insights
                </a>
                <InsightsShareBar url={canonicalUrl} title={post.title} />
              </div>

              {/* Author Biography */}
              <section
                aria-label="About the author"
                className="border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 flex flex-col sm:flex-row gap-5 items-start"
              >
                <div className="w-14 h-14 shrink-0 border border-[var(--border)] bg-[var(--tint-band)] flex items-center justify-center overflow-hidden">
                  {author.avatarUrl ? (
                    <img
                      src={author.avatarUrl}
                      alt={author.name}
                      loading="lazy"
                      referrerPolicy="no-referrer"
                      className="w-full h-full object-cover"
                    />
                  ) : (
                    <span className="font-display font-extrabold text-lg text-primary">
                      {author.name
                        .split(' ')
                        .map((part) => part[0])
                        .join('')
                        .slice(0, 2)
                        .toUpperCase()}
                    </span>
                  )}
                </div>

                <div className="space-y-2">
                  <div className="flex flex-wrap items-baseline gap-x-2.5 gap-y-1">
                    <h2 className="font-display font-bold text-lg text-[var(--foreground)]">
                      {author.name}
                    </h2>
                    <span className="text-xs font-semibold text-primary">
                      {author.role} · {author.brand}
                    </span>
                  </div>
                  <p className="text-sm leading-relaxed text-muted-foreground">
                    {author.bio}
                  </p>
                  <div className="pt-1 flex flex-wrap gap-4 text-xs font-semibold">
                    <a
                      href="/about"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/about');
                      }}
                      className="text-primary hover:underline"
                    >
                      More about Aqeel
                    </a>
                    <a
                      href="/work"
                      onClick={(e) => {
                        e.preventDefault();
                        onNavigate('/work');
                      }}
                      className="text-muted-foreground hover:text-primary"
                    >
                      View portfolio
                    </a>
                  </div>
                </div>
              </section>
            </div>
          </div>
        </section>

        {/* Internal Links: Portfolio & Services */}
        <section className="section-space band-canvas">
          <div className="page-width max-w-5xl mx-auto grid grid-cols-1 md:grid-cols-2 gap-8">
            <div className="space-y-4">
              <span className="eyebrow">Relevant portfolio work</span>
              <div className="space-y-3">
                {linkedProjects.map((project) => (
                  <a
                    key={project.slug}
                    href={`/work/${project.slug}`}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(`/work/${project.slug}`);
                    }}
                    className="group flex items-center justify-between gap-4 p-4 border border-[var(--border)] bg-[var(--card)] hover:border-primary transition-colors"
                  >
                    <div>
                      <span className="block text-[11px] font-bold uppercase tracking-[0.12em] text-primary mb-0.5">
                        {project.category}
                      </span>
                      <span className="font-display font-bold text-base group-hover:text-primary transition-colors">
                        {project.title}
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>

            <div className="space-y-4">
              <span className="eyebrow">Related services</span>
              <div className="space-y-3">
                {linkedServices.map((service) => (
                  <a
                    key={service.key}
                    href={service.href}
                    onClick={(e) => {
                      e.preventDefault();
                      onNavigate(service.href);
                    }}
                    className="group flex items-center justify-between gap-4 p-4 border border-[var(--border)] bg-[var(--card)] hover:border-primary transition-colors"
                  >
                    <div>
                      <span className="block font-display font-bold text-base group-hover:text-primary transition-colors">
                        {service.label}
                      </span>
                      <span className="text-xs text-muted-foreground">
                        {service.description}
                      </span>
                    </div>
                    <ArrowUpRight className="w-4 h-4 text-muted-foreground group-hover:text-primary shrink-0" aria-hidden="true" />
                  </a>
                ))}
              </div>
            </div>
          </div>
        </section>

        {/* Related Articles */}
        {relatedPosts.length > 0 && (
          <section className="section-space band-surface">
            <div className="page-width max-w-5xl mx-auto">
              <div className="flex items-end justify-between gap-4 mb-8">
                <div>
                  <span className="eyebrow mb-2">Keep reading</span>
                  <h2 className="font-display font-extrabold text-3xl tracking-tight">
                    Related insights<span className="text-primary">.</span>
                  </h2>
                </div>
                <a
                  href="/insights/"
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/insights/');
                  }}
                  className="text-xs font-semibold text-primary hover:underline"
                >
                  All articles
                </a>
              </div>

              <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
                {relatedPosts.map((item) => (
                  <article
                    key={item.id}
                    className="group border border-[var(--border)] bg-[var(--card)] hover:border-primary transition-colors flex flex-col overflow-hidden"
                  >
                    {item.featuredImage && (
                      <a
                        href={`/insights/${item.slug}/`}
                        onClick={(e) => {
                          e.preventDefault();
                          onNavigate(`/insights/${item.slug}/`);
                        }}
                        className="block aspect-[16/10] overflow-hidden bg-[var(--surface-band)]"
                      >
                        <img
                          src={item.featuredImage}
                          alt={item.featuredImageAlt || item.title}
                          loading="lazy"
                          decoding="async"
                          referrerPolicy="no-referrer"
                          className="w-full h-full object-cover group-hover:scale-[1.03] transition-transform duration-500"
                        />
                      </a>
                    )}
                    <div className="p-5 flex flex-col flex-1">
                      <span className="text-[11px] font-bold uppercase tracking-[0.12em] text-primary mb-2">
                        {item.categoryName}
                      </span>
                      <h3 className="font-display font-bold text-lg leading-snug mb-2 group-hover:text-primary transition-colors">
                        <a
                          href={`/insights/${item.slug}/`}
                          onClick={(e) => {
                            e.preventDefault();
                            onNavigate(`/insights/${item.slug}/`);
                          }}
                        >
                          {item.title}
                        </a>
                      </h3>
                      <p className="text-xs text-muted-foreground leading-relaxed line-clamp-2 mt-auto pt-2">
                        {item.excerpt}
                      </p>
                    </div>
                  </article>
                ))}
              </div>
            </div>
          </section>
        )}

        {/* CTA Section */}
        <section className="section-space band-tint">
          <div className="page-width max-w-3xl mx-auto text-center space-y-5">
            <span className="eyebrow">Work together</span>
            <h2 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight">
              Need an editor who cares about the story
              <span className="text-primary">?</span>
            </h2>
            <p className="text-sm sm:text-base text-muted-foreground max-w-xl mx-auto">
              Tell me about your short-form or long-form video project, timeline, and goals.
            </p>
            <div className="pt-2">
              <a
                href="/contact"
                onClick={(e) => {
                  e.preventDefault();
                  onNavigate('/contact');
                }}
                className="inline-flex items-center gap-2 h-11 px-7 bg-[var(--cta-bg)] text-[var(--cta-fg)] text-xs font-extrabold tracking-wide shadow-[var(--cta-glow)] hover:bg-[var(--cta-hover)] transition-colors"
              >
                Let’s talk
                <ArrowUpRight className="w-4 h-4" aria-hidden="true" />
              </a>
            </div>
          </div>
        </section>
      </article>
    </>
  );
}
