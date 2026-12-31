export type ArticleFormat =
  | 'article'
  | 'tutorial'
  | 'case-study'
  | 'breakdown'
  | 'resource';

export type ArticleStatus = 'draft' | 'published' | 'scheduled';

export interface BlogCategory {
  id: string;
  name: string;
  slug: string;
  description: string;
  sortOrder: number;
}

export interface BlogAuthorProfile {
  name: string;
  brand: string;
  role: string;
  bio: string;
  avatarUrl: string;
  profileUrl: string;
  newsletterHeading: string;
  newsletterCopy: string;
  newsletterEnabled: boolean;
}

export interface BlogPost {
  id: string;
  title: string;
  slug: string;
  excerpt: string;
  content: string;
  featuredImage: string;
  featuredImageAlt: string;
  authorName: string;
  categoryId: string;
  categoryName: string;
  categorySlug: string;
  format: ArticleFormat;
  status: ArticleStatus;
  featured: boolean;
  readingTimeMinutes: number;
  publishedAt: string;
  scheduledFor: string;
  scheduledAtMs: number;
  seoTitle: string;
  seoDescription: string;
  canonicalUrl: string;
  ogTitle: string;
  ogDescription: string;
  ogImage: string;
  videoEmbedUrl: string;
  relatedSlugs: string[];
  portfolioSlugs: string[];
  serviceKeys: string[];
  resourceUrl: string;
  resourceLabel: string;
  isSample: boolean;
  createdAtMs: number;
  updatedAtMs: number;
}

export const SITE_BRAND = 'aqeel creates';
export const SITE_AUTHOR = 'Aqeel Ahmad';
export const SITE_ROLE = 'Video Editor';

export const INSIGHTS_HERO = {
  eyebrow: 'Insights · Journal & craft',
  heading: 'Ideas worth watching',
  subtitle:
    'Thoughts, techniques, creative processes, and insights into the art of video editing and visual storytelling.',
};

export const ARTICLE_FORMATS: { value: ArticleFormat; label: string }[] = [
  { value: 'article', label: 'Article' },
  { value: 'tutorial', label: 'Editing Tutorial' },
  { value: 'case-study', label: 'Case Study' },
  { value: 'breakdown', label: 'Video Breakdown' },
  { value: 'resource', label: 'Resource Guide' },
];

export const INTERNAL_SERVICE_LINKS = [
  {
    key: 'short-form',
    label: 'Short-form video editing',
    description: 'Reels, Shorts, and TikTok edits engineered for clarity and retention.',
    href: '/#short-form',
  },
  {
    key: 'long-form',
    label: 'Long-form video editing',
    description: 'YouTube stories, interviews, and educational edits with natural pacing.',
    href: '/#long-form',
  },
  {
    key: 'services',
    label: 'Creative editing services',
    description: 'Explore full-scope video editing and storytelling deliverables.',
    href: '/services',
  },
  {
    key: 'work',
    label: 'Portfolio projects',
    description: 'Browse selected short-form and long-form video edits.',
    href: '/work',
  },
  {
    key: 'contact',
    label: 'Start a project',
    description: 'Check current availability and send a project brief.',
    href: '/contact',
  },
] as const;

export const DEFAULT_AUTHOR_PROFILE: BlogAuthorProfile = {
  name: SITE_AUTHOR,
  brand: SITE_BRAND,
  role: SITE_ROLE,
  bio: 'Aqeel Ahmad is an independent video editor behind aqeel creates, focused on shaping short-form and long-form stories with thoughtful pacing, clean visual rhythm, and purposeful sound design.',
  avatarUrl: '',
  profileUrl: '/about',
  newsletterHeading: 'New notes from the timeline',
  newsletterCopy:
    'Occasional thoughts on pacing, storytelling, and post-production craft. No spam or busy digests.',
  newsletterEnabled: false,
};

export const INITIAL_BLOG_CATEGORIES: BlogCategory[] = [
  {
    id: 'video-editing',
    name: 'Video Editing',
    slug: 'video-editing',
    description: 'Core craft, workflow habits, and practical post-production thinking.',
    sortOrder: 0,
  },
  {
    id: 'long-form-video',
    name: 'Long-Form',
    slug: 'long-form-video',
    description: 'Structure, pacing, and narrative clarity for YouTube and interviews.',
    sortOrder: 1,
  },
  {
    id: 'short-form-video',
    name: 'Short-Form',
    slug: 'short-form-video',
    description: 'Reels, Shorts, and TikTok edits designed to hook without gimmicks.',
    sortOrder: 2,
  },
  {
    id: 'business-marketing',
    name: 'Business & Marketing',
    slug: 'business-marketing',
    description: 'How thoughtful editing supports brand trust, conversions, and growth.',
    sortOrder: 3,
  },
  {
    id: 'storytelling',
    name: 'Storytelling',
    slug: 'storytelling',
    description: 'Narrative structure, emotional beats, pacing, and viewer engagement.',
    sortOrder: 4,
  },
  {
    id: 'sound-design',
    name: 'Sound Design',
    slug: 'sound-design',
    description: 'Music timing, dialogue polish, room tone, and subtle audio layering.',
    sortOrder: 5,
  },
  {
    id: 'behind-the-scenes',
    name: 'Behind the Scenes',
    slug: 'behind-the-scenes',
    description: 'Timeline breakdowns, creative decisions, and project notes.',
    sortOrder: 6,
  },
  {
    id: 'editing-tutorials',
    name: 'Editing Tutorials',
    slug: 'editing-tutorials',
    description: 'Actionable walkthroughs and techniques you can apply immediately.',
    sortOrder: 7,
  },
];

/**
 * Clearly labeled starter sample articles displayed before live Firestore posts
 * are published, and optionally imported via the one-click starter button in Admin.
 */
export const SAMPLE_BLOG_POSTS: BlogPost[] = [
  {
    id: 'pacing-that-respects-the-viewer',
    title: 'Sample: Pacing That Respects the Viewer',
    slug: 'pacing-that-respects-the-viewer',
    excerpt:
      'Why restraint, rhythm, and well-timed pauses keep audiences watching longer than constant jump cuts.',
    content: `> This is a clearly labeled starter sample article. Edit or replace it anytime from Studio Admin → Insights.

## Why fast cuts are not the same as good pacing

In modern video editing, it is easy to confuse speed with momentum. Removing every pause can create energy for the first five seconds, yet over a full video it often flattens emotion and makes important ideas blur together.

Real pacing is about contrast. A tight sequence of cuts hits harder when it follows a quiet beat that gave the viewer room to breathe.

## Three checks I run on every rough cut

Before touching transitions or color, I watch the timeline once with no music and check three things:

- Does the opening sentence earn the next ten seconds?
- Where does a visual change clarify the idea instead of distracting from it?
- Which pause actually carries weight and deserves to stay?

![Minimalist editing console illuminated with electric-blue light](/assets/insights/pacing-editorial.jpg)

### Letting sound guide the cut

Often the cleanest edit starts with your eyes closed. Listen to how a speaker breathes between points, notice where a sentence lands naturally, and let room tone bridge transitions so cuts feel invisible rather than mechanical.

## Bringing rhythm into business and creator videos

Whether you are shaping a ten-minute YouTube essay or a promotional brand edit, clarity beats spectacle. When viewers never feel rushed or lost, trust builds quietly in the background.`,
    featuredImage: '/assets/insights/pacing-editorial.jpg',
    featuredImageAlt:
      'Minimalist dark video editing console with a subtle electric-blue rim light representing timeline pacing',
    authorName: SITE_AUTHOR,
    categoryId: 'long-form-video',
    categoryName: 'Long-Form Video',
    categorySlug: 'long-form-video',
    format: 'article',
    status: 'published',
    featured: true,
    readingTimeMinutes: 3,
    publishedAt: '2026-12-15T09:00:00.000Z',
    scheduledFor: '',
    scheduledAtMs: 0,
    seoTitle: 'Pacing That Respects the Viewer | aqeel creates',
    seoDescription:
      'Sample article exploring how restraint, rhythm, and well-timed pauses improve retention in long-form video editing.',
    canonicalUrl: '',
    ogTitle: 'Pacing That Respects the Viewer | aqeel creates',
    ogDescription:
      'How contrast, pauses, and audio rhythm keep viewers engaged longer than constant jump cuts.',
    ogImage: '/assets/insights/pacing-editorial.jpg',
    videoEmbedUrl: '',
    relatedSlugs: [
      'structuring-a-three-second-hook',
      'invisible-sound-design-checklist',
    ],
    portfolioSlugs: ['brand-in-motion', 'the-creator-cut'],
    serviceKeys: ['long-form', 'services', 'contact'],
    resourceUrl: '',
    resourceLabel: '',
    isSample: true,
    createdAtMs: Date.parse('2026-12-15T09:00:00.000Z'),
    updatedAtMs: Date.parse('2026-12-15T09:00:00.000Z'),
  },
  {
    id: 'structuring-a-three-second-hook',
    title: 'Sample: Structuring a Clean Three-Second Hook',
    slug: 'structuring-a-three-second-hook',
    excerpt:
      'A practical framework for opening Reels, Shorts, and TikTok edits with immediate clarity and zero clutter.',
    content: `> This is a clearly labeled starter sample article. Edit or replace it anytime from Studio Admin → Insights.

## Start inside the tension

Viewers decide whether to stay within moments. A greeting or logo animation asks for patience you have not earned yet. Instead, open on the question, contrast, or visual payoff that defines the story.

## Aligning frame, caption, and audio

A clean short-form hook does not rely on loud sound effects. It works because three signals reinforce the exact same idea:

1. A decisive first frame with motion or clear subject focus.
2. Short, legible on-screen text placed safely inside platform margins.
3. A direct opening line free of filler words.

## Testing rhythm before polishing

Before spending an hour tweaking keyframes, watch your first five seconds on mute. If the promise is still clear, the edit is built on solid ground.`,
    featuredImage: '/assets/insights/shortform-hook.jpg',
    featuredImageAlt:
      'Floating dark glass smartphone frame over white and black architectural blocks with electric-blue light lines',
    authorName: SITE_AUTHOR,
    categoryId: 'short-form-video',
    categoryName: 'Short-Form Video',
    categorySlug: 'short-form-video',
    format: 'breakdown',
    status: 'published',
    featured: false,
    readingTimeMinutes: 2,
    publishedAt: '2026-12-10T09:00:00.000Z',
    scheduledFor: '',
    scheduledAtMs: 0,
    seoTitle: 'Structuring a Clean Three-Second Hook | aqeel creates',
    seoDescription:
      'Sample guide to opening short-form Reels, Shorts, and TikTok edits with clarity instead of clutter.',
    canonicalUrl: '',
    ogTitle: 'Structuring a Clean Three-Second Hook | aqeel creates',
    ogDescription:
      'Align frame, caption, and audio so short-form edits earn attention cleanly.',
    ogImage: '/assets/insights/shortform-hook.jpg',
    videoEmbedUrl: '',
    relatedSlugs: [
      'pacing-that-respects-the-viewer',
      'invisible-sound-design-checklist',
    ],
    portfolioSlugs: ['short-form-story', 'rhythm-and-cuts'],
    serviceKeys: ['short-form', 'contact'],
    resourceUrl: '',
    resourceLabel: '',
    isSample: true,
    createdAtMs: Date.parse('2026-12-10T09:00:00.000Z'),
    updatedAtMs: Date.parse('2026-12-10T09:00:00.000Z'),
  },
  {
    id: 'invisible-sound-design-checklist',
    title: 'Sample: The Invisible Sound Design Checklist',
    slug: 'invisible-sound-design-checklist',
    excerpt:
      'Subtle risers, room tone, and dialogue polish that elevate the feel of an edit without calling attention to themselves.',
    content: `> This is a clearly labeled starter sample article. Edit or replace it anytime from Studio Admin → Insights.

## Why viewers feel audio before they notice visuals

Audiences forgive slightly imperfect lighting far faster than harsh or uneven dialogue. Clean sound gives every cut weight, polish, and emotional grounding.

## Four quiet layers that finish an edit

- Consistent dialogue loudness across every scene and camera angle.
- Subtle ambient bed or room tone to prevent jarring digital silence.
- Purposeful micro-transitions positioned just under visual changes.
- Intentional music ducking so voice always stays effortless to follow.

### The phone-speaker pass

Always do one final listen at low volume on ordinary speakers. If every word cuts through cleanly without relying on studio headphones, the mix is ready for delivery.`,
    featuredImage: '/assets/insights/sound-design.jpg',
    featuredImageAlt:
      'Brushed black studio headphones beside sculptural electric-blue soundwave light streaks on a dark grid surface',
    authorName: SITE_AUTHOR,
    categoryId: 'sound-design',
    categoryName: 'Sound Design',
    categorySlug: 'sound-design',
    format: 'tutorial',
    status: 'published',
    featured: false,
    readingTimeMinutes: 2,
    publishedAt: '2026-12-05T09:00:00.000Z',
    scheduledFor: '',
    scheduledAtMs: 0,
    seoTitle: 'The Invisible Sound Design Checklist | aqeel creates',
    seoDescription:
      'Sample checklist covering room tone, dialogue balance, and subtle transitions for polished video editing.',
    canonicalUrl: '',
    ogTitle: 'The Invisible Sound Design Checklist | aqeel creates',
    ogDescription:
      'Four quiet audio layers that make every edit feel refined and cohesive.',
    ogImage: '/assets/insights/sound-design.jpg',
    videoEmbedUrl: '',
    relatedSlugs: [
      'pacing-that-respects-the-viewer',
      'structuring-a-three-second-hook',
    ],
    portfolioSlugs: ['brand-in-motion', 'short-form-story'],
    serviceKeys: ['services', 'long-form', 'contact'],
    resourceUrl: '',
    resourceLabel: '',
    isSample: true,
    createdAtMs: Date.parse('2026-12-05T09:00:00.000Z'),
    updatedAtMs: Date.parse('2026-12-05T09:00:00.000Z'),
  },
];
