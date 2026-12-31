import { z } from 'zod';
import {
  SITE_AUTHOR,
  SITE_BRAND,
  SITE_ROLE,
  type BlogAuthorProfile,
  type BlogPost,
} from '../data/blogConfig.ts';

export const SLUG_REGEX = /^[a-z0-9]+(?:-[a-z0-9]+)*$/;
export const ID_REGEX = /^[a-zA-Z0-9_-]+$/;
export const HTTP_URL_REGEX = /^https?:\/\/.+/;
export const MEDIA_URL_REGEX = /^(https?:\/\/.+|\/[a-zA-Z0-9_-][a-zA-Z0-9_./-]*)$/;

export function isSafeHttpUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  return HTTP_URL_REGEX.test(trimmed);
}

export function isSafeMediaUrl(val: string): boolean {
  const trimmed = val.trim();
  if (!trimmed) return false;
  if (trimmed.startsWith('//')) return false;
  return MEDIA_URL_REGEX.test(trimmed);
}

export function slugify(input: string, maxLen = 110): string {
  return input
    .toLowerCase()
    .trim()
    .normalize('NFKD')
    .replace(/[\u0300-\u036f]/g, '')
    .replace(/[^a-z0-9\s-]/g, '')
    .replace(/\s+/g, '-')
    .replace(/-+/g, '-')
    .replace(/^-|-$/g, '')
    .slice(0, maxLen)
    .replace(/-$/g, '');
}

export function estimateReadingTimeMinutes(text: string): number {
  const words = text
    .replace(/!\[[^\]]*\]\([^)]*\)/g, ' ')
    .replace(/[#>*_`[\]()-]/g, ' ')
    .split(/\s+/)
    .filter(Boolean).length;
  return Math.max(1, Math.min(120, Math.round(words / 200)));
}

export function toAbsoluteUrl(url: string, origin: string): string {
  if (!url) return '';
  if (/^https?:\/\//i.test(url)) return url;
  if (url.startsWith('/')) return `${origin.replace(/\/$/, '')}${url}`;
  return '';
}

export function formatEditorialDate(iso: string): string {
  if (!iso) return '';
  const d = new Date(iso);
  if (Number.isNaN(d.getTime())) return '';
  return d.toLocaleDateString('en-US', {
    year: 'numeric',
    month: 'long',
    day: 'numeric',
  });
}

/**
 * Converts standard YouTube or Vimeo links into safe allowlisted embed URLs.
 * Rejects all other hosts and non-HTTP(S) schemes.
 */
export function parseVideoEmbedUrl(raw: string): string | null {
  const trimmed = raw.trim();
  if (!trimmed) return null;
  try {
    const parsed = new URL(trimmed);
    if (parsed.protocol !== 'https:' && parsed.protocol !== 'http:') return null;
    const host = parsed.hostname.replace(/^www\./, '').toLowerCase();

    if (host === 'youtube.com' || host === 'm.youtube.com') {
      const v = parsed.searchParams.get('v');
      if (v && /^[a-zA-Z0-9_-]{6,20}$/.test(v)) {
        return `https://www.youtube-nocookie.com/embed/${v}`;
      }
      const embedMatch = parsed.pathname.match(/^\/(embed|shorts)\/([a-zA-Z0-9_-]{6,20})$/);
      if (embedMatch) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[2]}`;
      }
      return null;
    }

    if (host === 'youtube-nocookie.com') {
      const embedMatch = parsed.pathname.match(/^\/embed\/([a-zA-Z0-9_-]{6,20})$/);
      if (embedMatch) {
        return `https://www.youtube-nocookie.com/embed/${embedMatch[1]}`;
      }
      return null;
    }

    if (host === 'youtu.be') {
      const id = parsed.pathname.replace(/^\//, '').split('/')[0];
      if (id && /^[a-zA-Z0-9_-]{6,20}$/.test(id)) {
        return `https://www.youtube-nocookie.com/embed/${id}`;
      }
      return null;
    }

    if (host === 'vimeo.com' || host === 'player.vimeo.com') {
      const match = parsed.pathname.match(/^(?:\/video)?\/(\d{6,14})$/);
      if (match) {
        return `https://player.vimeo.com/video/${match[1]}`;
      }
      return null;
    }

    return null;
  } catch {
    return null;
  }
}

export const blogCategorySchema = z.object({
  name: z.string().trim().min(1, 'Category name is required.').max(60),
  slug: z
    .string()
    .trim()
    .min(1, 'Category slug is required.')
    .max(80)
    .regex(SLUG_REGEX, 'Use lowercase letters, numbers, and hyphens only.'),
  description: z.string().trim().max(220).default(''),
  sortOrder: z.number().finite().min(0).max(1000).default(0),
});

export const blogPostSchema = z.object({
  title: z.string().trim().min(1, 'Article title is required.').max(140),
  slug: z
    .string()
    .trim()
    .min(1, 'URL slug is required.')
    .max(120)
    .regex(SLUG_REGEX, 'Slug must use lowercase letters, numbers, and hyphens.'),
  excerpt: z.string().trim().min(1, 'Short description is required.').max(320),
  content: z.string().trim().min(1, 'Article content is required.').max(60000),
  featuredImage: z
    .string()
    .trim()
    .max(400)
    .refine((v) => v === '' || isSafeMediaUrl(v), 'Use an https:// URL or /path image.')
    .default(''),
  featuredImageAlt: z.string().trim().max(220).default(''),
  authorName: z.string().trim().min(1).max(80).default(SITE_AUTHOR),
  categoryId: z.string().trim().min(1).max(128).regex(ID_REGEX),
  categoryName: z.string().trim().min(1).max(60),
  categorySlug: z.string().trim().min(1).max(80).regex(SLUG_REGEX),
  format: z.enum(['article', 'tutorial', 'case-study', 'breakdown', 'resource']).default('article'),
  status: z.enum(['draft', 'published', 'scheduled']).default('draft'),
  featured: z.boolean().default(false),
  readingTimeMinutes: z.number().finite().min(1).max(120).default(1),
  publishedAt: z.string().trim().max(64).default(''),
  scheduledFor: z.string().trim().max(64).default(''),
  scheduledAtMs: z.number().finite().min(0).default(0),
  seoTitle: z.string().trim().max(120).default(''),
  seoDescription: z.string().trim().max(220).default(''),
  canonicalUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || isSafeHttpUrl(v), 'Canonical URL must start with http:// or https://.')
    .default(''),
  ogTitle: z.string().trim().max(120).default(''),
  ogDescription: z.string().trim().max(220).default(''),
  ogImage: z
    .string()
    .trim()
    .max(400)
    .refine((v) => v === '' || isSafeMediaUrl(v), 'Use an https:// URL or /path image.')
    .default(''),
  videoEmbedUrl: z
    .string()
    .trim()
    .max(300)
    .refine(
      (v) => v === '' || parseVideoEmbedUrl(v) !== null,
      'Enter a valid YouTube or Vimeo link.',
    )
    .default(''),
  relatedSlugs: z.array(z.string().trim().max(120)).max(6).default([]),
  portfolioSlugs: z.array(z.string().trim().max(120)).max(6).default([]),
  serviceKeys: z.array(z.string().trim().max(80)).max(6).default([]),
  resourceUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || isSafeHttpUrl(v), 'Resource URL must start with http:// or https://.')
    .default(''),
  resourceLabel: z.string().trim().max(80).default(''),
  isSample: z.boolean().default(false),
});

export const blogAuthorSchema = z.object({
  name: z.string().trim().min(1, 'Author name is required.').max(80),
  brand: z.string().trim().min(1, 'Brand name is required.').max(80),
  role: z.string().trim().min(1, 'Role is required.').max(80),
  bio: z.string().trim().max(600).default(''),
  avatarUrl: z
    .string()
    .trim()
    .max(400)
    .refine((v) => v === '' || isSafeMediaUrl(v), 'Use an https:// URL or /path image.')
    .default(''),
  profileUrl: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || isSafeHttpUrl(v) || v.startsWith('/'), 'Use an https:// URL or internal /path.')
    .default(''),
  newsletterHeading: z.string().trim().max(120).default(''),
  newsletterCopy: z.string().trim().max(240).default(''),
  newsletterEnabled: z.boolean().default(false),
});

export type ArticleBlock =
  | { type: 'h2'; text: string; id: string }
  | { type: 'h3'; text: string; id: string }
  | { type: 'paragraph'; text: string }
  | { type: 'quote'; text: string }
  | { type: 'ul'; items: string[] }
  | { type: 'ol'; items: string[] }
  | { type: 'image'; alt: string; src: string }
  | { type: 'code'; code: string; lang: string };

export interface TocItem {
  id: string;
  text: string;
  level: 2 | 3;
}

export function parseArticleBlocks(markdown: string): {
  blocks: ArticleBlock[];
  toc: TocItem[];
} {
  const lines = markdown.replace(/\r\n/g, '\n').split('\n');
  const blocks: ArticleBlock[] = [];
  const toc: TocItem[] = [];
  const usedIds = new Map<string, number>();

  const uniqueHeadingId = (text: string): string => {
    const base = slugify(text, 64) || 'section';
    const count = usedIds.get(base) ?? 0;
    usedIds.set(base, count + 1);
    return count === 0 ? base : `${base}-${count + 1}`;
  };

  let i = 0;
  while (i < lines.length) {
    const raw = lines[i];
    const line = raw.trim();

    if (!line) {
      i += 1;
      continue;
    }

    // Code fence
    if (line.startsWith('```')) {
      const lang = line.slice(3).trim();
      const codeLines: string[] = [];
      i += 1;
      while (i < lines.length && !lines[i].trim().startsWith('```')) {
        codeLines.push(lines[i]);
        i += 1;
      }
      i += 1;
      blocks.push({ type: 'code', code: codeLines.join('\n'), lang });
      continue;
    }

    // Image on its own line: ![alt](url)
    const imgMatch = line.match(/^!\[([^\]]*)\]\(([^)\s]+)\)$/);
    if (imgMatch && isSafeMediaUrl(imgMatch[2])) {
      blocks.push({ type: 'image', alt: imgMatch[1].trim(), src: imgMatch[2].trim() });
      i += 1;
      continue;
    }

    // Headings
    const h2Match = line.match(/^##\s+(.+)$/);
    if (h2Match) {
      const text = h2Match[1].trim();
      const id = uniqueHeadingId(text);
      blocks.push({ type: 'h2', text, id });
      toc.push({ id, text, level: 2 });
      i += 1;
      continue;
    }

    const h3Match = line.match(/^###\s+(.+)$/);
    if (h3Match) {
      const text = h3Match[1].trim();
      const id = uniqueHeadingId(text);
      blocks.push({ type: 'h3', text, id });
      toc.push({ id, text, level: 3 });
      i += 1;
      continue;
    }

    // Blockquote
    if (line.startsWith('>')) {
      const quoteLines: string[] = [];
      while (i < lines.length && lines[i].trim().startsWith('>')) {
        quoteLines.push(lines[i].trim().replace(/^>\s?/, ''));
        i += 1;
      }
      blocks.push({ type: 'quote', text: quoteLines.join(' ').trim() });
      continue;
    }

    // Unordered list
    if (/^[-*]\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^[-*]\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^[-*]\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ul', items });
      continue;
    }

    // Ordered list
    if (/^\d+\.\s+/.test(line)) {
      const items: string[] = [];
      while (i < lines.length && /^\d+\.\s+/.test(lines[i].trim())) {
        items.push(lines[i].trim().replace(/^\d+\.\s+/, ''));
        i += 1;
      }
      blocks.push({ type: 'ol', items });
      continue;
    }

    // Paragraph (join consecutive plain lines)
    const paraLines: string[] = [];
    while (
      i < lines.length &&
      lines[i].trim() !== '' &&
      !lines[i].trim().startsWith('#') &&
      !lines[i].trim().startsWith('>') &&
      !lines[i].trim().startsWith('```') &&
      !/^[-*]\s+/.test(lines[i].trim()) &&
      !/^\d+\.\s+/.test(lines[i].trim()) &&
      !/^!\[[^\]]*\]\([^)\s]+\)$/.test(lines[i].trim())
    ) {
      paraLines.push(lines[i].trim());
      i += 1;
    }
    if (paraLines.length > 0) {
      blocks.push({ type: 'paragraph', text: paraLines.join(' ') });
    }
  }

  return { blocks, toc };
}

export function isPostPubliclyLive(post: BlogPost, nowMs: number): boolean {
  if (post.status === 'published') return true;
  if (post.status === 'scheduled' && post.scheduledAtMs > 0 && post.scheduledAtMs <= nowMs) {
    return true;
  }
  return false;
}

export function buildBlogCollectionJsonLd(origin: string) {
  const base = origin.replace(/\/$/, '');
  return [
    {
      '@context': 'https://schema.org',
      '@type': 'Blog',
      name: `Insights — ${SITE_BRAND}`,
      description:
        'Thoughts, techniques, creative processes, and insights into the art of video editing and visual storytelling.',
      url: `${base}/insights/`,
      author: {
        '@type': 'Person',
        name: SITE_AUTHOR,
        jobTitle: SITE_ROLE,
      },
      publisher: {
        '@type': 'Person',
        name: SITE_AUTHOR,
        alternateName: SITE_BRAND,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${base}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Insights',
          item: `${base}/insights/`,
        },
      ],
    },
    {
      '@context': 'https://schema.org',
      '@type': 'ProfessionalService',
      name: SITE_BRAND,
      url: `${base}/`,
      description:
        'Independent video editing and visual storytelling for short-form and long-form content.',
      founder: {
        '@type': 'Person',
        name: SITE_AUTHOR,
        jobTitle: SITE_ROLE,
      },
      serviceType: [
        'Short-form video editing',
        'Long-form video editing',
        'Social media video content',
        'Promotional video editing',
        'Visual storytelling',
      ],
    },
  ];
}

export function buildArticleJsonLd(
  post: BlogPost,
  author: BlogAuthorProfile,
  origin: string,
) {
  const base = origin.replace(/\/$/, '');
  const articleUrl =
    post.canonicalUrl && isSafeHttpUrl(post.canonicalUrl)
      ? post.canonicalUrl
      : `${base}/insights/${post.slug}/`;
  const imageUrl = toAbsoluteUrl(post.ogImage || post.featuredImage, base);
  const datePublished =
    post.publishedAt ||
    post.scheduledFor ||
    new Date(post.createdAtMs || Date.now()).toISOString();
  const dateModified = new Date(post.updatedAtMs || Date.parse(datePublished)).toISOString();

  return [
    {
      '@context': 'https://schema.org',
      '@type': 'BlogPosting',
      headline: post.seoTitle || post.title,
      description: post.seoDescription || post.excerpt,
      ...(imageUrl ? { image: [imageUrl] } : {}),
      datePublished,
      dateModified,
      articleSection: post.categoryName,
      mainEntityOfPage: {
        '@type': 'WebPage',
        '@id': articleUrl,
      },
      author: {
        '@type': 'Person',
        name: post.authorName || author.name || SITE_AUTHOR,
        jobTitle: author.role || SITE_ROLE,
        url: toAbsoluteUrl(author.profileUrl || '/about', base) || `${base}/about`,
      },
      publisher: {
        '@type': 'Organization',
        name: author.brand || SITE_BRAND,
        url: `${base}/`,
      },
    },
    {
      '@context': 'https://schema.org',
      '@type': 'Person',
      name: author.name || SITE_AUTHOR,
      alternateName: author.brand || SITE_BRAND,
      jobTitle: author.role || SITE_ROLE,
      description: author.bio || undefined,
      url: `${base}/about`,
    },
    {
      '@context': 'https://schema.org',
      '@type': 'BreadcrumbList',
      itemListElement: [
        {
          '@type': 'ListItem',
          position: 1,
          name: 'Home',
          item: `${base}/`,
        },
        {
          '@type': 'ListItem',
          position: 2,
          name: 'Insights',
          item: `${base}/insights/`,
        },
        {
          '@type': 'ListItem',
          position: 3,
          name: post.title,
          item: articleUrl,
        },
      ],
    },
  ];
}
