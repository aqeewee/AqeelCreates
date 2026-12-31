import { useEffect } from 'react';
import { SITE_BRAND } from '../data/blogConfig';
import { toAbsoluteUrl } from '../lib/blog';

export interface SeoHeadProps {
  title: string;
  description: string;
  canonical?: string;
  ogTitle?: string;
  ogDescription?: string;
  ogImage?: string;
  ogType?: 'website' | 'article';
  publishedTime?: string;
  modifiedTime?: string;
  authorName?: string;
  robots?: string;
  jsonLd?: Record<string, unknown> | Record<string, unknown>[];
}

function upsertMeta(attr: 'name' | 'property', key: string, content: string): void {
  const selector = `meta[${attr}="${key}"]`;
  let el = document.head.querySelector<HTMLMetaElement>(selector);
  if (!content) {
    if (el && el.dataset.managedSeo === 'true') {
      el.remove();
    }
    return;
  }
  if (!el) {
    el = document.createElement('meta');
    el.setAttribute(attr, key);
    el.dataset.managedSeo = 'true';
    document.head.appendChild(el);
  }
  el.setAttribute('content', content);
}

function upsertCanonical(href: string): void {
  let el = document.head.querySelector<HTMLLinkElement>('link[rel="canonical"]');
  if (!href) {
    if (el && el.dataset.managedSeo === 'true') {
      el.remove();
    }
    return;
  }
  if (!el) {
    el = document.createElement('link');
    el.setAttribute('rel', 'canonical');
    el.dataset.managedSeo = 'true';
    document.head.appendChild(el);
  }
  el.setAttribute('href', href);
}

export function SeoHead({
  title,
  description,
  canonical,
  ogTitle,
  ogDescription,
  ogImage,
  ogType = 'website',
  publishedTime,
  modifiedTime,
  authorName,
  robots = 'index, follow',
  jsonLd,
}: SeoHeadProps) {
  useEffect(() => {
    const origin = window.location.origin;
    const resolvedCanonical = canonical || `${origin}${window.location.pathname}`;
    const resolvedOgTitle = ogTitle || title;
    const resolvedOgDescription = ogDescription || description;
    const resolvedOgImage = ogImage ? toAbsoluteUrl(ogImage, origin) : '';

    document.title = title;
    upsertMeta('name', 'description', description);
    upsertMeta('name', 'robots', robots);
    upsertCanonical(resolvedCanonical);

    upsertMeta('property', 'og:site_name', SITE_BRAND);
    upsertMeta('property', 'og:type', ogType);
    upsertMeta('property', 'og:title', resolvedOgTitle);
    upsertMeta('property', 'og:description', resolvedOgDescription);
    upsertMeta('property', 'og:url', resolvedCanonical);
    upsertMeta('property', 'og:image', resolvedOgImage);

    upsertMeta(
      'name',
      'twitter:card',
      resolvedOgImage ? 'summary_large_image' : 'summary',
    );
    upsertMeta('name', 'twitter:title', resolvedOgTitle);
    upsertMeta('name', 'twitter:description', resolvedOgDescription);
    upsertMeta('name', 'twitter:image', resolvedOgImage);

    if (ogType === 'article') {
      upsertMeta('property', 'article:published_time', publishedTime || '');
      upsertMeta('property', 'article:modified_time', modifiedTime || '');
      upsertMeta('property', 'article:author', authorName || '');
    } else {
      upsertMeta('property', 'article:published_time', '');
      upsertMeta('property', 'article:modified_time', '');
      upsertMeta('property', 'article:author', '');
    }

    // Remove previous managed JSON-LD scripts and inject fresh valid ones
    document.head
      .querySelectorAll('script[data-managed-jsonld="true"]')
      .forEach((node) => node.remove());

    if (jsonLd) {
      const items = Array.isArray(jsonLd) ? jsonLd : [jsonLd];
      for (const item of items) {
        const script = document.createElement('script');
        script.type = 'application/ld+json';
        script.dataset.managedJsonld = 'true';
        script.textContent = JSON.stringify(item);
        document.head.appendChild(script);
      }
    }

    return () => {
      document.head
        .querySelectorAll('script[data-managed-jsonld="true"]')
        .forEach((node) => node.remove());
    };
  }, [
    title,
    description,
    canonical,
    ogTitle,
    ogDescription,
    ogImage,
    ogType,
    publishedTime,
    modifiedTime,
    authorName,
    robots,
    jsonLd,
  ]);

  return null;
}
