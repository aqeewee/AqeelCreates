import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import {
  DEFAULT_AUTHOR_PROFILE,
  INSIGHTS_HERO,
  SAMPLE_BLOG_POSTS,
  SITE_AUTHOR,
  SITE_BRAND,
  SITE_ROLE,
  type BlogPost,
} from '../data/blogConfig.ts';
import {
  buildArticleJsonLd,
  buildBlogCollectionJsonLd,
  isSafeHttpUrl,
  isSafeMediaUrl,
  toAbsoluteUrl,
} from './blog.ts';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

interface FirebaseWebConfig {
  projectId?: string;
  firestoreDatabaseId?: string;
}

function readFirebaseConfig(): FirebaseWebConfig {
  try {
    const cfgPath = path.resolve(__dirname, '../../firebase-applet-config.json');
    if (fs.existsSync(cfgPath)) {
      return JSON.parse(fs.readFileSync(cfgPath, 'utf8')) as FirebaseWebConfig;
    }
  } catch {
    // Ignore missing config in isolated environments
  }
  return {};
}

export function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

function escapeXml(value: string): string {
  return escapeHtml(value);
}

function safeJsonLdScript(payload: unknown): string {
  const json = JSON.stringify(payload).replace(/</g, '\\u003c');
  return `<script type="application/ld+json">${json}</script>`;
}

interface FirestoreFieldValue {
  stringValue?: string;
  booleanValue?: boolean;
  integerValue?: string;
  doubleValue?: number;
  timestampValue?: string;
  arrayValue?: { values?: FirestoreFieldValue[] };
}

interface FirestoreQueryRow {
  document?: {
    name?: string;
    fields?: Record<string, FirestoreFieldValue>;
    createTime?: string;
    updateTime?: string;
  };
}

function strField(fields: Record<string, FirestoreFieldValue>, key: string): string {
  return fields[key]?.stringValue ?? '';
}

function numField(fields: Record<string, FirestoreFieldValue>, key: string): number {
  const f = fields[key];
  if (typeof f?.doubleValue === 'number') return f.doubleValue;
  if (typeof f?.integerValue === 'string') return Number(f.integerValue) || 0;
  return 0;
}

function boolField(fields: Record<string, FirestoreFieldValue>, key: string): boolean {
  return Boolean(fields[key]?.booleanValue);
}

function strListField(fields: Record<string, FirestoreFieldValue>, key: string): string[] {
  const values = fields[key]?.arrayValue?.values;
  if (!Array.isArray(values)) return [];
  return values
    .map((v) => v.stringValue ?? '')
    .filter(Boolean)
    .slice(0, 6);
}

function mapRestDocToPost(docObj: NonNullable<FirestoreQueryRow['document']>): BlogPost | null {
  const fields = docObj.fields;
  if (!fields) return null;
  const slug = strField(fields, 'slug');
  const title = strField(fields, 'title');
  if (!slug || !title) return null;
  const id = docObj.name?.split('/').pop() || slug;
  const formatVal = strField(fields, 'format');
  const statusVal = strField(fields, 'status');

  return {
    id,
    title,
    slug,
    excerpt: strField(fields, 'excerpt'),
    content: strField(fields, 'content'),
    featuredImage: strField(fields, 'featuredImage'),
    featuredImageAlt: strField(fields, 'featuredImageAlt'),
    authorName: strField(fields, 'authorName') || SITE_AUTHOR,
    categoryId: strField(fields, 'categoryId'),
    categoryName: strField(fields, 'categoryName') || 'Video Editing',
    categorySlug: strField(fields, 'categorySlug') || 'video-editing',
    format:
      formatVal === 'tutorial' ||
      formatVal === 'case-study' ||
      formatVal === 'breakdown' ||
      formatVal === 'resource'
        ? formatVal
        : 'article',
    status:
      statusVal === 'published' || statusVal === 'scheduled'
        ? statusVal
        : 'draft',
    featured: boolField(fields, 'featured'),
    readingTimeMinutes: Math.max(1, numField(fields, 'readingTimeMinutes') || 1),
    publishedAt: strField(fields, 'publishedAt'),
    scheduledFor: strField(fields, 'scheduledFor'),
    scheduledAtMs: numField(fields, 'scheduledAtMs'),
    seoTitle: strField(fields, 'seoTitle'),
    seoDescription: strField(fields, 'seoDescription'),
    canonicalUrl: strField(fields, 'canonicalUrl'),
    ogTitle: strField(fields, 'ogTitle'),
    ogDescription: strField(fields, 'ogDescription'),
    ogImage: strField(fields, 'ogImage'),
    videoEmbedUrl: strField(fields, 'videoEmbedUrl'),
    relatedSlugs: strListField(fields, 'relatedSlugs'),
    portfolioSlugs: strListField(fields, 'portfolioSlugs'),
    serviceKeys: strListField(fields, 'serviceKeys'),
    resourceUrl: strField(fields, 'resourceUrl'),
    resourceLabel: strField(fields, 'resourceLabel'),
    isSample: boolField(fields, 'isSample'),
    createdAtMs: docObj.createTime ? Date.parse(docObj.createTime) || 0 : 0,
    updatedAtMs: docObj.updateTime ? Date.parse(docObj.updateTime) || 0 : 0,
  };
}

let cachedPosts: { fetchedAt: number; posts: BlogPost[] } | null = null;
const CACHE_TTL_MS = 60_000;

export async function fetchPublishedPostsForServer(): Promise<BlogPost[]> {
  const now = Date.now();
  if (cachedPosts && now - cachedPosts.fetchedAt < CACHE_TTL_MS) {
    return cachedPosts.posts;
  }

  const cfg = readFirebaseConfig();
  const projectId = process.env.FIREBASE_PROJECT_ID || cfg.projectId;
  const databaseId = process.env.FIRESTORE_DATABASE_ID || cfg.firestoreDatabaseId || '(default)';

  if (!projectId) {
    return SAMPLE_BLOG_POSTS;
  }

  const endpoint = `https://firestore.googleapis.com/v1/projects/${encodeURIComponent(projectId)}/databases/${encodeURIComponent(databaseId)}/documents:runQuery`;

  try {
    const [pubRes, schedRes] = await Promise.all([
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6_000),
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'blogPosts' }],
            where: {
              fieldFilter: {
                field: { fieldPath: 'status' },
                op: 'EQUAL',
                value: { stringValue: 'published' },
              },
            },
            limit: 100,
          },
        }),
      }),
      fetch(endpoint, {
        method: 'POST',
        headers: { 'Content-Type': 'application/json' },
        signal: AbortSignal.timeout(6_000),
        body: JSON.stringify({
          structuredQuery: {
            from: [{ collectionId: 'blogPosts' }],
            where: {
              compositeFilter: {
                op: 'AND',
                filters: [
                  {
                    fieldFilter: {
                      field: { fieldPath: 'status' },
                      op: 'EQUAL',
                      value: { stringValue: 'scheduled' },
                    },
                  },
                  {
                    fieldFilter: {
                      field: { fieldPath: 'scheduledAtMs' },
                      op: 'GREATER_THAN',
                      value: { integerValue: '0' },
                    },
                  },
                  {
                    fieldFilter: {
                      field: { fieldPath: 'scheduledAtMs' },
                      op: 'LESS_THAN_OR_EQUAL',
                      value: { integerValue: String(now) },
                    },
                  },
                ],
              },
            },
            limit: 50,
          },
        }),
      }).catch(() => null),
    ]);

    const merged = new Map<string, BlogPost>();
    if (pubRes.ok) {
      const rows = (await pubRes.json()) as FirestoreQueryRow[];
      for (const row of rows) {
        if (!row.document) continue;
        const post = mapRestDocToPost(row.document);
        if (post && post.status === 'published') merged.set(post.slug, post);
      }
    }
    if (schedRes && schedRes.ok) {
      const rows = (await schedRes.json()) as FirestoreQueryRow[];
      for (const row of rows) {
        if (!row.document) continue;
        const post = mapRestDocToPost(row.document);
        if (
          post &&
          post.status === 'scheduled' &&
          post.scheduledAtMs > 0 &&
          post.scheduledAtMs <= now
        ) {
          merged.set(post.slug, post);
        }
      }
    }

    const posts = Array.from(merged.values()).sort((a, b) => {
      const aTime = Date.parse(a.publishedAt || a.scheduledFor || '') || a.createdAtMs;
      const bTime = Date.parse(b.publishedAt || b.scheduledFor || '') || b.createdAtMs;
      return bTime - aTime;
    });

    const finalPosts = posts.length > 0 ? posts : SAMPLE_BLOG_POSTS;
    cachedPosts = { fetchedAt: now, posts: finalPosts };
    return finalPosts;
  } catch {
    return SAMPLE_BLOG_POSTS;
  }
}

export function buildRobotsTxt(origin: string): string {
  const base = origin.replace(/\/$/, '');
  return [
    'User-agent: *',
    'Allow: /',
    'Disallow: /admin',
    'Disallow: /auth',
    'Disallow: /api/',
    '',
    `Sitemap: ${base}/sitemap.xml`,
    '',
  ].join('\n');
}

export function buildSitemapXml(origin: string, posts: BlogPost[]): string {
  const base = origin.replace(/\/$/, '');
  const nowIso = new Date().toISOString().split('T')[0];

  const staticRoutes: { path: string; changefreq: string; priority: string }[] = [
    { path: '/', changefreq: 'weekly', priority: '1.0' },
    { path: '/insights/', changefreq: 'weekly', priority: '0.9' },
    { path: '/work', changefreq: 'monthly', priority: '0.8' },
    { path: '/about', changefreq: 'monthly', priority: '0.7' },
    { path: '/services', changefreq: 'monthly', priority: '0.8' },
    { path: '/contact', changefreq: 'monthly', priority: '0.7' },
  ];

  const urls: string[] = staticRoutes.map((route) => {
    const loc = `${base}${route.path}`;
    return [
      '  <url>',
      `    <loc>${escapeXml(loc)}</loc>`,
      `    <lastmod>${nowIso}</lastmod>`,
      `    <changefreq>${route.changefreq}</changefreq>`,
      `    <priority>${route.priority}</priority>`,
      '  </url>',
    ].join('\n');
  });

  for (const post of posts) {
    const loc =
      post.canonicalUrl && isSafeHttpUrl(post.canonicalUrl)
        ? post.canonicalUrl
        : `${base}/insights/${post.slug}/`;
    const lastmodRaw =
      post.updatedAtMs > 0
        ? new Date(post.updatedAtMs).toISOString()
        : post.publishedAt || post.scheduledFor || new Date().toISOString();
    const lastmod = lastmodRaw.split('T')[0];
    urls.push(
      [
        '  <url>',
        `    <loc>${escapeXml(loc)}</loc>`,
        `    <lastmod>${escapeXml(lastmod)}</lastmod>`,
        '    <changefreq>monthly</changefreq>',
        '    <priority>0.8</priority>',
        '  </url>',
      ].join('\n'),
    );
  }

  return [
    '<?xml version="1.0" encoding="UTF-8"?>',
    '<urlset xmlns="http://www.sitemaps.org/schemas/sitemap/0.9">',
    ...urls,
    '</urlset>',
    '',
  ].join('\n');
}

function renderSimpleTextFallbackHtml(markdown: string): string {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const html: string[] = [];
  for (const raw of lines) {
    const line = raw.trim();
    if (!line || line.startsWith('```')) continue;
    const h2 = line.match(/^##\s+(.+)$/);
    if (h2) {
      html.push(`<h2>${escapeHtml(h2[1])}</h2>`);
      continue;
    }
    const h3 = line.match(/^###\s+(.+)$/);
    if (h3) {
      html.push(`<h3>${escapeHtml(h3[1])}</h3>`);
      continue;
    }
    const img = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (img && isSafeMediaUrl(img[2])) {
      html.push(`<img src="${escapeHtml(img[2])}" alt="${escapeHtml(img[1])}" loading="lazy" />`);
      continue;
    }
    if (line.startsWith('>')) {
      html.push(`<blockquote>${escapeHtml(line.replace(/^>\s?/, ''))}</blockquote>`);
      continue;
    }
    if (/^[-*]\s+/.test(line) || /^\d+\.\s+/.test(line)) {
      html.push(`<p>${escapeHtml(line)}</p>`);
      continue;
    }
    html.push(`<p>${escapeHtml(line)}</p>`);
  }
  return html.join('\n');
}

function replaceHeadTags(
  template: string,
  meta: {
    title: string;
    description: string;
    canonical: string;
    ogTitle: string;
    ogDescription: string;
    ogType: 'website' | 'article';
    ogImage: string;
    robots?: string;
    jsonLd?: unknown[];
    rootFallbackHtml?: string;
  },
): string {
  let out = template;
  out = out.replace(
    /<title>[\s\S]*?<\/title>/i,
    `<title>${escapeHtml(meta.title)}</title>`,
  );
  out = out.replace(
    /<meta\s+name="description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="description" content="${escapeHtml(meta.description)}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:title" content="${escapeHtml(meta.ogTitle)}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:description" content="${escapeHtml(meta.ogDescription)}" />`,
  );
  out = out.replace(
    /<meta\s+property="og:type"\s+content="[^"]*"\s*\/?>/i,
    `<meta property="og:type" content="${meta.ogType}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:title"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:title" content="${escapeHtml(meta.ogTitle)}" />`,
  );
  out = out.replace(
    /<meta\s+name="twitter:description"\s+content="[^"]*"\s*\/?>/i,
    `<meta name="twitter:description" content="${escapeHtml(meta.ogDescription)}" />`,
  );

  const extraHead: string[] = [
    `<link rel="canonical" href="${escapeHtml(meta.canonical)}" data-managed-seo="true" />`,
    `<meta property="og:url" content="${escapeHtml(meta.canonical)}" data-managed-seo="true" />`,
    `<meta property="og:site_name" content="${escapeHtml(SITE_BRAND)}" data-managed-seo="true" />`,
    `<meta name="robots" content="${escapeHtml(meta.robots || 'index, follow')}" data-managed-seo="true" />`,
  ];
  if (meta.ogImage) {
    extraHead.push(
      `<meta property="og:image" content="${escapeHtml(meta.ogImage)}" data-managed-seo="true" />`,
      `<meta name="twitter:image" content="${escapeHtml(meta.ogImage)}" data-managed-seo="true" />`,
    );
  }
  if (meta.jsonLd && meta.jsonLd.length > 0) {
    for (const item of meta.jsonLd) {
      extraHead.push(safeJsonLdScript(item));
    }
  }
  out = out.replace('</head>', `    ${extraHead.join('\n    ')}\n  </head>`);

  if (meta.rootFallbackHtml) {
    out = out.replace(
      '<div id="root"></div>',
      `<div id="root">${meta.rootFallbackHtml}</div>`,
    );
  }
  return out;
}

export async function injectInsightsSeoHtml(
  template: string,
  reqPath: string,
  origin: string,
): Promise<{ html: string; status: number }> {
  const cleanPath = reqPath.split('?')[0].replace(/\/+$/, '') || '/';
  const base = origin.replace(/\/$/, '');

  if (cleanPath === '/insights') {
    const posts = await fetchPublishedPostsForServer();
    const listItems = posts
      .map(
        (p) =>
          `<li><a href="/insights/${escapeHtml(p.slug)}/">${escapeHtml(p.title)}</a> — ${escapeHtml(p.excerpt)}</li>`,
      )
      .join('\n');
    const html = replaceHeadTags(template, {
      title: `Insights — Video Editing & Storytelling | ${SITE_BRAND}`,
      description: INSIGHTS_HERO.subtitle,
      canonical: `${base}/insights/`,
      ogTitle: `Insights — ${SITE_BRAND}`,
      ogDescription: INSIGHTS_HERO.subtitle,
      ogType: 'website',
      ogImage: toAbsoluteUrl(posts[0]?.featuredImage || '/assets/insights/pacing-editorial.jpg', base),
      jsonLd: buildBlogCollectionJsonLd(base),
      rootFallbackHtml: `<main><h1>${escapeHtml(INSIGHTS_HERO.heading)}.</h1><p>${escapeHtml(INSIGHTS_HERO.subtitle)}</p><ul>${listItems}</ul></main>`,
    });
    return { html, status: 200 };
  }

  if (cleanPath.startsWith('/insights/')) {
    const slug = decodeURIComponent(cleanPath.slice('/insights/'.length));
    const posts = await fetchPublishedPostsForServer();
    const post = posts.find((p) => p.slug === slug);

    if (!post) {
      const html = replaceHeadTags(template, {
        title: `Article not found | ${SITE_BRAND}`,
        description: 'The requested article could not be found or is no longer published.',
        canonical: `${base}/insights/`,
        ogTitle: `Article not found | ${SITE_BRAND}`,
        ogDescription: 'The requested article could not be found.',
        ogType: 'website',
        ogImage: '',
        robots: 'noindex, nofollow',
        rootFallbackHtml: '<main><h1>Article not found</h1><p><a href="/insights/">Browse all insights</a></p></main>',
      });
      return { html, status: 404 };
    }

    const canonical =
      post.canonicalUrl && isSafeHttpUrl(post.canonicalUrl)
        ? post.canonicalUrl
        : `${base}/insights/${post.slug}/`;
    const ogImage = toAbsoluteUrl(post.ogImage || post.featuredImage, base);
    const bodyHtml = renderSimpleTextFallbackHtml(post.content);

    const html = replaceHeadTags(template, {
      title: post.seoTitle || `${post.title} | ${SITE_BRAND}`,
      description: post.seoDescription || post.excerpt,
      canonical,
      ogTitle: post.ogTitle || post.seoTitle || post.title,
      ogDescription: post.ogDescription || post.seoDescription || post.excerpt,
      ogType: 'article',
      ogImage,
      jsonLd: buildArticleJsonLd(post, DEFAULT_AUTHOR_PROFILE, base),
      rootFallbackHtml: `<main><article><h1>${escapeHtml(post.title)}</h1><p>${escapeHtml(post.excerpt)}</p><p>By ${escapeHtml(post.authorName || SITE_AUTHOR)} · ${escapeHtml(SITE_ROLE)}</p>${bodyHtml}</article></main>`,
    });
    return { html, status: 200 };
  }

  return { html: template, status: 200 };
}
