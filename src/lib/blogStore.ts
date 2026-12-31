import {
  collection,
  deleteDoc,
  doc,
  getDoc,
  getDocs,
  limit,
  orderBy,
  query,
  serverTimestamp,
  setDoc,
  where,
  type Timestamp,
} from 'firebase/firestore';
import {
  DEFAULT_AUTHOR_PROFILE,
  INITIAL_BLOG_CATEGORIES,
  SAMPLE_BLOG_POSTS,
  type BlogAuthorProfile,
  type BlogCategory,
  type BlogPost,
} from '../data/blogConfig';
import {
  blogAuthorSchema,
  blogCategorySchema,
  blogPostSchema,
  estimateReadingTimeMinutes,
  slugify,
} from './blog';
import { db, handleFirestoreError, OperationType } from './firebase';

function tsToMs(val: unknown, fallback = 0): number {
  if (val && typeof val === 'object' && 'toMillis' in val && typeof (val as Timestamp).toMillis === 'function') {
    return (val as Timestamp).toMillis();
  }
  return fallback;
}

function mapCategoryDoc(id: string, data: Record<string, unknown>): BlogCategory {
  return {
    id,
    name: typeof data.name === 'string' ? data.name : '',
    slug: typeof data.slug === 'string' ? data.slug : id,
    description: typeof data.description === 'string' ? data.description : '',
    sortOrder: typeof data.sortOrder === 'number' ? data.sortOrder : 0,
  };
}

function mapPostDoc(id: string, data: Record<string, unknown>): BlogPost {
  const stringList = (val: unknown): string[] =>
    Array.isArray(val)
      ? val.filter((item): item is string => typeof item === 'string').slice(0, 6)
      : [];

  return {
    id,
    title: typeof data.title === 'string' ? data.title : '',
    slug: typeof data.slug === 'string' ? data.slug : id,
    excerpt: typeof data.excerpt === 'string' ? data.excerpt : '',
    content: typeof data.content === 'string' ? data.content : '',
    featuredImage: typeof data.featuredImage === 'string' ? data.featuredImage : '',
    featuredImageAlt: typeof data.featuredImageAlt === 'string' ? data.featuredImageAlt : '',
    authorName: typeof data.authorName === 'string' ? data.authorName : DEFAULT_AUTHOR_PROFILE.name,
    categoryId: typeof data.categoryId === 'string' ? data.categoryId : '',
    categoryName: typeof data.categoryName === 'string' ? data.categoryName : '',
    categorySlug: typeof data.categorySlug === 'string' ? data.categorySlug : '',
    format:
      data.format === 'tutorial' ||
      data.format === 'case-study' ||
      data.format === 'breakdown' ||
      data.format === 'resource'
        ? data.format
        : 'article',
    status:
      data.status === 'published' || data.status === 'scheduled'
        ? data.status
        : 'draft',
    featured: Boolean(data.featured),
    readingTimeMinutes:
      typeof data.readingTimeMinutes === 'number' ? data.readingTimeMinutes : 1,
    publishedAt: typeof data.publishedAt === 'string' ? data.publishedAt : '',
    scheduledFor: typeof data.scheduledFor === 'string' ? data.scheduledFor : '',
    scheduledAtMs: typeof data.scheduledAtMs === 'number' ? data.scheduledAtMs : 0,
    seoTitle: typeof data.seoTitle === 'string' ? data.seoTitle : '',
    seoDescription: typeof data.seoDescription === 'string' ? data.seoDescription : '',
    canonicalUrl: typeof data.canonicalUrl === 'string' ? data.canonicalUrl : '',
    ogTitle: typeof data.ogTitle === 'string' ? data.ogTitle : '',
    ogDescription: typeof data.ogDescription === 'string' ? data.ogDescription : '',
    ogImage: typeof data.ogImage === 'string' ? data.ogImage : '',
    videoEmbedUrl: typeof data.videoEmbedUrl === 'string' ? data.videoEmbedUrl : '',
    relatedSlugs: stringList(data.relatedSlugs),
    portfolioSlugs: stringList(data.portfolioSlugs),
    serviceKeys: stringList(data.serviceKeys),
    resourceUrl: typeof data.resourceUrl === 'string' ? data.resourceUrl : '',
    resourceLabel: typeof data.resourceLabel === 'string' ? data.resourceLabel : '',
    isSample: Boolean(data.isSample),
    createdAtMs: tsToMs(data.createdAt),
    updatedAtMs: tsToMs(data.updatedAt),
  };
}

export async function listBlogCategories(): Promise<BlogCategory[]> {
  try {
    const q = query(
      collection(db, 'blogCategories'),
      orderBy('sortOrder', 'asc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCategoryDoc(d.id, d.data()));
  } catch {
    return INITIAL_BLOG_CATEGORIES;
  }
}

export async function listBlogCategoriesAdmin(): Promise<BlogCategory[]> {
  try {
    const q = query(
      collection(db, 'blogCategories'),
      orderBy('sortOrder', 'asc'),
      limit(100),
    );
    const snap = await getDocs(q);
    return snap.docs.map((d) => mapCategoryDoc(d.id, d.data()));
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'blogCategories');
  }
}

export async function saveBlogCategory(
  input: Omit<BlogCategory, 'id'>,
  existingId?: string,
): Promise<BlogCategory> {
  const parsed = blogCategorySchema.parse(input);
  const id = existingId?.trim() || slugify(parsed.slug || parsed.name, 80) || `cat-${Date.now()}`;
  const ref = doc(db, 'blogCategories', id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await setDoc(
        ref,
        {
          ...parsed,
          createdAt: existingSnap.data().createdAt ?? serverTimestamp(),
          updatedAt: serverTimestamp(),
        },
        { merge: true },
      );
    } else {
      await setDoc(ref, {
        ...parsed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return { id, ...parsed };
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `blogCategories/${id}`);
  }
}

export async function deleteBlogCategory(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blogCategories', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `blogCategories/${id}`);
  }
}

export async function listPublicBlogPosts(serverNowMs: number): Promise<{
  posts: BlogPost[];
  usingStarterSamples: boolean;
}> {
  try {
    const publishedQuery = query(
      collection(db, 'blogPosts'),
      where('status', '==', 'published'),
      limit(100),
    );
    const scheduledQuery = query(
      collection(db, 'blogPosts'),
      where('status', '==', 'scheduled'),
      where('scheduledAtMs', '>', 0),
      where('scheduledAtMs', '<=', serverNowMs),
      limit(50),
    );

    const [pubSnap, schedSnap] = await Promise.all([
      getDocs(publishedQuery),
      getDocs(scheduledQuery).catch(() => null),
    ]);

    const merged = new Map<string, BlogPost>();
    for (const d of pubSnap.docs) {
      merged.set(d.id, mapPostDoc(d.id, d.data()));
    }
    if (schedSnap) {
      for (const d of schedSnap.docs) {
        merged.set(d.id, mapPostDoc(d.id, d.data()));
      }
    }

    const posts = Array.from(merged.values()).sort((a, b) => {
      if (a.featured !== b.featured) return a.featured ? -1 : 1;
      const aTime = Date.parse(a.publishedAt || a.scheduledFor || '') || a.createdAtMs;
      const bTime = Date.parse(b.publishedAt || b.scheduledFor || '') || b.createdAtMs;
      return bTime - aTime;
    });

    if (posts.length === 0) {
      return { posts: SAMPLE_BLOG_POSTS, usingStarterSamples: true };
    }
    return { posts, usingStarterSamples: false };
  } catch {
    return { posts: SAMPLE_BLOG_POSTS, usingStarterSamples: true };
  }
}

export async function fetchPublicBlogPostBySlug(
  slug: string,
  serverNowMs: number,
): Promise<{ post: BlogPost | null; isStarterFallback: boolean }> {
  const cleanSlug = slug.trim().toLowerCase();
  if (!cleanSlug) return { post: null, isStarterFallback: false };

  try {
    const pubQuery = query(
      collection(db, 'blogPosts'),
      where('status', '==', 'published'),
      where('slug', '==', cleanSlug),
      limit(1),
    );
    const pubSnap = await getDocs(pubQuery);
    if (!pubSnap.empty) {
      const d = pubSnap.docs[0];
      return { post: mapPostDoc(d.id, d.data()), isStarterFallback: false };
    }

    const schedQuery = query(
      collection(db, 'blogPosts'),
      where('status', '==', 'scheduled'),
      where('slug', '==', cleanSlug),
      where('scheduledAtMs', '>', 0),
      where('scheduledAtMs', '<=', serverNowMs),
      limit(1),
    );
    const schedSnap = await getDocs(schedQuery).catch(() => null);
    if (schedSnap && !schedSnap.empty) {
      const d = schedSnap.docs[0];
      return { post: mapPostDoc(d.id, d.data()), isStarterFallback: false };
    }

    // Only fall back to starter sample articles if Firestore has zero published posts yet
    const anyPubSnap = await getDocs(
      query(collection(db, 'blogPosts'), where('status', '==', 'published'), limit(1)),
    );
    if (anyPubSnap.empty) {
      const sample = SAMPLE_BLOG_POSTS.find((p) => p.slug === cleanSlug) ?? null;
      return { post: sample, isStarterFallback: Boolean(sample) };
    }
    return { post: null, isStarterFallback: false };
  } catch {
    const sample = SAMPLE_BLOG_POSTS.find((p) => p.slug === cleanSlug) ?? null;
    return { post: sample, isStarterFallback: Boolean(sample) };
  }
}

export async function listBlogPostsAdmin(): Promise<BlogPost[]> {
  try {
    const q = query(collection(db, 'blogPosts'), limit(200));
    const snap = await getDocs(q);
    return snap.docs
      .map((d) => mapPostDoc(d.id, d.data()))
      .sort((a, b) => b.updatedAtMs - a.updatedAtMs);
  } catch (err) {
    handleFirestoreError(err, OperationType.LIST, 'blogPosts');
  }
}

export async function saveBlogPost(
  input: Omit<BlogPost, 'id' | 'createdAtMs' | 'updatedAtMs'>,
  existingId?: string,
): Promise<string> {
  const scheduledAtMs =
    input.status === 'scheduled' && input.scheduledFor
      ? Math.max(0, Date.parse(input.scheduledFor) || 0)
      : 0;
  const readingTimeMinutes =
    input.readingTimeMinutes > 0
      ? input.readingTimeMinutes
      : estimateReadingTimeMinutes(input.content);

  const normalizedPublishedAt =
    input.status === 'published' && !input.publishedAt
      ? new Date().toISOString()
      : input.publishedAt;

  const parsed = blogPostSchema.parse({
    ...input,
    readingTimeMinutes,
    scheduledAtMs,
    publishedAt: normalizedPublishedAt,
  });

  const id = existingId?.trim() || parsed.slug || `post-${Date.now()}`;
  const ref = doc(db, 'blogPosts', id);

  try {
    const existingSnap = await getDoc(ref);
    if (existingSnap.exists()) {
      await setDoc(ref, {
        ...parsed,
        createdAt: existingSnap.data().createdAt ?? serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(ref, {
        ...parsed,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return id;
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, `blogPosts/${id}`);
  }
}

export async function deleteBlogPost(id: string): Promise<void> {
  try {
    await deleteDoc(doc(db, 'blogPosts', id));
  } catch (err) {
    handleFirestoreError(err, OperationType.DELETE, `blogPosts/${id}`);
  }
}

export async function fetchBlogAuthorSettings(): Promise<BlogAuthorProfile> {
  try {
    const snap = await getDoc(doc(db, 'blogSettings', 'author'));
    if (!snap.exists()) return DEFAULT_AUTHOR_PROFILE;
    const data = snap.data();
    return {
      name: typeof data.name === 'string' && data.name ? data.name : DEFAULT_AUTHOR_PROFILE.name,
      brand:
        typeof data.brand === 'string' && data.brand ? data.brand : DEFAULT_AUTHOR_PROFILE.brand,
      role: typeof data.role === 'string' && data.role ? data.role : DEFAULT_AUTHOR_PROFILE.role,
      bio: typeof data.bio === 'string' ? data.bio : DEFAULT_AUTHOR_PROFILE.bio,
      avatarUrl: typeof data.avatarUrl === 'string' ? data.avatarUrl : '',
      profileUrl:
        typeof data.profileUrl === 'string' ? data.profileUrl : DEFAULT_AUTHOR_PROFILE.profileUrl,
      newsletterHeading:
        typeof data.newsletterHeading === 'string'
          ? data.newsletterHeading
          : DEFAULT_AUTHOR_PROFILE.newsletterHeading,
      newsletterCopy:
        typeof data.newsletterCopy === 'string'
          ? data.newsletterCopy
          : DEFAULT_AUTHOR_PROFILE.newsletterCopy,
      newsletterEnabled: Boolean(data.newsletterEnabled),
    };
  } catch {
    return DEFAULT_AUTHOR_PROFILE;
  }
}

export async function saveBlogAuthorSettings(
  input: BlogAuthorProfile,
): Promise<void> {
  const parsed = blogAuthorSchema.parse(input);
  try {
    await setDoc(doc(db, 'blogSettings', 'author'), {
      ...parsed,
      updatedAt: serverTimestamp(),
    });
  } catch (err) {
    handleFirestoreError(err, OperationType.WRITE, 'blogSettings/author');
  }
}

/**
 * Explicit admin action (never called automatically on mount) to seed the
 * 7 initial categories, author defaults, and 3 clearly labeled sample articles.
 */
export async function seedInsightsStarterContent(): Promise<{
  categoriesSeeded: number;
  postsSeeded: number;
}> {
  let categoriesSeeded = 0;
  let postsSeeded = 0;

  for (const cat of INITIAL_BLOG_CATEGORIES) {
    const ref = doc(db, 'blogCategories', cat.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await setDoc(ref, {
        name: cat.name,
        slug: cat.slug,
        description: cat.description,
        sortOrder: cat.sortOrder,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
      categoriesSeeded += 1;
    }
  }

  const authorRef = doc(db, 'blogSettings', 'author');
  const authorSnap = await getDoc(authorRef);
  if (!authorSnap.exists()) {
    await setDoc(authorRef, {
      ...DEFAULT_AUTHOR_PROFILE,
      updatedAt: serverTimestamp(),
    });
  }

  for (const post of SAMPLE_BLOG_POSTS) {
    const ref = doc(db, 'blogPosts', post.id);
    const snap = await getDoc(ref);
    if (!snap.exists()) {
      await saveBlogPost(
        {
          title: post.title,
          slug: post.slug,
          excerpt: post.excerpt,
          content: post.content,
          featuredImage: post.featuredImage,
          featuredImageAlt: post.featuredImageAlt,
          authorName: post.authorName,
          categoryId: post.categoryId,
          categoryName: post.categoryName,
          categorySlug: post.categorySlug,
          format: post.format,
          status: post.status,
          featured: post.featured,
          readingTimeMinutes: post.readingTimeMinutes,
          publishedAt: post.publishedAt,
          scheduledFor: post.scheduledFor,
          scheduledAtMs: post.scheduledAtMs,
          seoTitle: post.seoTitle,
          seoDescription: post.seoDescription,
          canonicalUrl: post.canonicalUrl,
          ogTitle: post.ogTitle,
          ogDescription: post.ogDescription,
          ogImage: post.ogImage,
          videoEmbedUrl: post.videoEmbedUrl,
          relatedSlugs: post.relatedSlugs,
          portfolioSlugs: post.portfolioSlugs,
          serviceKeys: post.serviceKeys,
          resourceUrl: post.resourceUrl,
          resourceLabel: post.resourceLabel,
          isSample: true,
        },
        post.id,
      );
      postsSeeded += 1;
    }
  }

  return { categoriesSeeded, postsSeeded };
}
