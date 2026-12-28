/* ==========================================================================
   FILE: vite.config.ts
   ========================================================================== */
import tailwindcss from '@tailwindcss/vite';
import react from '@vitejs/plugin-react';
import fs from 'fs';
import path from 'path';
import {defineConfig} from 'vite';

export default defineConfig(() => {
  return {
    plugins: [
      react(),
      tailwindcss(),
      // Copies src/assets into dist/ so root-relative URLs like
      // "/src/assets/images/..." (e.g. generate_image output) still resolve
      // in production builds. Do not remove.
      {
        name: 'copy-unbundled-src-assets',
        apply: 'build',
        closeBundle(error?: Error): void {
          if (error) {
            return;
          }
          const distDir = path.resolve(__dirname, 'dist');
          const srcAssets = path.resolve(__dirname, 'src/assets');
          const distAssets = path.resolve(distDir, 'src/assets');
          if (fs.existsSync(distDir) && fs.existsSync(srcAssets)) {
            fs.cpSync(srcAssets, distAssets, {recursive: true, force: true});
          }
        },
      },
    ],
    // Pre-bundle pre-installed React hook libraries at boot so lazy discovery
    // with HMR disabled cannot split React across mismatched .vite/deps hashes.
    optimizeDeps: {
      include: ['react', 'react-dom', 'react-dom/client', 'lucide-react'],
    },
    resolve: {
      dedupe: ['react', 'react-dom'],
      alias: {
        '@': path.resolve(__dirname, '.'),
      },
    },
    server: {
      // HMR is disabled in AI Studio via DISABLE_HMR env var.
      // Do not modify—file watching is disabled to prevent flickering during agent edits.
      hmr: process.env.DISABLE_HMR !== 'true',
      // Disable file watching when DISABLE_HMR is true to save CPU during agent edits.
      watch: process.env.DISABLE_HMR === 'true' ? null : {},
    },
  };
});


/* ==========================================================================
   FILE: server.ts
   ========================================================================== */
import 'dotenv/config';
import express from 'express';
import fs from 'fs';
import path from 'path';
import { fileURLToPath } from 'url';
import { z } from 'zod';

const __filename = fileURLToPath(import.meta.url);
const __dirname = path.dirname(__filename);

const PORT = Number(process.env.PORT ?? 3000);
const IS_PROD = process.env.NODE_ENV === 'production';

const PROJECT_TYPES = [
  'Short-form video',
  'Long-form video',
  'Social media content',
  'Promotional video',
  'Visual storytelling',
  'Something else',
] as const;

const notifyPayloadSchema = z.object({
  idempotencyKey: z
    .string()
    .trim()
    .min(1)
    .max(80)
    .regex(/^[a-zA-Z0-9_-]+$/),
  fullName: z.string().trim().min(1).max(120),
  email: z
    .string()
    .trim()
    .min(3)
    .max(200)
    .regex(/^[^\s@]+@[^\s@]+\.[^\s@]+$/),
  company: z.string().trim().max(120).optional().default(''),
  website: z
    .string()
    .trim()
    .max(300)
    .refine((v) => v === '' || /^https?:\/\/.+/.test(v))
    .optional()
    .default(''),
  projectType: z.enum(PROJECT_TYPES),
  collaboration: z.string().trim().max(80).optional().default(''),
  budget: z.string().trim().max(120).optional().default(''),
  message: z.string().trim().min(1).max(5000),
});

function escapeHtml(value: string): string {
  return value
    .replace(/&/g, '&amp;')
    .replace(/</g, '&lt;')
    .replace(/>/g, '&gt;')
    .replace(/"/g, '&quot;')
    .replace(/'/g, '&#39;');
}

// Bounded in-memory deduplication & basic per-IP rate limiting for email notifications.
const sentKeys = new Set<string>();
const rateBuckets = new Map<string, { count: number; resetAt: number }>();

function checkRateLimit(ip: string): boolean {
  const now = Date.now();
  const windowMs = 10 * 60 * 1000;
  const maxRequests = 10;
  const existing = rateBuckets.get(ip);
  if (!existing || now > existing.resetAt) {
    rateBuckets.set(ip, { count: 1, resetAt: now + windowMs });
    return true;
  }
  if (existing.count >= maxRequests) return false;
  existing.count += 1;
  return true;
}

function rememberSentKey(key: string): void {
  if (sentKeys.size >= 500) {
    const first = sentKeys.values().next().value;
    if (first) sentKeys.delete(first);
  }
  sentKeys.add(key);
}

async function startServer() {
  const app = express();
  app.set('trust proxy', 1);
  app.use(express.json({ limit: '64kb' }));

  app.get('/api/time', (_req, res) => {
    const now = Date.now();
    res.setHeader('Cache-Control', 'no-store');
    res.json({ now, iso: new Date(now).toISOString() });
  });

  app.get('/api/email/status', (_req, res) => {
    const configured = Boolean(
      process.env.RESEND_API_KEY?.trim() && process.env.NOTIFICATION_EMAIL?.trim(),
    );
    res.setHeader('Cache-Control', 'no-store');
    res.json({
      configured,
      provider: 'resend',
      recipientConfigured: Boolean(process.env.NOTIFICATION_EMAIL?.trim()),
      fromConfigured: Boolean(process.env.RESEND_FROM_EMAIL?.trim()),
    });
  });

  app.post('/api/inquiries/notify', async (req, res) => {
    const clientIp = req.ip || 'unknown';
    if (!checkRateLimit(clientIp)) {
      res.status(429).json({
        configured: false,
        sent: false,
        error: 'Too many notification requests. Please wait a few minutes.',
      });
      return;
    }

    const parsed = notifyPayloadSchema.safeParse(req.body);
    if (!parsed.success) {
      res.status(400).json({
        configured: false,
        sent: false,
        error: 'Invalid inquiry payload.',
      });
      return;
    }

    const data = parsed.data;
    if (sentKeys.has(data.idempotencyKey)) {
      res.json({ configured: true, sent: true, duplicate: true });
      return;
    }

    const apiKey = process.env.RESEND_API_KEY?.trim();
    const toEmail = process.env.NOTIFICATION_EMAIL?.trim();
    const fromEmail =
      process.env.RESEND_FROM_EMAIL?.trim() || 'onboarding@resend.dev';

    if (!apiKey || !toEmail) {
      res.status(200).json({
        configured: false,
        sent: false,
        message:
          'Email notifications are not configured yet. Set RESEND_API_KEY and NOTIFICATION_EMAIL on the server to enable delivery.',
      });
      return;
    }

    const subject = `New project inquiry from ${data.fullName} — ${data.projectType}`;
    const html = `
      <div style="font-family: sans-serif; color: #111; line-height: 1.5; max-width: 600px;">
        <h2 style="margin: 0 0 12px;">New inquiry on aqeel creates</h2>
        <table style="border-collapse: collapse; width: 100%; margin-bottom: 16px;">
          <tr><td style="padding: 6px 0; color: #666; width: 160px;">Name</td><td style="padding: 6px 0;"><strong>${escapeHtml(data.fullName)}</strong></td></tr>
          <tr><td style="padding: 6px 0; color: #666;">Email</td><td style="padding: 6px 0;"><a href="mailto:${escapeHtml(data.email)}">${escapeHtml(data.email)}</a></td></tr>
          ${data.company ? `<tr><td style="padding: 6px 0; color: #666;">Company</td><td style="padding: 6px 0;">${escapeHtml(data.company)}</td></tr>` : ''}
          ${data.website ? `<tr><td style="padding: 6px 0; color: #666;">Website</td><td style="padding: 6px 0;"><a href="${escapeHtml(data.website)}">${escapeHtml(data.website)}</a></td></tr>` : ''}
          <tr><td style="padding: 6px 0; color: #666;">Project type</td><td style="padding: 6px 0;">${escapeHtml(data.projectType)}</td></tr>
          ${data.collaboration ? `<tr><td style="padding: 6px 0; color: #666;">Collaboration</td><td style="padding: 6px 0;">${escapeHtml(data.collaboration)}</td></tr>` : ''}
          ${data.budget ? `<tr><td style="padding: 6px 0; color: #666;">Budget range</td><td style="padding: 6px 0;">${escapeHtml(data.budget)}</td></tr>` : ''}
        </table>
        <div style="border-top: 1px solid #e5e5e5; padding-top: 12px;">
          <p style="margin: 0 0 6px; color: #666; font-size: 13px;">Project details</p>
          <p style="margin: 0; white-space: pre-wrap;">${escapeHtml(data.message)}</p>
        </div>
      </div>
    `;

    try {
      const resendRes = await fetch('https://api.resend.com/emails', {
        method: 'POST',
        headers: {
          Authorization: `Bearer ${apiKey}`,
          'Content-Type': 'application/json',
        },
        body: JSON.stringify({
          from: fromEmail,
          to: [toEmail],
          reply_to: data.email,
          subject,
          html,
        }),
      });

      if (!resendRes.ok) {
        res.status(502).json({
          configured: true,
          sent: false,
          error: 'Email provider rejected the notification request.',
        });
        return;
      }

      rememberSentKey(data.idempotencyKey);
      res.json({ configured: true, sent: true });
    } catch {
      res.status(502).json({
        configured: true,
        sent: false,
        error: 'Could not reach the email provider.',
      });
    }
  });

  if (!IS_PROD) {
    const { createServer } = await import('vite');
    const vite = await createServer({
      server: { middlewareMode: true },
      appType: 'spa',
    });
    app.use(vite.middlewares);
  } else {
    const distDir = path.resolve(__dirname, 'dist');
    app.use(express.static(distDir));
    app.get('*', (_req, res) => {
      const indexFile = path.join(distDir, 'index.html');
      if (fs.existsSync(indexFile)) {
        res.sendFile(indexFile);
      } else {
        res.status(404).send('Build output not found.');
      }
    });
  }

  app.listen(PORT, '0.0.0.0', () => {
    console.log(`Server listening on http://localhost:${PORT}`);
  });
}

startServer().catch((err) => {
  console.error('Failed to start server:', err);
  process.exit(1);
});


/* ==========================================================================
   FILE: src/data/portfolio.ts
   ========================================================================== */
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
  },
  {
    slug: 'brand-in-motion',
    title: 'Brand in motion',
    category: 'Promotional edit',
    format: 'long',
    tone: 'blue',
    number: '02',
    poster: '/src/assets/images/brand_motion_still_1797792819483.jpg',
  },
  {
    slug: 'the-creator-cut',
    title: 'The creator cut',
    category: 'YouTube content',
    format: 'long',
    tone: 'silver',
    number: '03',
    poster: '/src/assets/images/creator_cut_suite_1797792818380.jpg',
  },
  {
    slug: 'rhythm-and-cuts',
    title: 'Rhythm & cuts',
    category: 'Instagram Reel',
    format: 'short',
    tone: 'blue',
    number: '04',
  },
  {
    slug: 'a-fresh-perspective',
    title: 'A fresh perspective',
    category: 'YouTube Short',
    format: 'short',
    tone: 'silver',
    number: '05',
  },
  {
    slug: 'the-social-edit',
    title: 'The social edit',
    category: 'Social advertisement',
    format: 'short',
    tone: 'ink',
    number: '06',
  },
  {
    slug: 'a-story-unfolds',
    title: 'A story unfolds',
    category: 'Educational video',
    format: 'long',
    tone: 'ink',
    number: '07',
  },
  {
    slug: 'kinetic-cut',
    title: 'Kinetic cut',
    category: 'TikTok edit',
    format: 'short',
    tone: 'blue',
    number: '08',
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


/* ==========================================================================
   FILE: src/data/contactConfig.ts
   ========================================================================== */
export const TIMEZONE_OPTIONS = [
  { value: 'Asia/Karachi', label: 'Asia/Karachi (PKT, UTC+5)' },
  { value: 'UTC', label: 'UTC (Coordinated Universal Time)' },
  { value: 'Asia/Dubai', label: 'Asia/Dubai (GST, UTC+4)' },
  { value: 'Asia/Kolkata', label: 'Asia/Kolkata (IST, UTC+5:30)' },
  { value: 'Europe/London', label: 'Europe/London (GMT/BST)' },
  { value: 'Europe/Berlin', label: 'Europe/Berlin (CET/CEST)' },
  { value: 'America/New_York', label: 'America/New_York (ET)' },
  { value: 'America/Chicago', label: 'America/Chicago (CT)' },
  { value: 'America/Los_Angeles', label: 'America/Los_Angeles (PT)' },
  { value: 'Asia/Singapore', label: 'Asia/Singapore (SGT, UTC+8)' },
  { value: 'Asia/Tokyo', label: 'Asia/Tokyo (JST, UTC+9)' },
  { value: 'Australia/Sydney', label: 'Australia/Sydney (AET)' },
] as const;

export const INDICATOR_COLOR_PRESETS = [
  { label: 'Available (Green)', value: '#22C55E' },
  { label: 'Limited (Yellow)', value: '#EAB308' },
  { label: 'Unavailable (Red)', value: '#EF4444' },
  { label: 'Unavailable (Gray)', value: '#737373' },
] as const;

export interface ContactFieldConfig {
  label: string;
  placeholder: string;
  required: boolean;
  optionalTag?: string;
}

export const CONTACT_FORM_CONFIG = {
  eyebrow: 'Let’s make something good',
  headingLine1: 'Have a project',
  headingPrefix: 'in',
  headingHighlight: 'mind?',
  subtitle: 'Let’s turn your ideas into something worth watching.',
  tagline: 'Good stories start with a conversation.',
  submitLabel: 'Send message',
  submittingLabel: 'Sending…',
  submittedLabel: 'Message sent',
  sendAnotherLabel: 'Send another inquiry',
  privacyNotice:
    'Your submitted details are used only to respond to this inquiry. You will not be added to any marketing or mailing list.',
  successMessage:
    'Your inquiry has been saved and received. Thank you for getting in touch — I will reply as soon as possible.',
  fields: {
    fullName: {
      label: 'Full Name',
      placeholder: 'Your name',
      required: true,
    } satisfies ContactFieldConfig,
    email: {
      label: 'Email Address',
      placeholder: 'you@example.com',
      required: true,
    } satisfies ContactFieldConfig,
    company: {
      label: 'Company / Organization',
      placeholder: 'Where you work',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    website: {
      label: 'Website / Reference Link',
      placeholder: 'https://',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    projectType: {
      label: 'Project Type',
      placeholder: 'Select project type',
      required: true,
    } satisfies ContactFieldConfig,
    collaboration: {
      label: 'Preferred Collaboration',
      placeholder: 'Select collaboration',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    budget: {
      label: 'Budget Range',
      placeholder: 'Your estimated budget',
      required: false,
      optionalTag: '(optional)',
    } satisfies ContactFieldConfig,
    message: {
      label: 'Project Details',
      placeholder: 'The idea, the vision, the details…',
      required: true,
    } satisfies ContactFieldConfig,
  },
} as const;


/* ==========================================================================
   FILE: src/data/cursorConfig.ts
   ========================================================================== */
export interface CursorLightConfig {
  colorHex: string;
  colorRgb: string;
  spotlightRadius: number;
  spotlightOpacityLight: number;
  spotlightOpacityDark: number;
  spotlightSmoothness: number;
  dotSize: number;
  dotSmoothness: number;
  scrollScaleMultiplier: number;
  scrollTransitionMs: number;
  scrollIdleDelayMs: number;
  fadeDurationMs: number;
  lightRevealRadius: number;
  buttonLightRadius: number;
  buttonLightOpacity: number;
  mobileStaticOpacityLight: number;
  mobileStaticOpacityDark: number;
  excludedSectionSelector: string;
  lightRevealSelector: string;
  lightShapeSelector: string;
  buttonLightSelector: string;
}

export const CURSOR_LIGHT_CONFIG: CursorLightConfig = {
  // Brand Electric Blue (#245BFF)
  colorHex: '#245BFF',
  colorRgb: '36, 91, 255',

  // Soft diffused ambient spotlight (no grid, no dots, no hard edge)
  spotlightRadius: 280,
  spotlightOpacityLight: 0.16, // +5% from 0.11
  spotlightOpacityDark: 0.19,  // +5% from 0.14
  spotlightSmoothness: 0.11,   // delayed, fluid interpolation behind dot

  // Small electric-blue cursor dot
  dotSize: 9,
  dotSmoothness: 0.55, // more direct than spotlight for subtle separation

  // Dynamic cursor dot scaling during vertical scroll
  scrollScaleMultiplier: 1.5,
  scrollTransitionMs: 180,
  scrollIdleDelayMs: 150,

  // Spotlight fade duration when entering/leaving excluded sections
  fadeDurationMs: 260,

  // Proximity-based illumination radii
  lightRevealRadius: 240,
  buttonLightRadius: 150,
  buttonLightOpacity: 0.2,

  // Subtle static glow for touch-only mobile/tablet devices
  mobileStaticOpacityLight: 0.08,
  mobileStaticOpacityDark: 0.11,

  // Reusable DOM selectors
  excludedSectionSelector: '[data-cursor-spotlight="off"]',
  lightRevealSelector: '[data-light-reveal]',
  lightShapeSelector: '[data-light-shape]',
  buttonLightSelector: '[data-light-button], header nav a, button[type="submit"]',
};


/* ==========================================================================
   FILE: src/hooks/useTheme.ts
   ========================================================================== */
import { useEffect, useSyncExternalStore } from 'react';

const THEME_KEY = 'aqeel-theme';
const THEME_EVENT = 'aqeel-theme-change';

function setDarkMode(dark: boolean): void {
  document.documentElement.classList.toggle('dark', dark);
  try {
    window.localStorage.setItem(THEME_KEY, dark ? 'dark' : 'light');
  } catch {
    // Ignore storage errors in restricted contexts.
  }
  window.dispatchEvent(new Event(THEME_EVENT));
}

export function toggleTheme(): void {
  setDarkMode(!document.documentElement.classList.contains('dark'));
}

function subscribe(listener: () => void): () => void {
  const onStorage = (event: StorageEvent) => {
    if (event.key === THEME_KEY) {
      document.documentElement.classList.toggle('dark', event.newValue === 'dark');
      listener();
    }
  };
  window.addEventListener(THEME_EVENT, listener);
  window.addEventListener('storage', onStorage);
  return () => {
    window.removeEventListener(THEME_EVENT, listener);
    window.removeEventListener('storage', onStorage);
  };
}

export function useTheme() {
  const dark = useSyncExternalStore(
    subscribe,
    () => document.documentElement.classList.contains('dark'),
    () => true,
  );

  useEffect(() => {
    try {
      const saved = window.localStorage.getItem(THEME_KEY);
      if (saved === 'light' || saved === 'dark') {
        setDarkMode(saved === 'dark');
      }
    } catch {
      // Ignore storage errors.
    }
  }, []);

  return { dark, toggleTheme };
}


/* ==========================================================================
   FILE: src/lib/availability.ts
   ========================================================================== */
export interface TemporaryScheduleInput {
  temporaryEnabled: boolean;
  temporaryStatusId: string;
  temporaryStartAt: string;
  temporaryEndAt: string;
  temporaryTimezone: string;
  temporaryMessage?: string;
}

export type TemporaryScheduleState = 'disabled' | 'scheduled' | 'active' | 'expired';

export interface EvaluatedSchedule {
  state: TemporaryScheduleState;
  startUtcMs: number | null;
  endUtcMs: number | null;
  timezone: string;
  validTimezone: boolean;
}

/**
 * Validates an IANA timezone string using Intl.DateTimeFormat.
 */
export function resolveValidTimezone(tz: string | undefined): {
  timezone: string;
  valid: boolean;
} {
  const candidate = (tz ?? '').trim() || 'UTC';
  try {
    new Intl.DateTimeFormat('en-US', { timeZone: candidate });
    return { timezone: candidate, valid: true };
  } catch {
    return { timezone: 'UTC', valid: false };
  }
}

function getTimezoneOffsetMs(utcMs: number, timeZone: string): number {
  const formatter = new Intl.DateTimeFormat('en-US', {
    timeZone,
    hour12: false,
    year: 'numeric',
    month: '2-digit',
    day: '2-digit',
    hour: '2-digit',
    minute: '2-digit',
    second: '2-digit',
  });
  const parts = formatter.formatToParts(new Date(utcMs));
  const map: Record<string, number> = {};
  for (const part of parts) {
    if (part.type !== 'literal') {
      map[part.type] = Number(part.value);
    }
  }
  const hour = map.hour === 24 ? 0 : map.hour;
  const asUtc = Date.UTC(map.year, map.month - 1, map.day, hour, map.minute, map.second);
  return asUtc - utcMs;
}

/**
 * Converts a date or datetime string in an IANA timezone into UTC epoch ms.
 * Accepts:
 * - "YYYY-MM-DD" (uses startOfDay or endOfDay 23:59:59)
 * - "YYYY-MM-DDTHH:mm" or "YYYY-MM-DDTHH:mm:ss" (wall-clock in given timezone)
 * - Full ISO strings containing "Z" or explicit numeric offset (+/-HH:mm)
 */
export function parseZonedDateTimeToUtcMs(
  raw: string,
  timeZone: string,
  boundary: 'start' | 'end',
): number | null {
  const value = raw.trim();
  if (!value) return null;

  // Explicit UTC or numeric offset ISO string
  if (/(?:Z|[+-]\d{2}:\d{2})$/.test(value)) {
    const parsed = Date.parse(value);
    return Number.isNaN(parsed) ? null : parsed;
  }

  const dateOnlyMatch = value.match(/^(\d{4})-(\d{2})-(\d{2})$/);
  const dateTimeMatch = value.match(
    /^(\d{4})-(\d{2})-(\d{2})[T ](\d{2}):(\d{2})(?::(\d{2}))?$/,
  );

  let year: number;
  let month: number;
  let day: number;
  let hour: number;
  let minute: number;
  let second: number;

  if (dateOnlyMatch) {
    year = Number(dateOnlyMatch[1]);
    month = Number(dateOnlyMatch[2]);
    day = Number(dateOnlyMatch[3]);
    hour = boundary === 'end' ? 23 : 0;
    minute = boundary === 'end' ? 59 : 0;
    second = boundary === 'end' ? 59 : 0;
  } else if (dateTimeMatch) {
    year = Number(dateTimeMatch[1]);
    month = Number(dateTimeMatch[2]);
    day = Number(dateTimeMatch[3]);
    hour = Number(dateTimeMatch[4]);
    minute = Number(dateTimeMatch[5]);
    second = dateTimeMatch[6] ? Number(dateTimeMatch[6]) : boundary === 'end' ? 59 : 0;
  } else {
    const fallback = Date.parse(value);
    return Number.isNaN(fallback) ? null : fallback;
  }

  const { timezone } = resolveValidTimezone(timeZone);
  const guessUtc = Date.UTC(year, month - 1, day, hour, minute, second);
  // Two-pass offset adjustment to handle DST transitions accurately.
  const offset1 = getTimezoneOffsetMs(guessUtc, timezone);
  const pass1 = guessUtc - offset1;
  const offset2 = getTimezoneOffsetMs(pass1, timezone);
  return guessUtc - offset2;
}

export function evaluateTemporarySchedule(
  settings: TemporaryScheduleInput,
  nowMs: number,
): EvaluatedSchedule {
  const { timezone, valid } = resolveValidTimezone(settings.temporaryTimezone);

  if (!settings.temporaryEnabled || !settings.temporaryStatusId) {
    return {
      state: 'disabled',
      startUtcMs: null,
      endUtcMs: null,
      timezone,
      validTimezone: valid,
    };
  }

  const startUtcMs = parseZonedDateTimeToUtcMs(
    settings.temporaryStartAt,
    timezone,
    'start',
  );
  const endUtcMs = parseZonedDateTimeToUtcMs(
    settings.temporaryEndAt,
    timezone,
    'end',
  );

  if (startUtcMs !== null && nowMs < startUtcMs) {
    return { state: 'scheduled', startUtcMs, endUtcMs, timezone, validTimezone: valid };
  }
  if (endUtcMs !== null && nowMs > endUtcMs) {
    return { state: 'expired', startUtcMs, endUtcMs, timezone, validTimezone: valid };
  }
  return { state: 'active', startUtcMs, endUtcMs, timezone, validTimezone: valid };
}

export function formatUtcInTimezone(utcMs: number, timeZone: string): string {
  const { timezone } = resolveValidTimezone(timeZone);
  return new Intl.DateTimeFormat('en-US', {
    timeZone: timezone,
    dateStyle: 'medium',
    timeStyle: 'short',
  }).format(new Date(utcMs));
}

export function splitDateTimeValue(raw: string): { date: string; time: string } {
  const value = raw.trim();
  const match = value.match(/^(\d{4}-\d{2}-\d{2})(?:[T ](\d{2}:\d{2}))?/);
  if (!match) return { date: '', time: '' };
  return { date: match[1], time: match[2] ?? '' };
}

/**
 * Fetches authoritative server time from /api/time so availability calculations
 * do not rely blindly on the visitor's local browser clock.
 */
export async function fetchAuthoritativeNowMs(): Promise<{
  nowMs: number;
  source: 'server' | 'client-fallback';
}> {
  try {
    const res = await fetch('/api/time', { cache: 'no-store' });
    if (res.ok) {
      const data = (await res.json()) as { now?: unknown };
      if (typeof data.now === 'number' && Number.isFinite(data.now)) {
        return { nowMs: data.now, source: 'server' };
      }
    }
  } catch {
    // Fallback cleanly if endpoint is temporarily unreachable.
  }
  return { nowMs: Date.now(), source: 'client-fallback' };
}


/* ==========================================================================
   FILE: src/lib/firebase.ts
   ========================================================================== */
import { initializeApp } from 'firebase/app';
import { getAuth, GoogleAuthProvider } from 'firebase/auth';
import { doc, getDocFromServer, getFirestore } from 'firebase/firestore';
import firebaseConfig from '../../firebase-applet-config.json';

const app = initializeApp(firebaseConfig);

export const db = getFirestore(app, firebaseConfig.firestoreDatabaseId);
export const auth = getAuth(app);
export const googleProvider = new GoogleAuthProvider();
googleProvider.setCustomParameters({ prompt: 'select_account' });

export enum OperationType {
  CREATE = 'create',
  UPDATE = 'update',
  DELETE = 'delete',
  LIST = 'list',
  GET = 'get',
  WRITE = 'write',
}

export interface FirestoreErrorInfo {
  error: string;
  operationType: OperationType;
  path: string | null;
  authInfo: {
    userId?: string | null;
    email?: string | null;
    emailVerified?: boolean | null;
    isAnonymous?: boolean | null;
    tenantId?: string | null;
    providerInfo?: {
      providerId?: string | null;
      email?: string | null;
    }[];
  };
}

export function handleFirestoreError(
  error: unknown,
  operationType: OperationType,
  path: string | null,
): never {
  const errInfo: FirestoreErrorInfo = {
    error: error instanceof Error ? error.message : String(error),
    authInfo: {
      userId: auth.currentUser?.uid,
      email: auth.currentUser?.email,
      emailVerified: auth.currentUser?.emailVerified,
      isAnonymous: auth.currentUser?.isAnonymous,
      tenantId: auth.currentUser?.tenantId,
      providerInfo:
        auth.currentUser?.providerData?.map((provider) => ({
          providerId: provider.providerId,
          email: provider.email,
        })) || [],
    },
    operationType,
    path,
  };
  console.error('Firestore Error: ', JSON.stringify(errInfo));
  throw new Error(JSON.stringify(errInfo));
}

let connectionChecked = false;

export async function testConnection(): Promise<void> {
  if (connectionChecked) return;
  connectionChecked = true;
  try {
    await getDocFromServer(doc(db, 'test', 'connection'));
  } catch (error) {
    if (error instanceof Error && error.message.includes('the client is offline')) {
      console.error('Please check your Firebase configuration.');
    }
  }
}

testConnection();


/* ==========================================================================
   FILE: src/lib/store.ts
   ========================================================================== */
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
  Timestamp,
  updateDoc,
  where,
} from 'firebase/firestore';
import {
  evaluateTemporarySchedule,
  fetchAuthoritativeNowMs,
  type EvaluatedSchedule,
} from './availability';
import { db, handleFirestoreError, OperationType } from './firebase';
import type {
  AvailabilityPresetInput,
  InquiryFormValues,
  InquiryStatus,
  SocialLinksInput,
} from './validation';

export interface InquiryRecord extends InquiryFormValues {
  id: string;
  status: InquiryStatus;
  privateNotes: string;
  idempotencyKey: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface AvailabilityPresetRecord extends AvailabilityPresetInput {
  id: string;
  createdAt: Timestamp | null;
  updatedAt: Timestamp | null;
}

export interface SiteSettingsRecord extends SocialLinksInput {
  currentStatusId: string;
  temporaryEnabled: boolean;
  temporaryStatusId: string;
  temporaryStartAt: string;
  temporaryEndAt: string;
  temporaryTimezone: string;
  temporaryMessage: string;
  updatedAt: Timestamp | null;
}

export const EMPTY_SETTINGS: SiteSettingsRecord = {
  currentStatusId: '',
  temporaryEnabled: false,
  temporaryStatusId: '',
  temporaryStartAt: '',
  temporaryEndAt: '',
  temporaryTimezone: 'Asia/Karachi',
  temporaryMessage: '',
  instagram: '',
  linkedin: '',
  facebook: '',
  behance: '',
  x: '',
  updatedAt: null,
};

export interface PublicContactSettings {
  availability: AvailabilityPresetRecord | null;
  isTemporaryActive: boolean;
  temporaryEndUtcMs: number | null;
  temporarySchedule: EvaluatedSchedule;
  timeSource: 'server' | 'client-fallback';
  socialLinks: SocialLinksInput;
}

export async function fetchPublicContactSettings(): Promise<PublicContactSettings> {
  const settingsPath = 'siteSettings/studio';
  let settings: SiteSettingsRecord = EMPTY_SETTINGS;
  const [clockResult] = await Promise.all([
    fetchAuthoritativeNowMs(),
    (async () => {
      try {
        const snap = await getDoc(doc(db, 'siteSettings', 'studio'));
        if (snap.exists()) {
          const data = snap.data();
          settings = {
            currentStatusId:
              typeof data.currentStatusId === 'string' ? data.currentStatusId : '',
            temporaryEnabled: Boolean(data.temporaryEnabled),
            temporaryStatusId:
              typeof data.temporaryStatusId === 'string' ? data.temporaryStatusId : '',
            temporaryStartAt:
              typeof data.temporaryStartAt === 'string' ? data.temporaryStartAt : '',
            temporaryEndAt:
              typeof data.temporaryEndAt === 'string' ? data.temporaryEndAt : '',
            temporaryTimezone:
              typeof data.temporaryTimezone === 'string'
                ? data.temporaryTimezone
                : 'Asia/Karachi',
            temporaryMessage:
              typeof data.temporaryMessage === 'string' ? data.temporaryMessage : '',
            instagram: typeof data.instagram === 'string' ? data.instagram : '',
            linkedin: typeof data.linkedin === 'string' ? data.linkedin : '',
            facebook: typeof data.facebook === 'string' ? data.facebook : '',
            behance: typeof data.behance === 'string' ? data.behance : '',
            x: typeof data.x === 'string' ? data.x : '',
            updatedAt: data.updatedAt instanceof Timestamp ? data.updatedAt : null,
          };
        }
      } catch (error) {
        handleFirestoreError(error, OperationType.GET, settingsPath);
      }
    })(),
  ]);

  const schedule = evaluateTemporarySchedule(settings, clockResult.nowMs);
  const tempActive = schedule.state === 'active';
  const activePresetId = tempActive
    ? settings.temporaryStatusId
    : settings.currentStatusId;

  let availability: AvailabilityPresetRecord | null = null;
  if (activePresetId) {
    const presetPath = `availabilityPresets/${activePresetId}`;
    try {
      const presetSnap = await getDoc(doc(db, 'availabilityPresets', activePresetId));
      if (presetSnap.exists() && presetSnap.data().isActive === true) {
        const d = presetSnap.data();
        const baseMessage = String(d.supportingMessage ?? '');
        availability = {
          id: presetSnap.id,
          name: String(d.name ?? ''),
          displayText: String(d.displayText ?? ''),
          indicatorColor: String(d.indicatorColor ?? '#22C55E'),
          supportingMessage:
            tempActive && settings.temporaryMessage.trim()
              ? settings.temporaryMessage.trim()
              : baseMessage,
          sortOrder: Number(d.sortOrder ?? 0),
          isActive: Boolean(d.isActive),
          createdAt: d.createdAt instanceof Timestamp ? d.createdAt : null,
          updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
        };
      }
    } catch (error) {
      handleFirestoreError(error, OperationType.GET, presetPath);
    }
  }

  return {
    availability,
    isTemporaryActive: tempActive && Boolean(availability),
    temporaryEndUtcMs: tempActive ? schedule.endUtcMs : null,
    temporarySchedule: schedule,
    timeSource: clockResult.source,
    socialLinks: {
      instagram: settings.instagram,
      linkedin: settings.linkedin,
      facebook: settings.facebook,
      behance: settings.behance,
      x: settings.x,
    },
  };
}

export async function submitPublicInquiry(
  values: InquiryFormValues,
  idempotencyKey: string,
): Promise<void> {
  const path = `inquiries/${idempotencyKey}`;
  try {
    await setDoc(doc(db, 'inquiries', idempotencyKey), {
      fullName: values.fullName.trim().slice(0, 120),
      email: values.email.trim().slice(0, 200),
      company: values.company.trim().slice(0, 120),
      website: values.website.trim().slice(0, 300),
      projectType: values.projectType,
      collaboration: values.collaboration.trim().slice(0, 80),
      budget: values.budget.trim().slice(0, 120),
      message: values.message.trim().slice(0, 5000),
      status: 'new',
      privateNotes: '',
      idempotencyKey,
      createdAt: serverTimestamp(),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.CREATE, path);
  }
}

export async function triggerInquiryEmailNotification(
  values: InquiryFormValues,
  idempotencyKey: string,
): Promise<{ configured: boolean; sent: boolean }> {
  try {
    const res = await fetch('/api/inquiries/notify', {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify({ ...values, idempotencyKey }),
    });
    if (!res.ok) return { configured: true, sent: false };
    const data = (await res.json()) as { configured?: boolean; sent?: boolean };
    return {
      configured: Boolean(data.configured),
      sent: Boolean(data.sent),
    };
  } catch {
    return { configured: false, sent: false };
  }
}

export async function listInquiries(): Promise<InquiryRecord[]> {
  const path = 'inquiries';
  try {
    const q = query(collection(db, path), orderBy('createdAt', 'desc'), limit(200));
    const snap = await getDocs(q);
    return snap.docs.map((docSnap) => {
      const d = docSnap.data();
      return {
        id: docSnap.id,
        fullName: String(d.fullName ?? ''),
        email: String(d.email ?? ''),
        company: String(d.company ?? ''),
        website: String(d.website ?? ''),
        projectType: (d.projectType ?? 'Something else') as InquiryFormValues['projectType'],
        collaboration: String(d.collaboration ?? ''),
        budget: String(d.budget ?? ''),
        message: String(d.message ?? ''),
        status: (d.status ?? 'new') as InquiryStatus,
        privateNotes: String(d.privateNotes ?? ''),
        idempotencyKey: String(d.idempotencyKey ?? docSnap.id),
        createdAt: d.createdAt instanceof Timestamp ? d.createdAt : null,
        updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
      };
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function updateInquiryAdmin(
  id: string,
  updates: { status?: InquiryStatus; privateNotes?: string },
  current: InquiryRecord,
): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    const payload: Record<string, unknown> = {
      updatedAt: serverTimestamp(),
    };
    if (updates.status !== undefined) payload.status = updates.status;
    if (updates.privateNotes !== undefined) {
      payload.privateNotes = updates.privateNotes.slice(0, 4000);
    }
    if (payload.status === undefined && payload.privateNotes === undefined) return;
    if (
      updates.status === current.status &&
      updates.privateNotes === undefined
    ) {
      return;
    }
    await updateDoc(doc(db, 'inquiries', id), payload);
  } catch (error) {
    handleFirestoreError(error, OperationType.UPDATE, path);
  }
}

export async function deleteInquiryAdmin(id: string): Promise<void> {
  const path = `inquiries/${id}`;
  try {
    await deleteDoc(doc(db, 'inquiries', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function listAvailabilityPresets(adminMode: boolean): Promise<AvailabilityPresetRecord[]> {
  const path = 'availabilityPresets';
  try {
    const q = adminMode
      ? query(collection(db, path), orderBy('sortOrder', 'asc'), limit(50))
      : query(collection(db, path), where('isActive', '==', true), limit(50));
    const snap = await getDocs(q);
    return snap.docs
      .map((docSnap) => {
        const d = docSnap.data();
        return {
          id: docSnap.id,
          name: String(d.name ?? ''),
          displayText: String(d.displayText ?? ''),
          indicatorColor: String(d.indicatorColor ?? '#22C55E'),
          supportingMessage: String(d.supportingMessage ?? ''),
          sortOrder: Number(d.sortOrder ?? 0),
          isActive: Boolean(d.isActive),
          createdAt: d.createdAt instanceof Timestamp ? d.createdAt : null,
          updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
        };
      })
      .sort((a, b) => a.sortOrder - b.sortOrder);
  } catch (error) {
    handleFirestoreError(error, OperationType.LIST, path);
  }
}

export async function saveAvailabilityPreset(
  id: string | null,
  input: AvailabilityPresetInput,
): Promise<string> {
  const presetId = id ?? crypto.randomUUID();
  const path = `availabilityPresets/${presetId}`;
  try {
    if (id) {
      await updateDoc(doc(db, 'availabilityPresets', id), {
        name: input.name.trim().slice(0, 80),
        displayText: input.displayText.trim().slice(0, 120),
        indicatorColor: input.indicatorColor.trim(),
        supportingMessage: input.supportingMessage.trim().slice(0, 240),
        sortOrder: input.sortOrder,
        isActive: input.isActive,
        updatedAt: serverTimestamp(),
      });
    } else {
      await setDoc(doc(db, 'availabilityPresets', presetId), {
        name: input.name.trim().slice(0, 80),
        displayText: input.displayText.trim().slice(0, 120),
        indicatorColor: input.indicatorColor.trim(),
        supportingMessage: input.supportingMessage.trim().slice(0, 240),
        sortOrder: input.sortOrder,
        isActive: input.isActive,
        createdAt: serverTimestamp(),
        updatedAt: serverTimestamp(),
      });
    }
    return presetId;
  } catch (error) {
    handleFirestoreError(error, id ? OperationType.UPDATE : OperationType.CREATE, path);
  }
}

export async function deleteAvailabilityPreset(id: string): Promise<void> {
  const path = `availabilityPresets/${id}`;
  try {
    await deleteDoc(doc(db, 'availabilityPresets', id));
  } catch (error) {
    handleFirestoreError(error, OperationType.DELETE, path);
  }
}

export async function fetchSiteSettings(): Promise<SiteSettingsRecord> {
  const path = 'siteSettings/studio';
  try {
    const snap = await getDoc(doc(db, 'siteSettings', 'studio'));
    if (!snap.exists()) return EMPTY_SETTINGS;
    const d = snap.data();
    return {
      currentStatusId: String(d.currentStatusId ?? ''),
      temporaryEnabled: Boolean(d.temporaryEnabled),
      temporaryStatusId: String(d.temporaryStatusId ?? ''),
      temporaryStartAt: String(d.temporaryStartAt ?? ''),
      temporaryEndAt: String(d.temporaryEndAt ?? ''),
      temporaryTimezone: String(d.temporaryTimezone ?? 'Asia/Karachi'),
      temporaryMessage: String(d.temporaryMessage ?? ''),
      instagram: String(d.instagram ?? ''),
      linkedin: String(d.linkedin ?? ''),
      facebook: String(d.facebook ?? ''),
      behance: String(d.behance ?? ''),
      x: String(d.x ?? ''),
      updatedAt: d.updatedAt instanceof Timestamp ? d.updatedAt : null,
    };
  } catch (error) {
    handleFirestoreError(error, OperationType.GET, path);
  }
}

export async function saveSiteSettings(
  next: Omit<SiteSettingsRecord, 'updatedAt'>,
): Promise<void> {
  const path = 'siteSettings/studio';
  try {
    await setDoc(doc(db, 'siteSettings', 'studio'), {
      currentStatusId: next.currentStatusId.trim().slice(0, 128),
      temporaryEnabled: Boolean(next.temporaryEnabled),
      temporaryStatusId: next.temporaryStatusId.trim().slice(0, 128),
      temporaryStartAt: next.temporaryStartAt.trim().slice(0, 64),
      temporaryEndAt: next.temporaryEndAt.trim().slice(0, 64),
      temporaryTimezone: next.temporaryTimezone.trim().slice(0, 64),
      temporaryMessage: next.temporaryMessage.trim().slice(0, 240),
      instagram: next.instagram.trim().slice(0, 300),
      linkedin: next.linkedin.trim().slice(0, 300),
      facebook: next.facebook.trim().slice(0, 300),
      behance: next.behance.trim().slice(0, 300),
      x: next.x.trim().slice(0, 300),
      updatedAt: serverTimestamp(),
    });
  } catch (error) {
    handleFirestoreError(error, OperationType.WRITE, path);
  }
}


/* ==========================================================================
   FILE: src/lib/validation.ts
   ========================================================================== */
import { z } from 'zod';

export const PROJECT_TYPES = [
  'Short-form video',
  'Long-form video',
  'Social media content',
  'Promotional video',
  'Visual storytelling',
  'Something else',
] as const;

export const COLLABORATION_TYPES = [
  'One-time Project',
  'Monthly Collaboration',
  'Long-term Partnership',
  'Full-time Employment',
  'Part-time Employment',
  'Contract-Based Work',
  'Open to Discussion',
] as const;

export const INQUIRY_STATUSES = [
  'new',
  'contacted',
  'in_discussion',
  'won',
  'archived',
] as const;
export type InquiryStatus = (typeof INQUIRY_STATUSES)[number] | 'read' | 'replied';

export const INQUIRY_STATUS_LABELS: Record<InquiryStatus, string> = {
  new: 'New',
  contacted: 'Contacted',
  in_discussion: 'In Discussion',
  won: 'Won',
  archived: 'Archived',
  read: 'Contacted',
  replied: 'In Discussion',
};

export function normalizeInquiryStatus(raw: string): (typeof INQUIRY_STATUSES)[number] {
  if (raw === 'read') return 'contacted';
  if (raw === 'replied') return 'in_discussion';
  if ((INQUIRY_STATUSES as readonly string[]).includes(raw)) {
    return raw as (typeof INQUIRY_STATUSES)[number];
  }
  return 'new';
}

const EMAIL_PATTERN = /^[^\s@]+@[^\s@]+\.[^\s@]+$/;
const HEX_COLOR_PATTERN = /^#[0-9A-Fa-f]{6}$/;

const optionalUrlSchema = z
  .string()
  .trim()
  .max(300, 'Please keep URLs under 300 characters.')
  .refine(
    (value) => value === '' || /^https?:\/\/.+/.test(value),
    'Please include http:// or https:// at the start of the URL.',
  );

export const inquiryFormSchema = z.object({
  fullName: z
    .string()
    .trim()
    .min(1, 'Please enter your name.')
    .max(120, 'Please keep your name under 120 characters.'),
  email: z
    .string()
    .trim()
    .min(3, 'Please enter your email address.')
    .max(200, 'Please keep your email under 200 characters.')
    .regex(EMAIL_PATTERN, 'Please enter a valid email address.'),
  company: z
    .string()
    .trim()
    .max(120, 'Please keep the company name under 120 characters.'),
  website: optionalUrlSchema,
  projectType: z.enum(PROJECT_TYPES, {
    message: 'Please select a project type.',
  }),
  collaboration: z
    .string()
    .trim()
    .max(80, 'Please keep preferred collaboration under 80 characters.'),
  budget: z
    .string()
    .trim()
    .max(120, 'Please keep budget range under 120 characters.'),
  message: z
    .string()
    .trim()
    .min(1, 'Please tell me about your project.')
    .max(5000, 'Please keep project details under 5,000 characters.'),
});

export type InquiryFormValues = z.infer<typeof inquiryFormSchema>;

export const availabilityPresetSchema = z.object({
  name: z
    .string()
    .trim()
    .min(1, 'Please enter a preset name.')
    .max(80, 'Preset name must be under 80 characters.'),
  displayText: z
    .string()
    .trim()
    .min(1, 'Please enter display text.')
    .max(120, 'Display text must be under 120 characters.'),
  indicatorColor: z
    .string()
    .trim()
    .regex(HEX_COLOR_PATTERN, 'Color must be a 6-digit hex code (e.g. #22C55E).'),
  supportingMessage: z
    .string()
    .trim()
    .max(240, 'Supporting message must be under 240 characters.'),
  sortOrder: z.number().min(0).max(1000),
  isActive: z.boolean(),
});

export type AvailabilityPresetInput = z.infer<typeof availabilityPresetSchema>;

export const socialLinksSchema = z.object({
  instagram: optionalUrlSchema,
  linkedin: optionalUrlSchema,
  facebook: optionalUrlSchema,
  behance: optionalUrlSchema,
  x: optionalUrlSchema,
});

export type SocialLinksInput = z.infer<typeof socialLinksSchema>;
