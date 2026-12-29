export type ProjectFormat = 'short' | 'long';
export type ProjectTone = 'ink' | 'blue' | 'silver';

export interface ProjectItem {
  slug: string;
  title: string;
  category: string;
  format: ProjectFormat;
  tone: ProjectTone;
  number: string;
  poster?: string;
  video?: string;
}

export const PROJECTS: ProjectItem[] = [
  {
    slug: 'short-form-story',
    title: 'Short-form story',
    category: 'Social storytelling',
    format: 'short',
    tone: 'ink',
    number: '01',
    poster: '/src/assets/images/short_form_reel_1797792819473.jpg',
    video: '/videos/short-form/short-1.mp4',
  },
  {
    slug: 'brand-in-motion',
    title: 'Brand in motion',
    category: 'Promotional edit',
    format: 'long',
    tone: 'blue',
    number: '02',
    poster: '/src/assets/images/brand_motion_still_1797792819483.jpg',
    video: '/videos/long-form/long-1.mp4',
  },
  {
    slug: 'the-creator-cut',
    title: 'The creator cut',
    category: 'YouTube content',
    format: 'long',
    tone: 'silver',
    number: '03',
    poster: '/src/assets/images/creator_cut_suite_1797792818380.jpg',
    video: '/videos/long-form/long-2.mp4',
  },
  {
    slug: 'rhythm-and-cuts',
    title: 'Rhythm & cuts',
    category: 'Instagram Reel',
    format: 'short',
    tone: 'blue',
    number: '04',
    video: '/videos/short-form/short-2.mp4',
  },
  {
    slug: 'a-fresh-perspective',
    title: 'A fresh perspective',
    category: 'YouTube Short',
    format: 'short',
    tone: 'silver',
    number: '05',
    video: '/videos/short-form/short-3.mp4',
  },
  {
    slug: 'the-social-edit',
    title: 'The social edit',
    category: 'Social advertisement',
    format: 'short',
    tone: 'ink',
    number: '06',
    video: '/videos/short-form/short-4.mp4',
  },
  {
    slug: 'kinetic-cut',
    title: 'Kinetic cut',
    category: 'TikTok edit',
    format: 'short',
    tone: 'blue',
    number: '08',
    video: '/videos/short-form/short-5.mp4',
  },
];export const PROJECTS: ProjectItem[] = [
  {
    slug: 'short-form-story',
    title: 'Short-form story',
    category: 'Social storytelling',
    format: 'short',
    tone: 'ink',
    number: '01',
    poster: '/src/assets/images/short_form_reel_1797792819473.jpg',
    video: '/videos/short-form/short-1.mp4',
  },
  {
    slug: 'brand-in-motion',
    title: 'Brand in motion',
    category: 'Promotional edit',
    format: 'long',
    tone: 'blue',
    number: '02',
    poster: '/src/assets/images/brand_motion_still_1797792819483.jpg',
    video: '/videos/long-form/long-1.mp4',
  },
  {
    slug: 'the-creator-cut',
    title: 'The creator cut',
    category: 'YouTube content',
    format: 'long',
    tone: 'silver',
    number: '03',
    poster: '/src/assets/images/creator_cut_suite_1797792818380.jpg',
    video: '/videos/long-form/long-2.mp4',
  },
  {
    slug: 'rhythm-and-cuts',
    title: 'Rhythm & cuts',
    category: 'Instagram Reel',
    format: 'short',
    tone: 'blue',
    number: '04',
    video: '/videos/short-form/short-2.mp4',
  },
  {
    slug: 'a-fresh-perspective',
    title: 'A fresh perspective',
    category: 'YouTube Short',
    format: 'short',
    tone: 'silver',
    number: '05',
    video: '/videos/short-form/short-3.mp4',
  },
  {
    slug: 'the-social-edit',
    title: 'The social edit',
    category: 'Social advertisement',
    format: 'short',
    tone: 'ink',
    number: '06',
    video: '/videos/short-form/short-4.mp4',
  },
  {
    slug: 'kinetic-cut',
    title: 'Kinetic cut',
    category: 'TikTok edit',
    format: 'short',
    tone: 'blue',
    number: '08',
    video: '/videos/short-form/short-5.mp4',
  },
];

export interface ServiceItem {
  title: string;
  description: string;
  deliverables: string;
}

export const SERVICES: ServiceItem[] = [
  {
    title: 'Short-form video editing',
    description: 'A clear idea. A compelling hook. Every second considered.',
    deliverables: 'Reels · Shorts · TikTok edits',
  },
  {
    title: 'Long-form video editing',
    description:
      'Thoughtful structure and a natural rhythm that keep the story moving.',
    deliverables: 'YouTube · Interviews · Educational videos',
  },
  {
    title: 'Social media video content',
    description: 'Platform-conscious edits that feel at home in the feed.',
    deliverables: 'Social content · Captions · Platform adaptations',
  },
  {
    title: 'Promotional video editing',
    description:
      'Bring the message into focus with purposeful visuals and sound.',
    deliverables: 'Brand films · Product edits · Promotional content',
  },
  {
    title: 'Visual storytelling',
    description:
      'Find the narrative in your footage and shape it into something meaningful.',
    deliverables: 'Narrative development · Pacing · Sound & color',
  },
];

export const PROCESS_STEPS: [string, string][] = [
  ['Discover', 'Understand your goals, audience, message, and requirements.'],
  [
    'Strategize',
    'Develop a creative direction and plan the visual storytelling approach.',
  ],
  ['Create', 'Organize footage, build the narrative, and shape the edit.'],
  [
    'Refine',
    'Fine-tune pacing, transitions, sound, color, and presentation.',
  ],
  [
    'Deliver',
    'Prepare the final video for your platform, format, and specifications.',
  ],
];

export interface SkillBadge {
  label: string;
  name: string;
  tone: 'dr' | 'pr' | 'ae' | 'ps' | 'ai' | 'ca' | 'cg' | 'cl' | 'au' | 'cc';
  size: number;
  x: number;
  y: number;
}

export const SKILL_BADGES: SkillBadge[] = [
  { label: 'Adobe Premiere Pro', name: 'Premiere Pro', tone: 'pr', size: 1.04, x: 12, y: 23 },
  { label: 'Canva', name: 'Canva', tone: 'ca', size: 0.94, x: 36, y: 18 },
  { label: 'ChatGPT', name: 'ChatGPT', tone: 'cg', size: 1.02, x: 64, y: 18 },
  { label: 'Adobe After Effects', name: 'After Effects', tone: 'ae', size: 1.04, x: 88, y: 23 },
  { label: 'Claude', name: 'Claude', tone: 'cl', size: 1.02, x: 23, y: 52 },
  { label: 'DaVinci Resolve', name: 'DaVinci Resolve', tone: 'dr', size: 1.48, x: 50, y: 49 },
  { label: 'Adobe Audition', name: 'Audition', tone: 'au', size: 0.96, x: 77, y: 52 },
  { label: 'Adobe Photoshop', name: 'Photoshop', tone: 'ps', size: 0.98, x: 17, y: 80 },
  { label: 'CapCut', name: 'CapCut', tone: 'cc', size: 0.94, x: 50, y: 83 },
  { label: 'Adobe Illustrator', name: 'Illustrator', tone: 'ai', size: 0.98, x: 83, y: 80 },
];

export const CASE_STUDY_SECTIONS = [
  {
    title: 'Project overview',
    text: 'The project brief, audience, and goals will be added here.',
  },
  {
    title: 'Creative challenge',
    text: 'The actual creative challenges and requirements will be documented here.',
  },
  {
    title: 'Editing approach',
    text: 'The narrative structure, pacing, and editing process will be described here.',
  },
  {
    title: 'Creative decisions',
    text: 'Decisions about sound, color, transitions, and storytelling will be added here.',
  },
  {
    title: 'Final output',
    text: 'The finished video, delivery formats, and confirmed project outcomes will be added here.',
  },
];

export const CONTACT_COPY = {
  privacy:
    'Your details are used only to reply to this inquiry. You will not be added to any mailing list.',
  success: 'Your message has been received. Thank you for getting in touch.',
  socialHeading: 'Find me elsewhere.',
  socialText: 'Let’s connect, collaborate, and share creative ideas.',
};

export const SOCIAL_PLATFORMS = [
  { key: 'instagram', label: 'Instagram' },
  { key: 'linkedin', label: 'LinkedIn' },
  { key: 'facebook', label: 'Facebook' },
  { key: 'behance', label: 'Behance' },
  { key: 'x', label: 'X' },
] as const;

export const DEFAULT_AVAILABILITY_PRESETS = [
  {
    id: 'available-for-work',
    name: 'Available for Work',
    displayText: 'Available for Work',
    indicatorColor: '#22C55E',
    supportingMessage: 'Currently open to new video editing projects.',
    sortOrder: 0,
    isActive: true,
  },
  {
    id: 'available-contract',
    name: 'Contract-Based Work',
    displayText: 'Available for Contract-Based Work',
    indicatorColor: '#22C55E',
    supportingMessage: 'Open to fixed-term and retainer editing contracts.',
    sortOrder: 1,
    isActive: true,
  },
  {
    id: 'available-full-time',
    name: 'Full-Time Work',
    displayText: 'Available for Full-Time Work',
    indicatorColor: '#22C55E',
    supportingMessage: 'Open to full-time video editing roles.',
    sortOrder: 2,
    isActive: true,
  },
  {
    id: 'available-part-time',
    name: 'Part-Time Work',
    displayText: 'Available for Part-Time Work',
    indicatorColor: '#22C55E',
    supportingMessage: 'Open to part-time editing roles and ongoing support.',
    sortOrder: 3,
    isActive: true,
  },
  {
    id: 'available-freelance',
    name: 'Freelance Projects',
    displayText: 'Available for Freelance Projects',
    indicatorColor: '#22C55E',
    supportingMessage: 'Booking short-form and long-form freelance edits.',
    sortOrder: 4,
    isActive: true,
  },
  {
    id: 'limited-availability',
    name: 'Limited Availability',
    displayText: 'Limited Availability',
    indicatorColor: '#EAB308',
    supportingMessage: 'Taking select monthly collaborations only.',
    sortOrder: 5,
    isActive: true,
  },
  {
    id: 'currently-unavailable',
    name: 'Currently Unavailable',
    displayText: 'Currently Unavailable',
    indicatorColor: '#EF4444',
    supportingMessage: 'Booked at capacity — feel free to send a note for upcoming dates.',
    sortOrder: 6,
    isActive: true,
  },
];
