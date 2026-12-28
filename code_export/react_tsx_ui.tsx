/* ==========================================================================
   FILE: src/main.tsx
   ========================================================================== */
import {createRoot} from 'react-dom/client';
import App from './App.tsx';
import './index.css';

createRoot(document.getElementById('root')!).render(<App />);


/* ==========================================================================
   FILE: src/App.tsx
   ========================================================================== */
import { useCallback, useEffect, useState } from 'react';
import { ArrowLeft, ArrowUpRight } from 'lucide-react';
import { AuthProvider } from './components/AuthContext';
import { ContactSection } from './components/ContactSection';
import { InteractiveLightCursor } from './components/InteractiveLightCursor';
import { ErrorBoundary } from './components/ErrorBoundary';
import {
  AboutSection,
  CarouselSection,
  HeroSection,
  ServicesSection,
  SkillsSection,
} from './components/PortfolioSections';
import { ProjectCard, ProjectPosterArt } from './components/ProjectCard';
import { SiteLayout } from './components/SiteLayout';
import { CASE_STUDY_SECTIONS, PROJECTS } from './data/portfolio';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';

function HomePage({ onNavigate }: { onNavigate: (path: string) => void }) {
  return (
    <>
      <HeroSection onNavigate={onNavigate} />
      <CarouselSection format="short" onNavigate={onNavigate} />
      <CarouselSection format="long" onNavigate={onNavigate} />
      <AboutSection onNavigate={onNavigate} band="canvas" />
      <SkillsSection band="surface" />
      <ContactSection band="tint" />
    </>
  );
}

function WorkPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const [filter, setFilter] = useState<'all' | 'short' | 'long'>('all');
  const filtered = PROJECTS.filter(
    (p) => filter === 'all' || p.format === filter,
  );

  return (
    <>
      <section className="band-canvas pt-14 sm:pt-20 pb-16">
        <div className="page-width text-center flex flex-col items-center">
          <span className="eyebrow mb-4">The work · A creative point of view</span>
          <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[0.98] mb-5">
            Stories in
            <br />
            <span className="text-primary">motion.</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-xl mb-10">
            A collection of visual stories, creative experiments, and editing
            projects.
          </p>

          <div
            className="flex flex-wrap items-center justify-center gap-2 mb-12"
            role="group"
            aria-label="Filter projects"
          >
            {(
              [
                { value: 'all', label: 'All work' },
                { value: 'short', label: 'Short-form' },
                { value: 'long', label: 'Long-form' },
              ] as const
            ).map((option) => {
              const count =
                option.value === 'all'
                  ? PROJECTS.length
                  : PROJECTS.filter((p) => p.format === option.value).length;
              const active = filter === option.value;
              return (
                <button
                  key={option.value}
                  type="button"
                  aria-pressed={active}
                  onClick={() => setFilter(option.value)}
                  className={`inline-flex items-center gap-2 h-10 px-5 text-xs font-semibold transition-colors whitespace-nowrap tabular-nums ${
                    active
                      ? 'bg-primary text-primary-foreground'
                      : 'border border-[var(--border)] bg-[var(--card)] hover:border-primary'
                  }`}
                >
                  <span>{option.label}</span>
                  <span className="opacity-75">{count}</span>
                </button>
              );
            })}
          </div>
        </div>
      </section>

      <section className="section-space band-surface">
        <div className="page-width">
          <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-6">
            {filtered.map((project) => (
              <ProjectCard
                key={project.slug}
                project={project}
                compact
                onNavigate={onNavigate}
              />
            ))}
          </div>

          <p className="mt-8 text-center text-xs text-muted-foreground">
            Sample project layouts · Original work and media to be added.
          </p>
        </div>
      </section>

      <ContactSection band="tint" />
    </>
  );
}

function CaseStudyPage({
  slug,
  onNavigate,
}: {
  slug: string;
  onNavigate: (path: string) => void;
}) {
  const [imgFailed, setImgFailed] = useState(false);
  const project = PROJECTS.find((p) => p.slug === slug);

  useEffect(() => {
    setImgFailed(false);
  }, [slug]);

  if (!project) {
    return (
      <div className="page-width py-24 text-center flex flex-col items-center">
        <h1 className="font-display font-bold text-3xl mb-4">
          Project unavailable
        </h1>
        <a
          href="/work"
          onClick={(e) => {
            e.preventDefault();
            onNavigate('/work');
          }}
          className="inline-flex items-center gap-2 text-sm font-semibold text-primary hover:underline"
        >
          <ArrowLeft className="w-4 h-4" />
          Back to work
        </a>
      </div>
    );
  }

  const index = PROJECTS.indexOf(project);
  const nextProject = PROJECTS[(index + 1) % PROJECTS.length];
  const related = PROJECTS.filter(
    (p) => p.slug !== project.slug && p.format === project.format,
  ).slice(0, 2);

  return (
    <article>
      <section className="band-canvas pt-12 pb-16">
        <div className="page-width text-center flex flex-col items-center">
          <a
            href="/work"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/work');
            }}
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary mb-10 transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to work
          </a>

          <div className="max-w-3xl mb-12">
            <span className="eyebrow mb-4">
              Sample case study · {project.category}
            </span>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl lg:text-6xl tracking-tight leading-[1.02] mb-5">
              {project.title}
              <span className="text-primary">.</span>
            </h1>
            <p className="text-base leading-relaxed text-muted-foreground">
              This is an editable sample layout, not a completed client project.
              Original footage and project details have not been provided.
            </p>
          </div>

          <div
            className={`mx-auto mb-10 border border-[var(--border)] overflow-hidden ${
              project.format === 'short'
                ? 'w-full max-w-sm aspect-[9/16]'
                : 'w-full max-w-5xl aspect-video'
            }`}
          >
            {project.poster && !imgFailed ? (
              <img
                src={project.poster}
                alt={project.title}
                referrerPolicy="no-referrer"
                onError={() => setImgFailed(true)}
                className="w-full h-full object-cover"
              />
            ) : (
              <ProjectPosterArt project={project} />
            )}
          </div>

          <div className="w-full max-w-3xl grid grid-cols-1 sm:grid-cols-3 gap-6 py-6 border-t border-b border-[var(--border)] text-xs text-center">
            <div>
              <span className="eyebrow block mb-1.5">Category</span>
              <strong className="text-sm font-semibold">{project.category}</strong>
            </div>
            <div>
              <span className="eyebrow block mb-1.5">Format</span>
              <strong className="text-sm font-semibold">
                {project.format === 'short'
                  ? 'Short-form · 9:16'
                  : 'Long-form · 16:9'}
              </strong>
            </div>
            <div>
              <span className="eyebrow block mb-1.5">Status</span>
              <strong className="text-sm font-semibold">
                Sample — details to be added
              </strong>
            </div>
          </div>
        </div>
      </section>

      <section className="section-space band-surface">
        <div className="page-width max-w-3xl mx-auto text-center space-y-10">
          {CASE_STUDY_SECTIONS.map((section, idx) => (
            <section
              key={section.title}
              className="pb-8 border-b border-[var(--border)] last:border-b-0"
            >
              <span className="eyebrow mb-2 tabular-nums">
                {String(idx + 1).padStart(2, '0')}
              </span>
              <h2 className="font-display font-bold text-2xl mb-3">
                {section.title}
              </h2>
              <p className="text-[15px] leading-relaxed text-muted-foreground max-w-xl mx-auto">
                {section.text}
              </p>
            </section>
          ))}
        </div>
      </section>

      {related.length > 0 && (
        <section className="section-space band-tint">
          <div className="page-width text-center">
            <h2 className="font-display font-extrabold text-3xl mb-10">
              Related projects<span className="text-primary">.</span>
            </h2>
            <div className="grid grid-cols-1 md:grid-cols-2 gap-6 max-w-4xl mx-auto mb-12">
              {related.map((item) => (
                <ProjectCard
                  key={item.slug}
                  project={item}
                  compact
                  onNavigate={onNavigate}
                />
              ))}
            </div>

            <a
              href={`/work/${nextProject.slug}`}
              onClick={(e) => {
                e.preventDefault();
                onNavigate(`/work/${nextProject.slug}`);
              }}
              className="inline-flex items-center gap-2 h-11 px-7 bg-primary text-primary-foreground text-sm font-semibold hover:opacity-90 transition-opacity"
            >
              Next project: {nextProject.title}
              <ArrowUpRight className="w-4 h-4" />
            </a>
          </div>
        </section>
      )}
    </article>
  );
}

function AboutPage() {
  return (
    <>
      <section className="band-canvas pt-14 sm:pt-20 pb-14 text-center">
        <div className="page-width max-w-3xl mx-auto">
          <span className="eyebrow mb-4">Aqeel Ahmad · Video editor</span>
          <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[0.98]">
            Thoughtful edits.
            <br />
            <span className="text-primary">Human stories.</span>
          </h1>
        </div>
      </section>
      <AboutSection full band="surface" />
      <SkillsSection band="tint" />
      <ContactSection band="canvas" />
    </>
  );
}

function ServicesPage() {
  return (
    <>
      <section className="band-canvas pt-14 sm:pt-20 pb-14 text-center">
        <div className="page-width max-w-3xl mx-auto flex flex-col items-center">
          <span className="eyebrow mb-4">Creative services</span>
          <h1 className="font-display font-extrabold text-5xl sm:text-6xl lg:text-7xl tracking-tight leading-[0.98] mb-5">
            Your idea.
            <br />
            <span className="text-primary">My next edit.</span>
          </h1>
          <p className="text-base sm:text-lg text-muted-foreground max-w-xl">
            Creative thinking and technical care, from the first conversation to
            the final delivery.
          </p>
        </div>
      </section>
      <ServicesSection band="surface" />
      <ContactSection band="tint" />
    </>
  );
}

export default function App() {
  const [pathname, setPathname] = useState<string>(
    () => window.location.pathname || '/',
  );

  const navigate = useCallback((path: string) => {
    if (path !== window.location.pathname) {
      window.history.pushState({}, '', path);
    }
    setPathname(path);
    window.scrollTo({ top: 0, behavior: 'auto' });
  }, []);

  useEffect(() => {
    const onPopState = () => setPathname(window.location.pathname || '/');
    window.addEventListener('popstate', onPopState);
    return () => window.removeEventListener('popstate', onPopState);
  }, []);

  const renderContent = () => {
    if (pathname === '/auth') {
      return <AuthPage onNavigate={navigate} />;
    }
    if (pathname === '/admin') {
      return <AdminPage onNavigate={navigate} />;
    }

    let page = <HomePage onNavigate={navigate} />;
    if (pathname === '/work') {
      page = <WorkPage onNavigate={navigate} />;
    } else if (pathname.startsWith('/work/')) {
      const slug = pathname.replace('/work/', '').replace(/\/$/, '');
      page = <CaseStudyPage slug={slug} onNavigate={navigate} />;
    } else if (pathname === '/about') {
      page = <AboutPage />;
    } else if (pathname === '/services') {
      page = <ServicesPage />;
    } else if (pathname === '/contact') {
      page = <ContactSection />;
    }

    return (
      <SiteLayout currentPath={pathname} onNavigate={navigate}>
        {page}
      </SiteLayout>
    );
  };

  return (
    <ErrorBoundary>
      <AuthProvider>
        <InteractiveLightCursor />
        {renderContent()}
      </AuthProvider>
    </ErrorBoundary>
  );
}


/* ==========================================================================
   FILE: src/components/AuthContext.tsx
   ========================================================================== */
import React, { createContext, useContext, useEffect, useState } from 'react';
import {
  onAuthStateChanged,
  signInWithPopup,
  signOut as firebaseSignOut,
  type User,
} from 'firebase/auth';
import { doc, getDoc } from 'firebase/firestore';
import { auth, db, googleProvider } from '../lib/firebase';

const ADMIN_EMAIL = 'aqeelahmadgill0@gmail.com';

interface AuthContextValue {
  user: User | null;
  authReady: boolean;
  isAdmin: boolean;
  signInWithGoogle: () => Promise<void>;
  signOut: () => Promise<void>;
}

const AuthContext = createContext<AuthContextValue | null>(null);

export function AuthProvider({ children }: { children: React.ReactNode }) {
  const [user, setUser] = useState<User | null>(null);
  const [authReady, setAuthReady] = useState(false);
  const [isAdmin, setIsAdmin] = useState(false);

  useEffect(() => {
    const unsubscribe = onAuthStateChanged(auth, async (nextUser) => {
      setUser(nextUser);
      if (!nextUser) {
        setIsAdmin(false);
        setAuthReady(true);
        return;
      }

      const emailMatch =
        nextUser.email?.toLowerCase() === ADMIN_EMAIL && nextUser.emailVerified;
      if (emailMatch) {
        setIsAdmin(true);
        setAuthReady(true);
        return;
      }

      try {
        const adminDoc = await getDoc(doc(db, 'admins', nextUser.uid));
        setIsAdmin(adminDoc.exists());
      } catch {
        setIsAdmin(false);
      } finally {
        setAuthReady(true);
      }
    });
    return unsubscribe;
  }, []);

  const signInWithGoogle = async () => {
    await signInWithPopup(auth, googleProvider);
  };

  const signOut = async () => {
    await firebaseSignOut(auth);
  };

  return (
    <AuthContext.Provider
      value={{ user, authReady, isAdmin, signInWithGoogle, signOut }}
    >
      {children}
    </AuthContext.Provider>
  );
}

export function useAuth(): AuthContextValue {
  const ctx = useContext(AuthContext);
  if (!ctx) {
    throw new Error('useAuth must be used inside AuthProvider');
  }
  return ctx;
}


/* ==========================================================================
   FILE: src/components/BrandWordmark.tsx
   ========================================================================== */
import React from 'react';

export type BrandWordmarkVariant = 'hero' | 'header' | 'footer';

interface BrandWordmarkProps {
  variant?: BrandWordmarkVariant;
  asHeading?: boolean;
}

/**
 * Single source of truth for the "AQEEL creates." brand lockup.
 * Hero, header, and footer all share the exact same DOM structure and CSS tokens
 * so style updates automatically propagate everywhere.
 */
export function BrandWordmark({
  variant = 'header',
  asHeading = false,
}: BrandWordmarkProps) {
  const content = (
    <>
      <span aria-hidden="true" className="brand-aqeel">
        AQEEL
      </span>
      <span aria-hidden="true" className="brand-creates">
        creates<span className="brand-period">.</span>
      </span>
    </>
  );

  const className = `brand-lockup brand-lockup--${variant}`;

  if (asHeading) {
    return (
      <h1 className={className} aria-label="Aqeel creates">
        {content}
      </h1>
    );
  }

  return (
    <span className={className} aria-label="Aqeel creates">
      {content}
    </span>
  );
}


/* ==========================================================================
   FILE: src/components/ContactSection.tsx
   ========================================================================== */
import React, { useCallback, useEffect, useRef, useState } from 'react';
import { ArrowUpRight, Asterisk, Check } from 'lucide-react';
import { CONTACT_FORM_CONFIG } from '../data/contactConfig';
import { CONTACT_COPY, SOCIAL_PLATFORMS } from '../data/portfolio';
import {
  fetchPublicContactSettings,
  submitPublicInquiry,
  triggerInquiryEmailNotification,
  type PublicContactSettings,
} from '../lib/store';
import {
  COLLABORATION_TYPES,
  inquiryFormSchema,
  PROJECT_TYPES,
  type InquiryFormValues,
} from '../lib/validation';
import {
  BehanceIcon,
  FacebookIcon,
  InstagramIcon,
  LinkedInIcon,
  XSocialIcon,
} from './Icons';

const INITIAL_VALUES: InquiryFormValues = {
  fullName: '',
  email: '',
  company: '',
  website: '',
  projectType: '' as InquiryFormValues['projectType'],
  collaboration: '',
  budget: '',
  message: '',
};

const SOCIAL_ICONS = {
  instagram: InstagramIcon,
  linkedin: LinkedInIcon,
  facebook: FacebookIcon,
  behance: BehanceIcon,
  x: XSocialIcon,
};

function FieldLabel({
  htmlFor,
  label,
  required,
  optionalTag,
}: {
  htmlFor: string;
  label: string;
  required: boolean;
  optionalTag?: string;
}) {
  return (
    <label htmlFor={htmlFor} className="block text-xs font-semibold mb-2">
      {label}{' '}
      {required ? (
        <span className="text-primary" aria-hidden="true">
          *
        </span>
      ) : (
        optionalTag && (
          <span className="text-muted-foreground font-normal">{optionalTag}</span>
        )
      )}
    </label>
  );
}

export function ContactSection({
  band = 'canvas',
}: {
  band?: 'canvas' | 'surface' | 'tint';
}) {
  const [settings, setSettings] = useState<PublicContactSettings | null>(null);
  const [values, setValues] = useState<InquiryFormValues>(INITIAL_VALUES);
  const [trap, setTrap] = useState('');
  const [errors, setErrors] = useState<Record<string, string>>({});
  const [status, setStatus] = useState<'idle' | 'submitting' | 'success' | 'error'>('idle');
  const [notice, setNotice] = useState('');
  const idempotencyKeyRef = useRef<string | null>(null);

  const loadSettings = useCallback(async () => {
    try {
      const data = await fetchPublicContactSettings();
      return data;
    } catch {
      return null;
    }
  }, []);

  useEffect(() => {
    let active = true;
    let expiryTimer: number | undefined;

    loadSettings().then((data) => {
      if (!active || !data) return;
      setSettings(data);

      // Automatically re-evaluate when a temporary window is set to expire within 24h.
      const endMs = data.temporarySchedule.endUtcMs;
      const startMs = data.temporarySchedule.startUtcMs;
      const nowMs = Date.now();
      const nextBoundary =
        data.temporarySchedule.state === 'scheduled' && startMs !== null
          ? startMs
          : data.temporarySchedule.state === 'active' && endMs !== null
            ? endMs
            : null;
      if (nextBoundary !== null) {
        const delay = nextBoundary - nowMs + 1500;
        if (delay > 0 && delay <= 24 * 60 * 60 * 1000) {
          expiryTimer = window.setTimeout(() => {
            loadSettings().then((refreshed) => {
              if (active && refreshed) setSettings(refreshed);
            });
          }, delay);
        }
      }
    });

    return () => {
      active = false;
      if (expiryTimer !== undefined) window.clearTimeout(expiryTimer);
    };
  }, [loadSettings]);

  const updateField = <K extends keyof InquiryFormValues>(
    key: K,
    val: InquiryFormValues[K],
  ) => {
    setValues((prev) => ({ ...prev, [key]: val }));
    setErrors((prev) => ({ ...prev, [key]: '' }));
  };

  const handleReset = () => {
    setValues(INITIAL_VALUES);
    setErrors({});
    setStatus('idle');
    setNotice('');
    idempotencyKeyRef.current = null;
  };

  const handleSubmit = async (e: React.FormEvent) => {
    e.preventDefault();
    if (status === 'submitting' || status === 'success') return;

    // Honeypot check: silently acknowledge bot submissions.
    if (trap.trim() !== '') {
      setStatus('success');
      setNotice(CONTACT_FORM_CONFIG.successMessage);
      return;
    }

    const parsed = inquiryFormSchema.safeParse(values);
    if (!parsed.success) {
      const nextErrors: Record<string, string> = {};
      for (const issue of parsed.error.issues) {
        const key = issue.path[0];
        if (typeof key === 'string' && !nextErrors[key]) {
          nextErrors[key] = issue.message;
        }
      }
      setErrors(nextErrors);
      return;
    }

    setStatus('submitting');
    setNotice('');
    idempotencyKeyRef.current ??= crypto.randomUUID();
    const key = idempotencyKeyRef.current;

    try {
      await submitPublicInquiry(parsed.data, key);
      // Fire email notification only after the inquiry is safely persisted.
      await triggerInquiryEmailNotification(parsed.data, key);
      setStatus('success');
      setNotice(CONTACT_FORM_CONFIG.successMessage);
    } catch {
      setStatus('error');
      setNotice('Your message could not be saved. Please try again.');
    }
  };

  const availability = settings?.availability;
  const activeSocials = SOCIAL_PLATFORMS.filter(
    (platform) => Boolean(settings?.socialLinks[platform.key]),
  );
  const { fields } = CONTACT_FORM_CONFIG;

  const inputClass =
    'w-full h-11 px-3.5 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none transition-colors';

  return (
    <section className={`section-space band-${band}`} id="contact">
      <div className="page-width">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
          <div className="text-center lg:text-left flex flex-col items-center lg:items-start justify-between lg:py-8 lg:pr-6">
            <div className="flex flex-col items-center lg:items-start">
              {availability && (
                <div className="mb-7 inline-flex flex-col items-center lg:items-start">
                  <p className="inline-flex items-center gap-2.5 text-sm font-semibold text-[var(--foreground)]">
                    <span className="status-dot-wrap" aria-hidden="true">
                      <span
                        className="status-dot-pulse"
                        style={{ backgroundColor: availability.indicatorColor }}
                      />
                      <span
                        className="status-dot-core"
                        style={{ backgroundColor: availability.indicatorColor }}
                      />
                    </span>
                    <span>{availability.displayText}</span>
                  </p>
                  {availability.supportingMessage && (
                    <p className="mt-1.5 text-xs text-muted-foreground leading-relaxed max-w-sm">
                      {availability.supportingMessage}
                    </p>
                  )}
                </div>
              )}

              <span data-light-reveal="muted" className="eyebrow mb-4">
                {CONTACT_FORM_CONFIG.eyebrow}
              </span>
              <h2 className="font-display font-extrabold text-4xl sm:text-5xl xl:text-[3.5rem] tracking-tight leading-[1.03] mb-5 text-balance">
                {CONTACT_FORM_CONFIG.headingLine1}
                <br />
                {CONTACT_FORM_CONFIG.headingPrefix}{' '}
                <span className="text-primary">
                  {CONTACT_FORM_CONFIG.headingHighlight}
                </span>
              </h2>
              <p
                data-light-reveal="muted"
                className="text-base sm:text-lg leading-relaxed text-muted-foreground max-w-md"
              >
                {CONTACT_FORM_CONFIG.subtitle}
              </p>
            </div>

            <div className="mt-10 lg:mt-12 pt-6 border-t border-[var(--border)] w-full flex flex-col items-center lg:items-start gap-6">
              <div className="flex flex-col sm:flex-row items-center gap-3">
                <Asterisk
                  data-light-shape
                  className="w-8 h-8 text-primary shrink-0"
                  strokeWidth={1.5}
                  aria-hidden="true"
                />
                <p data-light-reveal="muted" className="eyebrow">
                  {CONTACT_FORM_CONFIG.tagline}
                </p>
              </div>

              {activeSocials.length > 0 && (
                <div className="w-full flex flex-col items-center lg:items-start">
                  <h3 className="font-display font-bold text-base mb-1">
                    {CONTACT_COPY.socialHeading}
                  </h3>
                  <p className="text-sm text-muted-foreground mb-3.5">
                    {CONTACT_COPY.socialText}
                  </p>
                  <ul className="flex flex-wrap items-center justify-center lg:justify-start gap-2.5">
                    {activeSocials.map((platform) => {
                      const Icon = SOCIAL_ICONS[platform.key];
                      const href = settings?.socialLinks[platform.key] ?? '';
                      return (
                        <li key={platform.key}>
                          <a
                            href={href}
                            data-light-button
                            target="_blank"
                            rel="noopener noreferrer"
                            aria-label={`${platform.label} (opens in a new tab)`}
                            title={platform.label}
                            className="w-10 h-10 inline-flex items-center justify-center border border-[var(--border)] bg-[var(--card)] text-[var(--foreground)] hover:border-primary hover:text-primary transition-colors duration-200"
                          >
                            <Icon aria-hidden="true" />
                          </a>
                        </li>
                      );
                    })}
                  </ul>
                </div>
              )}
            </div>
          </div>

          <form
            className="w-full h-full flex flex-col justify-between gap-6 border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8"
            noValidate
            onSubmit={handleSubmit}
          >
            <div className="space-y-4">
              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel htmlFor="fullName" {...fields.fullName} />
                  <input
                    id="fullName"
                    name="fullName"
                    type="text"
                    required={fields.fullName.required}
                    autoComplete="name"
                    placeholder={fields.fullName.placeholder}
                    value={values.fullName}
                    onChange={(e) => updateField('fullName', e.target.value)}
                    aria-invalid={Boolean(errors.fullName)}
                    className={inputClass}
                  />
                  {errors.fullName && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.fullName}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="email" {...fields.email} />
                  <input
                    id="email"
                    name="email"
                    type="email"
                    required={fields.email.required}
                    autoComplete="email"
                    placeholder={fields.email.placeholder}
                    value={values.email}
                    onChange={(e) => updateField('email', e.target.value)}
                    aria-invalid={Boolean(errors.email)}
                    className={inputClass}
                  />
                  {errors.email && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.email}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel htmlFor="company" {...fields.company} />
                  <input
                    id="company"
                    name="company"
                    type="text"
                    autoComplete="organization"
                    placeholder={fields.company.placeholder}
                    value={values.company}
                    onChange={(e) => updateField('company', e.target.value)}
                    className={inputClass}
                  />
                  {errors.company && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.company}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="website" {...fields.website} />
                  <input
                    id="website"
                    name="website"
                    type="url"
                    autoComplete="url"
                    placeholder={fields.website.placeholder}
                    value={values.website}
                    onChange={(e) => updateField('website', e.target.value)}
                    aria-invalid={Boolean(errors.website)}
                    className={inputClass}
                  />
                  {errors.website && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.website}
                    </p>
                  )}
                </div>
              </div>

              <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                <div>
                  <FieldLabel htmlFor="projectType" {...fields.projectType} />
                  <select
                    id="projectType"
                    name="projectType"
                    required={fields.projectType.required}
                    value={values.projectType}
                    onChange={(e) =>
                      updateField(
                        'projectType',
                        e.target.value as InquiryFormValues['projectType'],
                      )
                    }
                    aria-invalid={Boolean(errors.projectType)}
                    className={inputClass}
                  >
                    <option value="">{fields.projectType.placeholder}</option>
                    {PROJECT_TYPES.map((type) => (
                      <option key={type} value={type}>
                        {type}
                      </option>
                    ))}
                  </select>
                  {errors.projectType && (
                    <p className="mt-1.5 text-xs text-[var(--destructive)]">
                      {errors.projectType}
                    </p>
                  )}
                </div>

                <div>
                  <FieldLabel htmlFor="collaboration" {...fields.collaboration} />
                  <select
                    id="collaboration"
                    name="collaboration"
                    value={values.collaboration}
                    onChange={(e) => updateField('collaboration', e.target.value)}
                    className={inputClass}
                  >
                    <option value="">{fields.collaboration.placeholder}</option>
                    {COLLABORATION_TYPES.map((opt) => (
                      <option key={opt} value={opt}>
                        {opt}
                      </option>
                    ))}
                  </select>
                </div>
              </div>

              <div>
                <FieldLabel htmlFor="budget" {...fields.budget} />
                <input
                  id="budget"
                  name="budget"
                  type="text"
                  placeholder={fields.budget.placeholder}
                  value={values.budget}
                  onChange={(e) => updateField('budget', e.target.value)}
                  className={inputClass}
                />
              </div>

              <div>
                <FieldLabel htmlFor="message" {...fields.message} />
                <textarea
                  id="message"
                  name="message"
                  required={fields.message.required}
                  rows={3}
                  placeholder={fields.message.placeholder}
                  value={values.message}
                  onChange={(e) => updateField('message', e.target.value)}
                  aria-invalid={Boolean(errors.message)}
                  className="w-full min-h-[112px] p-3.5 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] placeholder:text-muted-foreground/70 focus:border-primary focus:outline-none transition-colors resize-y"
                />
                {errors.message && (
                  <p className="mt-1.5 text-xs text-[var(--destructive)]">
                    {errors.message}
                  </p>
                )}
              </div>

              <div className="form-trap" aria-hidden="true">
                <label htmlFor="contact-confirm">Leave this field empty</label>
                <input
                  id="contact-confirm"
                  name="contact-confirm"
                  tabIndex={-1}
                  autoComplete="off"
                  value={trap}
                  onChange={(e) => setTrap(e.target.value)}
                />
              </div>
            </div>

            <div>
              <div className="pt-4 flex flex-col sm:flex-row sm:items-center justify-between gap-4 border-t border-[var(--border)]">
                <p className="text-xs text-muted-foreground sm:max-w-xs leading-relaxed">
                  {CONTACT_FORM_CONFIG.privacyNotice}
                </p>
                <button
                  type="submit"
                  data-light-button
                  disabled={status === 'submitting' || status === 'success'}
                  className="w-full sm:w-auto inline-flex items-center justify-center gap-2 h-11 px-7 bg-primary text-primary-foreground text-sm font-semibold whitespace-nowrap shrink-0 hover:opacity-90 disabled:opacity-60 transition-opacity"
                >
                  {status === 'submitting'
                    ? CONTACT_FORM_CONFIG.submittingLabel
                    : status === 'success'
                      ? CONTACT_FORM_CONFIG.submittedLabel
                      : CONTACT_FORM_CONFIG.submitLabel}
                  {status === 'success' ? (
                    <Check className="w-4 h-4" />
                  ) : (
                    <ArrowUpRight className="w-4 h-4" />
                  )}
                </button>
              </div>

              {notice && (
                <div
                  role={status === 'error' ? 'alert' : 'status'}
                  className={`pt-3 flex flex-wrap items-center justify-between gap-3 text-sm font-medium ${
                    status === 'error'
                      ? 'text-[var(--destructive)]'
                      : 'text-[var(--foreground)]'
                  }`}
                >
                  <span>{notice}</span>
                  {status === 'success' && (
                    <button
                      type="button"
                      onClick={handleReset}
                      className="text-xs font-semibold text-primary hover:underline whitespace-nowrap"
                    >
                      {CONTACT_FORM_CONFIG.sendAnotherLabel}
                    </button>
                  )}
                </div>
              )}
            </div>
          </form>
        </div>
      </div>
    </section>
  );
}


/* ==========================================================================
   FILE: src/components/ErrorBoundary.tsx
   ========================================================================== */
import React from 'react';

interface State {
  hasError: boolean;
  message: string;
}

export class ErrorBoundary extends React.Component<
  { children: React.ReactNode },
  State
> {
  constructor(props: { children: React.ReactNode }) {
    super(props);
    this.state = { hasError: false, message: '' };
  }

  static getDerivedStateFromError(error: Error): State {
    return {
      hasError: true,
      message: error.message || 'An unexpected error occurred.',
    };
  }

  override componentDidCatch(error: Error): void {
    console.error('Application Error:', error);
  }

  override render() {
    if (this.state.hasError) {
      return (
        <div className="min-h-screen flex items-center justify-center px-6 py-16">
          <div className="max-w-lg w-full border border-[var(--border)] bg-[var(--card)] p-8">
            <p className="eyebrow mb-3">Something went wrong</p>
            <h1 className="font-display text-2xl font-bold mb-3">
              We hit a temporary issue.
            </h1>
            <p className="text-sm text-muted-foreground mb-6 break-words">
              {this.state.message}
            </p>
            <button
              type="button"
              onClick={() => window.location.reload()}
              className="px-6 py-2.5 text-sm font-semibold bg-primary text-primary-foreground hover:opacity-90 transition-opacity"
            >
              Reload page
            </button>
          </div>
        </div>
      );
    }
    return this.props.children;
  }
}


/* ==========================================================================
   FILE: src/components/Icons.tsx
   ========================================================================== */
import React from 'react';

type IconProps = React.SVGProps<SVGSVGElement>;

export function InstagramIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <rect x="2" y="2" width="20" height="20" rx="5" />
      <circle cx="12" cy="12" r="4" />
      <circle cx="17.5" cy="6.5" r="0.7" fill="currentColor" />
    </svg>
  );
}

export function LinkedInIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M16 8a6 6 0 0 1 6 6v7h-4v-7a2 2 0 0 0-4 0v7h-4v-7a6 6 0 0 1 6-6z" />
      <rect x="2" y="9" width="4" height="12" />
      <circle cx="4" cy="4" r="2" />
    </svg>
  );
}

export function FacebookIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="none" stroke="currentColor" strokeWidth="1.8" strokeLinecap="round" strokeLinejoin="round" {...props}>
      <path d="M18 2h-3a5 5 0 0 0-5 5v3H7v4h3v8h4v-8h3l1-4h-4V7a1 1 0 0 1 1-1h3z" />
    </svg>
  );
}

export function BehanceIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="18" height="18" fill="currentColor" {...props}>
      <path d="M22 7h-7v-2h7v2zm1.726 10c-.442 1.297-2.029 3-5.101 3-3.074 0-5.564-1.729-5.564-5.675 0-3.91 2.325-5.92 5.466-5.92 3.082 0 4.964 1.782 5.375 4.426.078.506.109 1.188.095 2.14h-8.027c.13 3.211 3.483 3.312 4.588 2.029h3.168zm-7.686-4h4.965c-.105-1.547-1.136-2.219-2.477-2.219-1.466 0-2.277.768-2.488 2.219zm-9.574 6.988h-6.466v-14.967h6.953c5.476.081 5.58 5.444 2.72 6.906 3.461 1.26 3.577 8.061-3.207 8.061zm-3.466-8.988h3.584c2.508 0 2.906-3-.312-3h-3.272v3zm3.391 3h-3.391v3.016h3.341c3.055 0 2.868-3.016.05-3.016z" />
    </svg>
  );
}

export function XSocialIcon(props: IconProps) {
  return (
    <svg viewBox="0 0 24 24" width="16" height="16" fill="currentColor" {...props}>
      <path d="M18.244 2.25h3.308l-7.227 8.26 8.502 11.24H16.17l-5.214-6.817L4.99 21.75H1.68l7.73-8.835L1.254 2.25H8.08l4.713 6.231zm-1.161 17.52h1.833L7.084 4.126H5.117z" />
    </svg>
  );
}


/* ==========================================================================
   FILE: src/components/InteractiveLightCursor.tsx
   ========================================================================== */
import { useEffect, useMemo, useRef, useState } from 'react';
import {
  CURSOR_LIGHT_CONFIG,
  type CursorLightConfig,
} from '../data/cursorConfig';

interface InteractiveLightCursorProps {
  config?: Partial<CursorLightConfig>;
}

/**
 * Checks whether the given viewport point lies inside a spotlight-excluded section.
 */
class SectionExclusionManager {
  private readonly selector: string;
  private excluded = false;

  constructor(selector: string) {
    this.selector = selector;
  }

  evaluateAt(x: number, y: number): boolean {
    if (x < 0 || y < 0 || x > window.innerWidth || y > window.innerHeight) {
      return this.excluded;
    }
    const hit = document.elementFromPoint(x, y);
    this.excluded = Boolean(hit?.closest(this.selector));
    return this.excluded;
  }

  isExcluded(): boolean {
    return this.excluded;
  }
}

/**
 * Scales only the cursor dot smoothly while scrolling vertically,
 * reverting after a configurable idle delay with zero flicker.
 */
class ScrollInteraction {
  private readonly dotEl: HTMLElement;
  private readonly idleDelayMs: number;
  private idleTimer: number | undefined;
  private active = false;

  constructor(dotEl: HTMLElement, idleDelayMs: number) {
    this.dotEl = dotEl;
    this.idleDelayMs = idleDelayMs;
  }

  onScroll(): void {
    if (!this.active) {
      this.active = true;
      this.dotEl.classList.add('is-scrolling');
    }
    if (this.idleTimer !== undefined) {
      window.clearTimeout(this.idleTimer);
    }
    this.idleTimer = window.setTimeout(() => {
      this.active = false;
      this.dotEl.classList.remove('is-scrolling');
      this.idleTimer = undefined;
    }, this.idleDelayMs);
  }

  destroy(): void {
    if (this.idleTimer !== undefined) {
      window.clearTimeout(this.idleTimer);
      this.idleTimer = undefined;
    }
    this.dotEl.classList.remove('is-scrolling');
    this.active = false;
  }
}

/**
 * Drives proximity-based illumination for [data-light-reveal] typography
 * and [data-light-shape] decorative elements without layout thrashing.
 */
class LightRevealInteraction {
  private readonly cfg: CursorLightConfig;
  private targets: HTMLElement[] = [];
  private lastValues = new WeakMap<HTMLElement, number>();
  private observer: MutationObserver;

  constructor(cfg: CursorLightConfig) {
    this.cfg = cfg;
    this.refreshTargets();
    this.observer = new MutationObserver(() => {
      this.refreshTargets();
    });
    this.observer.observe(document.body, {
      childList: true,
      subtree: true,
    });
  }

  refreshTargets(): void {
    const selector = `${this.cfg.lightRevealSelector}, ${this.cfg.lightShapeSelector}`;
    this.targets = Array.from(document.querySelectorAll<HTMLElement>(selector));
  }

  private writeIntensity(el: HTMLElement, value: number): void {
    const rounded = Math.round(value * 100) / 100;
    const prev = this.lastValues.get(el);
    if (prev !== undefined && Math.abs(prev - rounded) < 0.01) return;
    this.lastValues.set(el, rounded);
    el.style.setProperty('--light-intensity', String(rounded));
  }

  resetAll(): void {
    for (const el of this.targets) {
      this.writeIntensity(el, 0);
    }
  }

  update(x: number, y: number, disabled: boolean): void {
    if (disabled) {
      this.resetAll();
      return;
    }
    const radius = this.cfg.lightRevealRadius;
    const vh = window.innerHeight;
    const vw = window.innerWidth;

    for (const el of this.targets) {
      const rect = el.getBoundingClientRect();
      // Skip elements far outside the current viewport
      if (
        rect.bottom < -radius ||
        rect.top > vh + radius ||
        rect.right < -radius ||
        rect.left > vw + radius
      ) {
        this.writeIntensity(el, 0);
        continue;
      }

      // Distance from spotlight center to nearest point on element bounds
      const dx = Math.max(rect.left - x, 0, x - rect.right);
      const dy = Math.max(rect.top - y, 0, y - rect.bottom);
      const dist = Math.hypot(dx, dy);

      if (dist >= radius) {
        this.writeIntensity(el, 0);
      } else {
        // Smooth cosine-eased proximity falloff
        const linear = 1 - dist / radius;
        const eased = linear * linear * (3 - 2 * linear);
        this.writeIntensity(el, eased);
      }
    }
  }

  destroy(): void {
    this.observer.disconnect();
    for (const el of this.targets) {
      el.style.removeProperty('--light-intensity');
    }
    this.targets = [];
  }
}

/**
 * Tracks cursor position locally inside interactive buttons via delegated
 * pointer events, driving clipped radial button illumination.
 */
class ButtonLightInteraction {
  private readonly cfg: CursorLightConfig;
  private activeButton: HTMLElement | null = null;

  constructor(cfg: CursorLightConfig) {
    this.cfg = cfg;
  }

  private clearActive(): void {
    if (!this.activeButton) return;
    this.activeButton.classList.remove('is-btn-lit');
    this.activeButton = null;
  }

  onPointerMove(e: PointerEvent, spotlightExcluded: boolean): void {
    if (spotlightExcluded) {
      this.clearActive();
      return;
    }
    const target = e.target as HTMLElement | null;
    const btn = target?.closest<HTMLElement>(this.cfg.buttonLightSelector) ?? null;

    if (!btn) {
      this.clearActive();
      return;
    }

    if (this.activeButton && this.activeButton !== btn) {
      this.activeButton.classList.remove('is-btn-lit');
    }

    const rect = btn.getBoundingClientRect();
    const localX = e.clientX - rect.left;
    const localY = e.clientY - rect.top;
    btn.style.setProperty('--btn-light-x', `${localX}px`);
    btn.style.setProperty('--btn-light-y', `${localY}px`);
    btn.classList.add('is-btn-lit');
    this.activeButton = btn;
  }

  onPointerLeave(): void {
    this.clearActive();
  }

  destroy(): void {
    this.clearActive();
  }
}

function AmbientSpotlight({
  spotlightRef,
  staticMode,
}: {
  spotlightRef?: React.RefObject<HTMLDivElement | null>;
  staticMode: boolean;
}) {
  if (staticMode) {
    return (
      <div
        className="light-spotlight-static"
        aria-hidden="true"
      />
    );
  }
  return (
    <div
      ref={spotlightRef}
      className="light-spotlight"
      aria-hidden="true"
    />
  );
}

function CursorDot({
  dotRef,
}: {
  dotRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div ref={dotRef} className="light-cursor-dot" aria-hidden="true">
      <span className="light-cursor-dot-core" />
    </div>
  );
}

/**
 * Reusable global Interactive Light Reveal Cursor system.
 * Uses requestAnimationFrame, GPU transforms, CSS custom properties,
 * zero per-frame React state updates, and full touch / reduced-motion support.
 */
export function InteractiveLightCursor({ config }: InteractiveLightCursorProps) {
  const cfg = useMemo(
    () => ({ ...CURSOR_LIGHT_CONFIG, ...config }),
    [config],
  );
  const spotlightRef = useRef<HTMLDivElement>(null);
  const dotRef = useRef<HTMLDivElement>(null);

  const [capabilities, setCapabilities] = useState<{
    finePointer: boolean;
    reducedMotion: boolean;
  }>(() => {
    if (typeof window === 'undefined') {
      return { finePointer: false, reducedMotion: false };
    }
    return {
      finePointer: window.matchMedia('(hover: hover) and (pointer: fine)').matches,
      reducedMotion: window.matchMedia('(prefers-reduced-motion: reduce)').matches,
    };
  });

  // Listen to input capability and reduced-motion preference changes dynamically.
  useEffect(() => {
    const pointerQuery = window.matchMedia('(hover: hover) and (pointer: fine)');
    const motionQuery = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      setCapabilities({
        finePointer: pointerQuery.matches,
        reducedMotion: motionQuery.matches,
      });
    };
    pointerQuery.addEventListener('change', sync);
    motionQuery.addEventListener('change', sync);
    return () => {
      pointerQuery.removeEventListener('change', sync);
      motionQuery.removeEventListener('change', sync);
    };
  }, []);

  // Push centralized configuration into CSS custom properties on :root.
  useEffect(() => {
    const root = document.documentElement.style;
    root.setProperty('--light-color-rgb', cfg.colorRgb);
    root.setProperty('--light-spotlight-size', `${cfg.spotlightRadius * 2}px`);
    root.setProperty('--light-opacity-light', String(cfg.spotlightOpacityLight));
    root.setProperty('--light-opacity-dark', String(cfg.spotlightOpacityDark));
    root.setProperty('--light-dot-size', `${cfg.dotSize}px`);
    root.setProperty('--light-scroll-scale', String(cfg.scrollScaleMultiplier));
    root.setProperty('--light-scroll-ms', `${cfg.scrollTransitionMs}ms`);
    root.setProperty('--light-fade-ms', `${cfg.fadeDurationMs}ms`);
    root.setProperty('--btn-light-radius', `${cfg.buttonLightRadius}px`);
    root.setProperty('--btn-light-opacity', String(cfg.buttonLightOpacity));
    root.setProperty(
      '--light-static-opacity-light',
      String(cfg.mobileStaticOpacityLight),
    );
    root.setProperty(
      '--light-static-opacity-dark',
      String(cfg.mobileStaticOpacityDark),
    );
  }, [
    cfg.buttonLightOpacity,
    cfg.buttonLightRadius,
    cfg.colorRgb,
    cfg.dotSize,
    cfg.fadeDurationMs,
    cfg.mobileStaticOpacityDark,
    cfg.mobileStaticOpacityLight,
    cfg.scrollScaleMultiplier,
    cfg.scrollTransitionMs,
    cfg.spotlightOpacityDark,
    cfg.spotlightOpacityLight,
    cfg.spotlightRadius,
  ]);

  const interactiveActive = capabilities.finePointer && !capabilities.reducedMotion;

  useEffect(() => {
    if (!interactiveActive) return;

    const spotlight = spotlightRef.current;
    const dot = dotRef.current;
    if (!spotlight || !dot) return;

    document.documentElement.classList.add('custom-cursor-enabled');

    const exclusion = new SectionExclusionManager(cfg.excludedSectionSelector);
    const scrollFx = new ScrollInteraction(dot, cfg.scrollIdleDelayMs);
    const reveals = new LightRevealInteraction(cfg);
    const buttonLight = new ButtonLightInteraction(cfg);

    let rafId = 0;
    let pointerVisible = false;
    let targetX = -cfg.spotlightRadius * 2;
    let targetY = -cfg.spotlightRadius * 2;
    let dotX = targetX;
    let dotY = targetY;
    let spotX = targetX;
    let spotY = targetY;
    let lastScrollUpdate = false;

    const applyTransforms = () => {
      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%)`;
      spotlight.style.transform = `translate3d(${spotX}px, ${spotY}px, 0) translate(-50%, -50%)`;
    };

    const syncExclusionState = () => {
      const isOff = exclusion.evaluateAt(targetX, targetY);
      spotlight.classList.toggle('is-spotlight-hidden', isOff);
      return isOff;
    };

    const tick = () => {
      const dDx = targetX - dotX;
      const dDy = targetY - dotY;
      const sDx = targetX - spotX;
      const sDy = targetY - spotY;

      dotX += dDx * cfg.dotSmoothness;
      dotY += dDy * cfg.dotSmoothness;
      spotX += sDx * cfg.spotlightSmoothness;
      spotY += sDy * cfg.spotlightSmoothness;

      applyTransforms();

      const isOff = exclusion.isExcluded();
      reveals.update(spotX, spotY, !pointerVisible || isOff);

      const dotSettled = Math.abs(dDx) < 0.15 && Math.abs(dDy) < 0.15;
      const spotSettled = Math.abs(sDx) < 0.15 && Math.abs(sDy) < 0.15;

      if (dotSettled && spotSettled && !lastScrollUpdate) {
        dotX = targetX;
        dotY = targetY;
        spotX = targetX;
        spotY = targetY;
        applyTransforms();
        rafId = 0;
        return;
      }

      lastScrollUpdate = false;
      rafId = requestAnimationFrame(tick);
    };

    const ensureLoop = () => {
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    const onPointerMove = (e: PointerEvent) => {
      if (e.pointerType === 'touch') return;
      targetX = e.clientX;
      targetY = e.clientY;

      if (!pointerVisible) {
        pointerVisible = true;
        dotX = targetX;
        dotY = targetY;
        // Start spotlight close so it glides in smoothly without sweeping from corner.
        spotX = targetX;
        spotY = targetY;
        dot.classList.add('is-visible');
        spotlight.classList.add('is-visible');
      }

      const isOff = syncExclusionState();
      buttonLight.onPointerMove(e, isOff);
      ensureLoop();
    };

    const onPointerLeave = () => {
      pointerVisible = false;
      dot.classList.remove('is-visible');
      spotlight.classList.remove('is-visible');
      reveals.resetAll();
      buttonLight.onPointerLeave();
    };

    const onScroll = () => {
      scrollFx.onScroll();
      if (pointerVisible) {
        syncExclusionState();
        lastScrollUpdate = true;
        ensureLoop();
      }
    };

    const onResize = () => {
      if (pointerVisible) {
        syncExclusionState();
        lastScrollUpdate = true;
        ensureLoop();
      }
    };

    document.addEventListener('pointermove', onPointerMove, { passive: true });
    document.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });

    return () => {
      document.documentElement.classList.remove('custom-cursor-enabled');
      document.removeEventListener('pointermove', onPointerMove);
      document.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
      if (rafId) cancelAnimationFrame(rafId);
      scrollFx.destroy();
      reveals.destroy();
      buttonLight.destroy();
    };
  }, [
    cfg,
    interactiveActive,
  ]);

  // Respect prefers-reduced-motion: render no cursor dot or animated glow.
  if (capabilities.reducedMotion) {
    return null;
  }

  // Touch-only devices: render subtle static electric-blue ambient glow only.
  if (!capabilities.finePointer) {
    return <AmbientSpotlight staticMode />;
  }

  return (
    <>
      <AmbientSpotlight spotlightRef={spotlightRef} staticMode={false} />
      <CursorDot dotRef={dotRef} />
    </>
  );
}


/* ==========================================================================
   FILE: src/components/MagneticSkills.tsx
   ========================================================================== */
import React, { useEffect, useRef } from 'react';
import { SKILL_BADGES } from '../data/portfolio';

export function MagneticSkills() {
  const fieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const nodes = Array.from(
      field.querySelectorAll<HTMLDivElement>('.float-skill'),
    );
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const state = nodes.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
    let pointer: { x: number; y: number } | null = null;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = field.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onPointerLeave = () => {
      pointer = null;
    };

    const tick = (now: number) => {
      const rect = field.getBoundingClientRect();
      nodes.forEach((node, idx) => {
        const s = state[idx];
        const cfg = SKILL_BADGES[idx];
        if (!s || !cfg) return;

        const driftY = reducedMotion ? 0 : Math.sin(now / 1400 + idx * 1.7) * 9;
        const driftX = reducedMotion ? 0 : Math.cos(now / 1900 + idx) * 6;

        if (pointer) {
          const cx = (cfg.x / 100) * rect.width + s.x;
          const cy = (cfg.y / 100) * rect.height + s.y;
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy) || 1;
          const radius = 165 * cfg.size;
          if (dist < radius) {
            const force = (1 - dist / radius) * 2.5;
            s.vx += (dx / dist) * force;
            s.vy += (dy / dist) * force;
          }
        }

        s.vx += -s.x * 0.014;
        s.vy += -s.y * 0.014;
        s.vx *= 0.9;
        s.vy *= 0.9;
        s.x += s.vx;
        s.y += s.vy;

        const maxX = rect.width * 0.36;
        const maxY = rect.height * 0.36;
        s.x = Math.max(-maxX, Math.min(maxX, s.x));
        s.y = Math.max(-maxY, Math.min(maxY, s.y));

        node.style.transform = `translate(-50%, -50%) translate(${
          s.x + driftX
        }px, ${s.y + driftY}px) rotate(${s.vx * 1.4}deg)`;
      });
      rafId = requestAnimationFrame(tick);
    };

    field.addEventListener('pointermove', onPointerMove);
    field.addEventListener('pointerleave', onPointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      field.removeEventListener('pointermove', onPointerMove);
      field.removeEventListener('pointerleave', onPointerLeave);
    };
  }, []);

  return (
    <div
      ref={fieldRef}
      className="float-field"
      role="list"
      aria-label="Creative apps"
    >
      {SKILL_BADGES.map((badge) => (
        <div
          key={badge.label}
          role="listitem"
          aria-label={badge.label}
          title={badge.label}
          className={`float-skill tone-${badge.tone}`}
          style={
            {
              left: `${badge.x}%`,
              top: `${badge.y}%`,
              '--s': badge.size,
            } as React.CSSProperties
          }
        >
          <span className="float-icon" aria-hidden="true">
            <span className="float-icon-name">{badge.name}</span>
          </span>
        </div>
      ))}
    </div>
  );
}


/* ==========================================================================
   FILE: src/components/PortfolioSections.tsx
   ========================================================================== */
import {
  ArrowUpRight,
  Asterisk,
  Plus,
} from 'lucide-react';
import {
  PROJECTS,
  SERVICES,
  type ProjectFormat,
} from '../data/portfolio';
import { BrandWordmark } from './BrandWordmark';
import { MagneticSkills } from './MagneticSkills';
import { VideoCarousel } from './VideoCarousel';

interface SectionHeadingProps {
  label?: string;
  title: string;
  subtitle?: string;
  linkTo?: string;
  linkLabel?: string;
  onNavigate?: (path: string) => void;
}

export function SectionHeading({
  label = 'The Portfolio',
  title,
  subtitle,
  linkTo,
  linkLabel,
  onNavigate,
}: SectionHeadingProps) {
  return (
    <div className="max-w-2xl mx-auto text-center flex flex-col items-center gap-4 mb-12 md:mb-14">
      <span className="eyebrow">{label}</span>
      <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-[1.06] text-balance">
        {title}
        <span className="text-primary">.</span>
      </h2>
      {subtitle && (
        <p className="text-sm sm:text-[15px] leading-relaxed text-muted-foreground max-w-lg">
          {subtitle}
        </p>
      )}
      {linkTo && onNavigate && (
        <a
          href={linkTo}
          onClick={(e) => {
            e.preventDefault();
            onNavigate(linkTo);
          }}
          className="mt-1 inline-flex items-center gap-1.5 text-sm font-semibold hover:text-primary transition-colors whitespace-nowrap"
        >
          {linkLabel ?? 'All projects'}
          <ArrowUpRight className="w-4 h-4" />
        </a>
      )}
    </div>
  );
}

export function HeroSection({
  onNavigate,
}: {
  onNavigate: (path: string) => void;
}) {
  return (
    <section className="band-canvas pt-10 sm:pt-14 pb-16 sm:pb-24">
      <div className="page-width text-center flex flex-col items-center">
        <div className="w-full flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pb-4">
          <span className="eyebrow">Creative thinking. Thoughtful editing.</span>
          <span className="hidden sm:inline text-muted-foreground/40" aria-hidden="true">
            ·
          </span>
          <span className="eyebrow">Independent video editor · Portfolio</span>
        </div>

        <div className="py-12 sm:py-16 lg:py-20 flex flex-col items-center">
          <div className="inline-flex items-center gap-2.5 mb-7 text-primary">
            <Asterisk
              data-light-shape
              className="w-5 h-5"
              strokeWidth={1.7}
              aria-hidden="true"
            />
            <span
              data-light-reveal="bright"
              className="text-[11px] font-bold tracking-[0.2em] uppercase text-[var(--foreground)]"
            >
              Video Editor <span className="text-primary">↗</span>
            </span>
          </div>

          <BrandWordmark variant="hero" asHeading />

          <p
            data-light-reveal="muted"
            className="mt-16 sm:mt-20 text-base sm:text-lg leading-relaxed text-muted-foreground max-w-lg text-balance"
          >
            Turning{' '}
            <span data-light-reveal="accent" className="font-semibold">
              ideas
            </span>{' '}
            into visual experiences through thoughtful editing &amp;{' '}
            <span data-light-reveal="accent" className="font-semibold">
              creative storytelling
            </span>
            .
          </p>
        </div>
      </div>
    </section>
  );
}

export function CarouselSection({
  format,
  onNavigate,
}: {
  format: ProjectFormat;
  onNavigate: (path: string) => void;
}) {
  const isShort = format === 'short';
  const items = PROJECTS.filter((p) => p.format === format);

  return (
    <section
      id={isShort ? 'short-form' : 'long-form'}
      data-cursor-spotlight="off"
      className={`section-space ${isShort ? 'band-surface' : 'band-tint'}`}
    >
      <div className="page-width">
        <SectionHeading
          label={isShort ? 'Short-form' : 'Long-form'}
          title={isShort ? 'Small format. Big energy' : 'Give the story room'}
          subtitle={
            isShort
              ? 'Short-form edits. A strong hook, a clear message, and not a second wasted.'
              : 'Long-form videos. Thoughtful narratives, purposeful pacing, and the bigger picture.'
          }
        />
        <VideoCarousel items={items} format={format} onNavigate={onNavigate} />
      </div>
    </section>
  );
}

export function AboutSection({
  full = false,
  onNavigate,
  band = 'surface',
}: {
  full?: boolean;
  onNavigate?: (path: string) => void;
  band?: 'canvas' | 'surface' | 'tint';
}) {
  return (
    <section className={`section-space band-${band}`}>
      <div className="page-width">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
          <div className="w-full h-full border border-[var(--border)] bg-[var(--card)] flex flex-col overflow-hidden">
            <div className="relative w-full aspect-[4/5] lg:aspect-auto lg:flex-1 lg:min-h-[420px] overflow-hidden bg-[var(--secondary)]">
              <img
                src="/assets/aistudio/Gemini_Generated_Image_jvacxijvacxijvac_c1f1de25.png"
                alt="Aqeel Ahmad — Video Editor"
                className="absolute inset-0 w-full h-full object-cover object-[50%_14%]"
              />
            </div>
            <div className="w-full flex items-center justify-between gap-4 border-t border-[var(--border)] px-7 sm:px-9 py-5 bg-[var(--card)]">
              <span
                data-light-reveal="bright"
                className="font-display font-extrabold tracking-[-0.04em] text-2xl sm:text-[1.75rem] leading-none text-[var(--foreground)]"
              >
                Aqeel Ahmad
              </span>
              <Asterisk
                data-light-shape
                className="w-7 h-7 text-primary shrink-0"
                strokeWidth={1.5}
                aria-hidden="true"
              />
            </div>
          </div>

          <div className="flex flex-col justify-between text-center lg:text-left items-center lg:items-start lg:py-9 lg:pl-4">
            <div className="flex flex-col items-center lg:items-start">
              <span className="eyebrow mb-4">A little about me</span>
              <h2 className="font-display font-extrabold text-4xl sm:text-5xl xl:text-[3.3rem] tracking-tight leading-[1.04] mb-6 text-balance">
                More than cuts.
                <br />
                <span className="text-primary">A point of view.</span>
              </h2>
              <p
                data-light-reveal="bright"
                className="text-lg sm:text-xl font-medium leading-relaxed mb-5 max-w-xl"
              >
                I’m Aqeel Ahmad, a video editor passionate about transforming ideas
                into engaging visual experiences.
              </p>
              <p
                data-light-reveal="muted"
                className="text-[15px] leading-relaxed text-muted-foreground max-w-xl"
              >
                I believe great editing goes beyond arranging clips. It’s about
                understanding the message, creating rhythm, building emotion, and
                presenting stories in a way that connects with audiences.
              </p>
            </div>

            <div className="mt-8 lg:mt-10 pt-5 border-t border-[var(--border)] w-full flex flex-col sm:flex-row items-center justify-between gap-4">
              <p
                data-light-reveal="muted"
                className="text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-xs"
              >
                Creative thinking. Technical precision. A thoughtful approach to
                every frame.
              </p>

              {!full && onNavigate && (
                <a
                  href="/about"
                  data-light-button
                  onClick={(e) => {
                    e.preventDefault();
                    onNavigate('/about');
                  }}
                  className="inline-flex items-center justify-center gap-2 h-11 px-7 border border-[var(--border)] bg-[var(--card)] text-sm font-semibold whitespace-nowrap shrink-0 hover:border-primary hover:text-primary transition-colors"
                >
                  More about me
                  <ArrowUpRight className="w-4 h-4" />
                </a>
              )}
            </div>
          </div>
        </div>
      </div>
    </section>
  );
}

export function ServicesSection({
  band = 'surface',
}: {
  band?: 'canvas' | 'surface' | 'tint';
}) {
  return (
    <section className={`section-space band-${band}`}>
      <div className="page-width max-w-4xl mx-auto">
        <SectionHeading
          label="Capabilities"
          title="What I bring to the edit"
          subtitle="From the first idea to the final frame. Creative support, shaped around your story."
        />

        <div className="border-t border-[var(--border)]">
          {SERVICES.map((service, idx) => (
            <details
              key={service.title}
              className="service-item border-b border-[var(--border)] group text-center"
            >
              <summary className="py-7 sm:py-8 flex flex-col items-center gap-2.5 hover:text-primary transition-colors">
                <span className="text-xs font-bold text-primary tabular-nums">
                  {String(idx + 1).padStart(2, '0')}
                </span>
                <h3 className="font-display font-bold text-xl sm:text-2xl tracking-tight">
                  {service.title}
                </h3>
                <span className="text-xs text-muted-foreground">
                  {service.deliverables}
                </span>
                <Plus
                  className="service-plus w-5 h-5 mt-1 text-muted-foreground transition-transform duration-200"
                  aria-hidden="true"
                />
              </summary>
              <div className="pb-7 flex justify-center">
                <p className="text-[15px] leading-relaxed text-[var(--foreground)] max-w-xl">
                  {service.description}
                </p>
              </div>
            </details>
          ))}
        </div>
      </div>
    </section>
  );
}

export function SkillsSection({
  band = 'tint',
}: {
  band?: 'canvas' | 'surface' | 'tint';
}) {
  return (
    <section className={`section-space band-${band} overflow-hidden`}>
      <div className="page-width">
        <div className="max-w-2xl mx-auto text-center flex flex-col items-center gap-3 mb-6">
          <span className="eyebrow">The tools. The craft.</span>
          <h2 className="font-display font-extrabold text-3xl sm:text-4xl lg:text-5xl tracking-tight leading-[1.06]">
            Ideas first.
            <br />
            Tools second<span className="text-primary">.</span>
          </h2>
          <p className="text-sm font-medium text-muted-foreground">
            Move your cursor through the field — try to catch one.
          </p>
        </div>
      </div>

      <div className="w-full max-w-[1600px] mx-auto px-4 sm:px-8">
        <MagneticSkills />
      </div>
    </section>
  );
}


/* ==========================================================================
   FILE: src/components/ProjectCard.tsx
   ========================================================================== */
import { ArrowUpRight, Film } from 'lucide-react';
import { useState } from 'react';
import type { ProjectItem } from '../data/portfolio';

interface ProjectCardProps {
  project: ProjectItem;
  compact?: boolean;
  onNavigate: (path: string) => void;
}

export function ProjectPosterArt({ project }: { project: ProjectItem }) {
  return (
    <div
      className={`w-full h-full flex flex-col justify-between p-5 sm:p-6 tone-${project.tone}`}
    >
      <div className="flex items-center justify-between text-[11px] font-bold tracking-[0.14em] uppercase opacity-80 tabular-nums">
        <span>AC / {project.number}</span>
        <Film className="w-4 h-4" aria-hidden="true" />
      </div>

      <div className="font-display font-extrabold tracking-tight leading-[0.94] text-2xl sm:text-3xl">
        {project.format === 'short' ? (
          <>
            SHORT
            <br />
            FORM
          </>
        ) : (
          <>
            A STORY.
            <br />
            A NEW
            <br />
            PERSPECTIVE.
          </>
        )}
        <span className="inline-block ml-2 opacity-80" aria-hidden="true">
          ✳
        </span>
      </div>

      <div className="flex items-center justify-between text-[10px] font-semibold tracking-[0.14em] uppercase opacity-75 tabular-nums">
        <span>{project.format === 'short' ? '9:16' : '16:9'} / Video Editing</span>
        <span>Frame {project.number}</span>
      </div>
    </div>
  );
}

export function ProjectCard({
  project,
  compact = false,
  onNavigate,
}: ProjectCardProps) {
  const [imgFailed, setImgFailed] = useState(false);
  const showImage = Boolean(project.poster && !imgFailed);

  return (
    <a
      href={`/work/${project.slug}`}
      onClick={(e) => {
        e.preventDefault();
        onNavigate(`/work/${project.slug}`);
      }}
      className="group block border border-[var(--border)] bg-[var(--card)] hover:border-primary transition-colors overflow-hidden"
    >
      <div
        className={`relative overflow-hidden ${
          compact ? 'aspect-[4/3]' : 'aspect-[4/5]'
        }`}
      >
        {showImage ? (
          <>
            <img
              src={project.poster}
              alt={`${project.title} — ${project.category}`}
              referrerPolicy="no-referrer"
              onError={() => setImgFailed(true)}
              className="w-full h-full object-cover transition-transform duration-500 ease-out group-hover:scale-[1.04]"
            />
            <div className="absolute inset-0 bg-gradient-to-t from-black/80 via-black/25 to-transparent" />
            <div className="absolute top-4 left-4 right-4 flex items-center justify-between text-[11px] font-bold tracking-[0.12em] uppercase text-white/90 tabular-nums">
              <span>AC / {project.number}</span>
              <span>{project.format === 'short' ? '9:16' : '16:9'}</span>
            </div>
            <div className="absolute bottom-4 left-4 right-4 flex items-end justify-between text-white">
              <span className="font-display font-bold text-lg leading-tight">
                {project.title}
              </span>
              <ArrowUpRight className="w-4 h-4 shrink-0 transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5" />
            </div>
          </>
        ) : (
          <ProjectPosterArt project={project} />
        )}
      </div>

      <div className="p-5 flex flex-col items-center justify-center text-center gap-1.5 border-t border-[var(--border)]">
        <div className="flex items-center justify-center gap-2 text-xs text-muted-foreground tabular-nums">
          <span>{project.category}</span>
          <span aria-hidden="true">·</span>
          <span>{project.format === 'short' ? 'Short-form' : 'Long-form'}</span>
        </div>
        <h3 className="inline-flex items-center justify-center gap-1.5 font-display font-bold text-lg leading-snug text-[var(--foreground)] group-hover:text-primary transition-colors">
          <span>{project.title}</span>
          <ArrowUpRight
            className="w-4 h-4 shrink-0 text-muted-foreground group-hover:text-primary transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
            aria-hidden="true"
          />
        </h3>
      </div>
    </a>
  );
}


/* ==========================================================================
   FILE: src/components/SiteLayout.tsx
   ========================================================================== */
import React, { useEffect, useState } from 'react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { BrandWordmark } from './BrandWordmark';

interface SiteLayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export function SiteLayout({
  onNavigate,
  children,
}: SiteLayoutProps) {
  const { dark, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);

  useEffect(() => {
    const onScroll = () => setScrolled(window.scrollY > 8);
    onScroll();
    window.addEventListener('scroll', onScroll, { passive: true });
    return () => window.removeEventListener('scroll', onScroll);
  }, []);

  const handleLinkClick = (e: React.MouseEvent, path: string) => {
    e.preventDefault();
    onNavigate(path);
  };

  return (
    <div className="min-h-screen flex flex-col">
      <a
        href="#main"
        className="sr-only focus:not-sr-only focus:fixed focus:top-4 focus:left-4 focus:z-50 focus:px-4 focus:py-2 focus:bg-primary focus:text-primary-foreground focus:text-sm focus:font-semibold"
      >
        Skip to content
      </a>

      <header
        className={`site-header sticky top-0 z-40 w-full border-b border-[var(--border)] bg-[var(--background)]/92 backdrop-blur-md transition-shadow duration-200 ${
          scrolled ? 'shadow-[0_6px_24px_oklch(0%_0_0_/_0.08)] dark:shadow-[0_8px_28px_oklch(0%_0_0_/_0.42)]' : ''
        }`}
      >
        <div className="page-width flex items-center justify-between gap-2 sm:gap-6 h-[4.5rem] md:h-20">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label="aqeel creates home"
            className="inline-flex items-center shrink-0 hover:opacity-90 transition-opacity"
          >
            <BrandWordmark variant="header" />
          </a>

          <div className="flex items-center gap-2 sm:gap-3 shrink-0">
            <button
              type="button"
              data-light-button
              onClick={toggleTheme}
              aria-label={dark ? 'Switch to light theme' : 'Switch to dark theme'}
              title={dark ? 'Light theme' : 'Dark theme'}
              className="inline-flex items-center justify-center w-9 h-9 text-[var(--foreground)] hover:text-primary hover:bg-[var(--secondary)] transition-colors"
            >
              {dark ? <Sun className="w-4 h-4" /> : <Moon className="w-4 h-4" />}
            </button>

            <a
              href="/contact"
              data-light-button
              onClick={(e) => handleLinkClick(e, '/contact')}
              className="group inline-flex items-center gap-1.5 h-9 sm:h-11 px-4 sm:px-6 bg-[var(--cta-bg)] text-[var(--cta-fg)] text-xs font-extrabold tracking-wide whitespace-nowrap shrink-0 shadow-[var(--cta-glow)] hover:bg-[var(--cta-hover)] hover:shadow-[var(--cta-glow-hover)] hover:-translate-y-0.5 active:translate-y-0 transition-all duration-200 focus-visible:outline-2 focus-visible:outline-offset-2 focus-visible:outline-[var(--cta-bg)]"
            >
              Let’s talk
              <ArrowUpRight
                className="w-3.5 h-3.5 stroke-[2.5] transition-transform duration-200 group-hover:translate-x-0.5 group-hover:-translate-y-0.5"
                aria-hidden="true"
              />
            </a>
          </div>
        </div>
      </header>

      <main id="main" className="flex-1">
        {children}
      </main>

      <footer className="w-full mt-auto border-t border-[var(--border)] bg-[var(--background)]">
        <div className="page-width py-10 flex flex-col sm:flex-row items-center justify-between gap-4">
          <a
            href="/"
            onClick={(e) => handleLinkClick(e, '/')}
            aria-label="aqeel creates home"
            className="inline-flex items-center shrink-0 hover:opacity-90 transition-opacity"
          >
            <BrandWordmark variant="footer" />
          </a>

          <div className="flex flex-wrap items-center justify-center gap-x-5 gap-y-2 text-xs text-muted-foreground">
            <span>© 2026 Aqeel Ahmad</span>
            <span aria-hidden="true">·</span>
            <span>Thoughtfully cut. Creatively made.</span>
            <span aria-hidden="true">·</span>
            <a
              href="/admin"
              onClick={(e) => handleLinkClick(e, '/admin')}
              className="hover:text-primary transition-colors whitespace-nowrap"
            >
              Studio
            </a>
          </div>

          <button
            type="button"
            data-light-button
            onClick={() => window.scrollTo({ top: 0, behavior: 'smooth' })}
            aria-label="Back to top"
            title="Back to top"
            className="inline-flex items-center justify-center w-9 h-9 border border-[var(--border)] hover:border-primary hover:text-primary transition-colors"
          >
            <ArrowUpRight className="w-4 h-4 -rotate-45" aria-hidden="true" />
          </button>
        </div>
      </footer>
    </div>
  );
}


/* ==========================================================================
   FILE: src/components/VideoCarousel.tsx
   ========================================================================== */
import React, { useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ProjectFormat, ProjectItem } from '../data/portfolio';

function wrapIndex(index: number, length: number): number {
  if (length === 0) return 0;
  return ((index % length) + length) % length;
}

interface VideoCarouselProps {
  items: ProjectItem[];
  format: ProjectFormat;
  onNavigate: (path: string) => void;
}

const SLOT_OFFSETS = [-3, -2, -1, 0, 1, 2, 3] as const;

export function VideoCarousel({
  items,
  format,
  onNavigate,
}: VideoCarouselProps) {
  // Unbounded virtual index so slides never snap backward across the stage when looping.
  const [stepIndex, setStepIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [failedImages, setFailedImages] = useState<Record<string, boolean>>({});
  const total = items.length;

  const step = (delta: number) => {
    setMuted(true);
    setStepIndex((prev) => prev + delta);
  };

  if (total === 0) return null;

  return (
    <div
      className={`short-carousel carousel-${format}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={format === 'short' ? 'Short-form videos' : 'Long-form videos'}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          step(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          step(1);
        }
      }}
    >
      <div className="short-stage">
        {SLOT_OFFSETS.map((offset) => {
          const virtualIndex = stepIndex + offset;
          const project = items[wrapIndex(virtualIndex, total)];
          const isActive = offset === 0;
          const isFar = Math.abs(offset) > 2;
          const hasImage = Boolean(project.poster && !failedImages[project.slug]);

          const absOffset = Math.abs(offset);
          const fadeLeft =
            offset < 0
              ? Math.min(1, 0.56 + absOffset * 0.22)
              : offset > 1
                ? Math.min(0.55, (absOffset - 1) * 0.42)
                : 0;
          const fadeRight =
            offset > 0
              ? Math.min(1, 0.56 + absOffset * 0.22)
              : offset < -1
                ? Math.min(0.55, (absOffset - 1) * 0.42)
                : 0;

          return (
            <div
              key={virtualIndex}
              className={`short-slide ${isActive ? 'is-active' : ''} ${
                isFar ? 'is-far' : ''
              }`}
              style={
                {
                  '--offset': offset,
                  '--abs': absOffset,
                  '--fade-left': fadeLeft,
                  '--fade-right': fadeRight,
                } as React.CSSProperties
              }
              aria-hidden={!isActive}
              onClick={() => {
                if (!isActive && !isFar) step(offset);
              }}
            >
              <div className="short-slide-media">
                {hasImage ? (
                  <img
                    src={project.poster}
                    alt={project.title}
                    referrerPolicy="no-referrer"
                    onError={() =>
                      setFailedImages((prev) => ({
                        ...prev,
                        [project.slug]: true,
                      }))
                    }
                    className="w-full h-full object-cover"
                  />
                ) : (
                  <div className={`w-full h-full tone-${project.tone}`} />
                )}

                {isActive && (
                  <button
                    type="button"
                    onClick={(e) => {
                      e.stopPropagation();
                      setMuted((m) => !m);
                    }}
                    aria-label={muted ? 'Unmute video' : 'Mute video'}
                    title="Audio toggle activates once final video footage is uploaded"
                    className="absolute top-4 right-4 w-9 h-9 inline-flex items-center justify-center bg-black/40 text-white backdrop-blur-sm border border-white/20 hover:bg-black/60 transition-colors"
                  >
                    {muted ? (
                      <VolumeX className="w-4 h-4" />
                    ) : (
                      <Volume2 className="w-4 h-4" />
                    )}
                  </button>
                )}
              </div>
            </div>
          );
        })}

        {total > 1 && (
          <>
            <button
              type="button"
              onClick={() => step(-1)}
              aria-label="Previous video"
              className="carousel-nav-btn carousel-nav-prev"
            >
              <ArrowLeft className="w-5 h-5" />
            </button>
            <button
              type="button"
              onClick={() => step(1)}
              aria-label="Next video"
              className="carousel-nav-btn carousel-nav-next"
            >
              <ArrowRight className="w-5 h-5" />
            </button>
          </>
        )}
      </div>
    </div>
  );
}


/* ==========================================================================
   FILE: src/pages/AdminPage.tsx
   ========================================================================== */
import React, { useEffect, useMemo, useState } from 'react';
import {
  ArrowLeft,
  Check,
  Copy,
  Download,
  LogOut,
  Plus,
  Search,
  Trash2,
} from 'lucide-react';
import { useAuth } from '../components/AuthContext';
import {
  INDICATOR_COLOR_PRESETS,
  TIMEZONE_OPTIONS,
} from '../data/contactConfig';
import {
  DEFAULT_AVAILABILITY_PRESETS,
  SOCIAL_PLATFORMS,
} from '../data/portfolio';
import {
  evaluateTemporarySchedule,
  fetchAuthoritativeNowMs,
  formatUtcInTimezone,
  splitDateTimeValue,
} from '../lib/availability';
import {
  deleteAvailabilityPreset,
  deleteInquiryAdmin,
  EMPTY_SETTINGS,
  fetchSiteSettings,
  listAvailabilityPresets,
  listInquiries,
  saveAvailabilityPreset,
  saveSiteSettings,
  updateInquiryAdmin,
  type AvailabilityPresetRecord,
  type InquiryRecord,
  type SiteSettingsRecord,
} from '../lib/store';
import {
  availabilityPresetSchema,
  INQUIRY_STATUS_LABELS,
  INQUIRY_STATUSES,
  normalizeInquiryStatus,
  PROJECT_TYPES,
  socialLinksSchema,
  type InquiryStatus,
} from '../lib/validation';

type AdminTab = 'inquiries' | 'availability' | 'social';

function formatDate(ts: InquiryRecord['createdAt']): string {
  if (!ts) return 'Just now';
  return ts.toDate().toLocaleDateString(undefined, {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
  });
}

function escapeCsvCell(value: string): string {
  const safe = value.replace(/"/g, '""');
  return `"${safe}"`;
}

export function AdminPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { user, authReady, isAdmin, signOut } = useAuth();
  const [tab, setTab] = useState<AdminTab>('inquiries');
  const [inquiries, setInquiries] = useState<InquiryRecord[]>([]);
  const [presets, setPresets] = useState<AvailabilityPresetRecord[]>([]);
  const [settings, setSettings] = useState<SiteSettingsRecord>(EMPTY_SETTINGS);
  const [loading, setLoading] = useState(true);
  const [toast, setToast] = useState('');
  const [errorMsg, setErrorMsg] = useState('');

  // Inquiries controls
  const [searchTerm, setSearchTerm] = useState('');
  const [statusFilter, setStatusFilter] = useState<'all' | InquiryStatus>('all');
  const [projectTypeFilter, setProjectTypeFilter] = useState<string>('all');
  const [selectedId, setSelectedId] = useState<string | null>(null);
  const [noteDraft, setNoteDraft] = useState('');
  const [confirmDeleteId, setConfirmDeleteId] = useState<string | null>(null);
  const [busyId, setBusyId] = useState<string | null>(null);
  const [emailConfigured, setEmailConfigured] = useState<boolean | null>(null);
  const [serverNowMs, setServerNowMs] = useState<number>(() => Date.now());

  // Availability preset form
  const [editingPresetId, setEditingPresetId] = useState<string | null>(null);
  const [presetName, setPresetName] = useState('');
  const [presetDisplay, setPresetDisplay] = useState('');
  const [presetColor, setPresetColor] = useState('#22C55E');
  const [presetMessage, setPresetMessage] = useState('');
  const [presetActive, setPresetActive] = useState(true);
  const [presetOrder, setPresetOrder] = useState(0);

  // Social form draft
  const [socialDraft, setSocialDraft] = useState({
    instagram: '',
    linkedin: '',
    facebook: '',
    behance: '',
    x: '',
  });

  // Temporary availability draft (separate date, end time, timezone, message)
  const [tempDraft, setTempDraft] = useState({
    temporaryEnabled: false,
    temporaryStatusId: '',
    startDate: '',
    endDate: '',
    endTime: '23:59',
    temporaryTimezone: 'Asia/Karachi',
    temporaryMessage: '',
  });

  const notify = (msg: string) => {
    setToast(msg);
    setErrorMsg('');
    window.setTimeout(() => setToast((prev) => (prev === msg ? '' : prev)), 3500);
  };

  useEffect(() => {
    if (!authReady) return;
    if (!user) {
      onNavigate('/auth');
      return;
    }
    if (!isAdmin) {
      setLoading(false);
      return;
    }

    let active = true;
    setLoading(true);
    Promise.all([
      listInquiries(),
      listAvailabilityPresets(true),
      fetchSiteSettings(),
      fetchAuthoritativeNowMs(),
      fetch('/api/email/status', { cache: 'no-store' })
        .then((r) => (r.ok ? (r.json() as Promise<{ configured?: boolean }>) : null))
        .catch(() => null),
    ])
      .then(([inq, pre, set, clock, mailStatus]) => {
        if (!active) return;
        setInquiries(inq);
        setPresets(pre);
        setSettings(set);
        setServerNowMs(clock.nowMs);
        setEmailConfigured(mailStatus ? Boolean(mailStatus.configured) : null);
        setSocialDraft({
          instagram: set.instagram,
          linkedin: set.linkedin,
          facebook: set.facebook,
          behance: set.behance,
          x: set.x,
        });
        const startParts = splitDateTimeValue(set.temporaryStartAt);
        const endParts = splitDateTimeValue(set.temporaryEndAt);
        setTempDraft({
          temporaryEnabled: set.temporaryEnabled,
          temporaryStatusId: set.temporaryStatusId,
          startDate: startParts.date,
          endDate: endParts.date,
          endTime: endParts.time || '23:59',
          temporaryTimezone: set.temporaryTimezone || 'Asia/Karachi',
          temporaryMessage: set.temporaryMessage || '',
        });
        if (inq.length > 0 && !selectedId) {
          setSelectedId(inq[0].id);
          setNoteDraft(inq[0].privateNotes);
        }
      })
      .catch(() => {
        if (active) setErrorMsg('Unable to load studio records.');
      })
      .finally(() => {
        if (active) setLoading(false);
      });

    return () => {
      active = false;
    };
  }, [authReady, user, isAdmin, onNavigate]);

  const filteredInquiries = useMemo(() => {
    const q = searchTerm.trim().toLowerCase();
    return inquiries.filter((item) => {
      const normalizedStatus = normalizeInquiryStatus(item.status);
      if (statusFilter !== 'all' && normalizedStatus !== statusFilter) return false;
      if (projectTypeFilter !== 'all' && item.projectType !== projectTypeFilter) {
        return false;
      }
      if (!q) return true;
      return (
        item.fullName.toLowerCase().includes(q) ||
        item.email.toLowerCase().includes(q) ||
        item.company.toLowerCase().includes(q) ||
        item.projectType.toLowerCase().includes(q) ||
        item.message.toLowerCase().includes(q)
      );
    });
  }, [inquiries, searchTerm, statusFilter, projectTypeFilter]);

  const selectedInquiry = inquiries.find((i) => i.id === selectedId) ?? null;

  const selectInquiry = (inq: InquiryRecord) => {
    setSelectedId(inq.id);
    setNoteDraft(inq.privateNotes);
  };

  const handleStatusChange = async (inq: InquiryRecord, status: InquiryStatus) => {
    setBusyId(inq.id);
    try {
      await updateInquiryAdmin(inq.id, { status }, inq);
      setInquiries((prev) =>
        prev.map((item) => (item.id === inq.id ? { ...item, status } : item)),
      );
      notify('Status updated.');
    } catch {
      setErrorMsg('Could not update inquiry status.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveNotes = async () => {
    if (!selectedInquiry) return;
    setBusyId(selectedInquiry.id);
    try {
      await updateInquiryAdmin(
        selectedInquiry.id,
        { privateNotes: noteDraft },
        selectedInquiry,
      );
      setInquiries((prev) =>
        prev.map((item) =>
          item.id === selectedInquiry.id
            ? { ...item, privateNotes: noteDraft }
            : item,
        ),
      );
      notify('Private notes saved.');
    } catch {
      setErrorMsg('Could not save private notes.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeleteInquiry = async (id: string) => {
    setBusyId(id);
    try {
      await deleteInquiryAdmin(id);
      setInquiries((prev) => {
        const remaining = prev.filter((item) => item.id !== id);
        if (selectedId === id) {
          setSelectedId(remaining[0]?.id ?? null);
          setNoteDraft(remaining[0]?.privateNotes ?? '');
        }
        return remaining;
      });
      setConfirmDeleteId(null);
      notify('Inquiry deleted.');
    } catch {
      setErrorMsg('Could not delete inquiry.');
    } finally {
      setBusyId(null);
    }
  };

  const handleCopyEmail = async (email: string) => {
    try {
      await navigator.clipboard.writeText(email);
      notify('Email copied to clipboard.');
    } catch {
      setErrorMsg('The email could not be copied. Select it and copy it by hand.');
    }
  };

  const handleExportCsv = () => {
    const header = [
      'Name',
      'Email',
      'Company',
      'Website',
      'Project Type',
      'Collaboration',
      'Budget',
      'Status',
      'Date',
      'Message',
      'Private Notes',
    ];
    const rows = filteredInquiries.map((inq) => [
      inq.fullName,
      inq.email,
      inq.company,
      inq.website,
      inq.projectType,
      inq.collaboration,
      inq.budget,
      INQUIRY_STATUS_LABELS[inq.status] ?? inq.status,
      formatDate(inq.createdAt),
      inq.message,
      inq.privateNotes,
    ]);
    const csv = [header, ...rows]
      .map((row) => row.map((cell) => escapeCsvCell(String(cell))).join(','))
      .join('\n');
    const blob = new Blob([csv], { type: 'text/csv;charset=utf-8;' });
    const url = URL.createObjectURL(blob);
    const link = document.createElement('a');
    link.href = url;
    link.download = `inquiries-${new Date().toISOString().slice(0, 10)}.csv`;
    link.click();
    URL.revokeObjectURL(url);
  };

  const resetPresetForm = () => {
    setEditingPresetId(null);
    setPresetName('');
    setPresetDisplay('');
    setPresetColor('#22C55E');
    setPresetMessage('');
    setPresetActive(true);
    setPresetOrder(presets.length);
  };

  const missingDefaultPresets = DEFAULT_AVAILABILITY_PRESETS.filter(
    (template) =>
      !presets.some(
        (existing) =>
          existing.displayText.toLowerCase() === template.displayText.toLowerCase(),
      ),
  );

  const handleSeedDefaultPresets = async () => {
    if (missingDefaultPresets.length === 0) return;
    setBusyId('seed');
    try {
      for (const preset of missingDefaultPresets) {
        await saveAvailabilityPreset(null, {
          name: preset.name,
          displayText: preset.displayText,
          indicatorColor: preset.indicatorColor,
          supportingMessage: preset.supportingMessage,
          sortOrder: preset.sortOrder,
          isActive: preset.isActive,
        });
      }
      const next = await listAvailabilityPresets(true);
      setPresets(next);
      if (next[0] && !settings.currentStatusId) {
        const merged = { ...settings, currentStatusId: next[0].id };
        await saveSiteSettings(merged);
        setSettings(merged);
      }
      notify(`Added ${missingDefaultPresets.length} availability template(s).`);
    } catch {
      setErrorMsg('Could not add starter availability presets.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSavePreset = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = availabilityPresetSchema.safeParse({
      name: presetName,
      displayText: presetDisplay,
      indicatorColor: presetColor,
      supportingMessage: presetMessage,
      sortOrder: Number(presetOrder) || 0,
      isActive: presetActive,
    });
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid status preset.');
      return;
    }
    setBusyId('preset');
    try {
      await saveAvailabilityPreset(editingPresetId, parsed.data);
      const next = await listAvailabilityPresets(true);
      setPresets(next);
      resetPresetForm();
      notify('Status saved.');
    } catch {
      setErrorMsg('Could not save status preset.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSetCurrentStatus = async (statusId: string) => {
    setBusyId('current-status');
    try {
      const merged = { ...settings, currentStatusId: statusId };
      await saveSiteSettings(merged);
      setSettings(merged);
      notify('Current availability updated.');
    } catch {
      setErrorMsg('Could not update current availability.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveTemporary = async (e: React.FormEvent) => {
    e.preventDefault();
    const startAt = tempDraft.startDate ? `${tempDraft.startDate}T00:00` : '';
    const endAt = tempDraft.endDate
      ? `${tempDraft.endDate}T${tempDraft.endTime || '23:59'}`
      : '';
    if (tempDraft.temporaryEnabled && !tempDraft.temporaryStatusId) {
      setErrorMsg('Please select a temporary availability status.');
      return;
    }
    setBusyId('temp');
    try {
      const merged = {
        ...settings,
        temporaryEnabled: tempDraft.temporaryEnabled,
        temporaryStatusId: tempDraft.temporaryStatusId,
        temporaryStartAt: startAt,
        temporaryEndAt: endAt,
        temporaryTimezone: tempDraft.temporaryTimezone.trim() || 'Asia/Karachi',
        temporaryMessage: tempDraft.temporaryMessage.trim(),
      };
      await saveSiteSettings(merged);
      const clock = await fetchAuthoritativeNowMs();
      setServerNowMs(clock.nowMs);
      setSettings(merged);
      notify('Temporary availability schedule saved.');
    } catch {
      setErrorMsg('Could not save temporary availability.');
    } finally {
      setBusyId(null);
    }
  };

  const handleDeletePreset = async (id: string) => {
    setBusyId(id);
    try {
      await deleteAvailabilityPreset(id);
      const next = await listAvailabilityPresets(true);
      setPresets(next);
      if (settings.currentStatusId === id) {
        const merged = { ...settings, currentStatusId: '' };
        await saveSiteSettings(merged);
        setSettings(merged);
      }
      notify('Status deleted.');
    } catch {
      setErrorMsg('Could not delete status preset.');
    } finally {
      setBusyId(null);
    }
  };

  const handleSaveSocials = async (e: React.FormEvent) => {
    e.preventDefault();
    const parsed = socialLinksSchema.safeParse(socialDraft);
    if (!parsed.success) {
      setErrorMsg(parsed.error.issues[0]?.message ?? 'Invalid URL format.');
      return;
    }
    setBusyId('social');
    try {
      const merged = { ...settings, ...parsed.data };
      await saveSiteSettings(merged);
      setSettings(merged);
      notify('Social links saved.');
    } catch {
      setErrorMsg('Could not save social links.');
    } finally {
      setBusyId(null);
    }
  };

  if (!authReady || loading) {
    return (
      <div className="min-h-screen flex items-center justify-center px-6">
        <p className="text-sm text-muted-foreground">Loading studio…</p>
      </div>
    );
  }

  if (!user) return null;

  if (!isAdmin) {
    return (
      <main className="min-h-screen flex items-center justify-center px-6 py-16">
        <div className="max-w-md w-full border border-[var(--border)] bg-[var(--card)] p-8">
          <span className="eyebrow mb-3">Restricted</span>
          <h1 className="font-display font-bold text-2xl mb-2">
            Studio access required
          </h1>
          <p className="text-sm text-muted-foreground mb-6">
            Signed in as {user.email}. This account does not have administrator
            access to the studio dashboard.
          </p>
          <div className="flex items-center gap-3">
            <button
              type="button"
              onClick={async () => {
                await signOut();
                onNavigate('/');
              }}
              className="px-5 py-2.5 bg-primary text-primary-foreground text-sm font-semibold"
            >
              Sign out
            </button>
            <button
              type="button"
              onClick={() => onNavigate('/')}
              className="px-5 py-2.5 border border-[var(--border)] text-sm font-semibold"
            >
              Back home
            </button>
          </div>
        </div>
      </main>
    );
  }

  const inputClass =
    'w-full h-10 px-3 bg-[var(--background)] border border-[var(--border)] text-sm text-[var(--foreground)] focus:border-primary focus:outline-none';

  return (
    <div className="min-h-screen flex flex-col">
      <header className="border-b border-[var(--border)] bg-[var(--card)]">
        <div className="page-width h-20 flex items-center justify-between gap-6">
          <div className="flex items-center gap-5 min-w-0">
            <a
              href="/"
              onClick={(e) => {
                e.preventDefault();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 text-xs font-semibold text-muted-foreground hover:text-primary whitespace-nowrap shrink-0"
            >
              <ArrowLeft className="w-3.5 h-3.5" />
              Portfolio
            </a>
            <span className="text-[var(--border)]">|</span>
            <h1 className="font-display font-bold text-lg whitespace-nowrap truncate">
              Studio admin
            </h1>
          </div>

          <div className="flex items-center gap-4 shrink-0">
            <span className="hidden sm:inline text-xs text-muted-foreground truncate max-w-[200px]">
              {user.email}
            </span>
            <button
              type="button"
              onClick={async () => {
                await signOut();
                onNavigate('/');
              }}
              className="inline-flex items-center gap-1.5 h-9 px-3.5 border border-[var(--border)] text-xs font-semibold hover:border-primary hover:text-primary transition-colors whitespace-nowrap"
            >
              <LogOut className="w-3.5 h-3.5" />
              Sign out
            </button>
          </div>
        </div>
      </header>

      <main className="page-width py-10 flex-1 space-y-8">
        <div className="flex flex-wrap items-center justify-between gap-4 border-b border-[var(--border)] pb-4">
          <div className="flex items-center gap-2" role="tablist" aria-label="Admin sections">
            {(
              [
                ['inquiries', 'Inquiries'],
                ['availability', 'Availability'],
                ['social', 'Social links'],
              ] as const
            ).map(([key, label]) => (
              <button
                key={key}
                type="button"
                role="tab"
                aria-selected={tab === key}
                onClick={() => setTab(key)}
                className={`px-4 py-2 text-xs font-semibold transition-colors whitespace-nowrap ${
                  tab === key
                    ? 'bg-primary text-primary-foreground'
                    : 'border border-[var(--border)] text-[var(--foreground)] hover:border-primary'
                }`}
              >
                {label}
              </button>
            ))}
          </div>

          <div className="min-h-[20px] text-xs font-semibold">
            {toast && (
              <span className="inline-flex items-center gap-1.5 text-primary">
                <Check className="w-3.5 h-3.5" />
                {toast}
              </span>
            )}
            {errorMsg && (
              <span className="text-[var(--destructive)]" role="alert">
                {errorMsg}
              </span>
            )}
          </div>
        </div>

        {tab === 'inquiries' && (
          <div className="space-y-6">
            {emailConfigured === false && (
              <div className="border border-[var(--border)] bg-[var(--secondary)] px-4 py-3 text-xs text-muted-foreground">
                Email notifications are prepared but not yet active. Add{' '}
                <strong className="text-[var(--foreground)]">RESEND_API_KEY</strong> and{' '}
                <strong className="text-[var(--foreground)]">NOTIFICATION_EMAIL</strong> to
                your server environment to enable email alerts. Inquiries are saved securely
                in Firestore regardless.
              </div>
            )}

            <div className="flex flex-col md:flex-row md:items-center justify-between gap-4">
              <div className="flex flex-wrap items-center gap-3 flex-1">
                <div className="relative flex-1 min-w-[220px] max-w-sm">
                  <Search className="w-4 h-4 text-muted-foreground absolute left-3 top-1/2 -translate-y-1/2" />
                  <input
                    type="search"
                    value={searchTerm}
                    onChange={(e) => setSearchTerm(e.target.value)}
                    placeholder="Search name, email, or project…"
                    className={`${inputClass} pl-9`}
                  />
                </div>
                <select
                  aria-label="Filter by project type"
                  value={projectTypeFilter}
                  onChange={(e) => setProjectTypeFilter(e.target.value)}
                  className={`${inputClass} w-auto`}
                >
                  <option value="all">All project types</option>
                  {PROJECT_TYPES.map((type) => (
                    <option key={type} value={type}>
                      {type}
                    </option>
                  ))}
                </select>
                <select
                  aria-label="Filter by inquiry status"
                  value={statusFilter}
                  onChange={(e) =>
                    setStatusFilter(e.target.value as 'all' | InquiryStatus)
                  }
                  className={`${inputClass} w-auto`}
                >
                  <option value="all">All statuses ({inquiries.length})</option>
                  {INQUIRY_STATUSES.map((s) => (
                    <option key={s} value={s}>
                      {INQUIRY_STATUS_LABELS[s]}
                    </option>
                  ))}
                </select>
              </div>

              <button
                type="button"
                onClick={handleExportCsv}
                disabled={filteredInquiries.length === 0}
                className="inline-flex items-center gap-2 h-10 px-4 border border-[var(--border)] text-xs font-semibold hover:border-primary hover:text-primary disabled:opacity-40 whitespace-nowrap"
              >
                <Download className="w-3.5 h-3.5" />
                Export CSV
              </button>
            </div>

            {filteredInquiries.length === 0 ? (
              <div className="border border-[var(--border)] bg-[var(--card)] p-12 text-center">
                <p className="text-sm text-muted-foreground">
                  {inquiries.length === 0
                    ? 'No inquiries received yet.'
                    : 'No inquiries match these filters.'}
                </p>
              </div>
            ) : (
              <div className="grid grid-cols-1 lg:grid-cols-12 gap-6 items-start">
                <div className="lg:col-span-5 border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
                  {filteredInquiries.map((inq) => (
                    <button
                      key={inq.id}
                      type="button"
                      onClick={() => selectInquiry(inq)}
                      className={`w-full text-left p-4 hover:bg-[var(--secondary)] transition-colors ${
                        selectedInquiry?.id === inq.id ? 'bg-[var(--secondary)]' : ''
                      }`}
                    >
                      <div className="flex items-center justify-between gap-2 mb-1">
                        <span className="font-semibold text-sm truncate">
                          {inq.fullName}
                        </span>
                        <span className="text-[11px] text-muted-foreground tabular-nums shrink-0">
                          {INQUIRY_STATUS_LABELS[inq.status]} · {formatDate(inq.createdAt)}
                        </span>
                      </div>
                      <p className="text-xs text-muted-foreground truncate">
                        {inq.projectType}
                        {inq.budget ? ` · ${inq.budget}` : ''}
                      </p>
                    </button>
                  ))}
                </div>

                {selectedInquiry && (
                  <div className="lg:col-span-7 border border-[var(--border)] bg-[var(--card)] p-6 space-y-6">
                    <div className="flex flex-wrap items-start justify-between gap-4 border-b border-[var(--border)] pb-5">
                      <div>
                        <h2 className="font-display font-bold text-2xl mb-1">
                          {selectedInquiry.fullName}
                        </h2>
                        <div className="flex flex-wrap items-center gap-3 text-xs text-muted-foreground">
                          <span>{selectedInquiry.email}</span>
                          <button
                            type="button"
                            onClick={() => handleCopyEmail(selectedInquiry.email)}
                            className="inline-flex items-center gap-1 text-primary hover:underline"
                          >
                            <Copy className="w-3 h-3" />
                            Copy
                          </button>
                          {selectedInquiry.company && (
                            <span>· {selectedInquiry.company}</span>
                          )}
                        </div>
                      </div>

                      <div className="flex items-center gap-2">
                        <select
                          aria-label="Inquiry status"
                          value={normalizeInquiryStatus(selectedInquiry.status)}
                          disabled={busyId === selectedInquiry.id}
                          onChange={(e) =>
                            handleStatusChange(
                              selectedInquiry,
                              e.target.value as InquiryStatus,
                            )
                          }
                          className={`${inputClass} w-auto`}
                        >
                          {INQUIRY_STATUSES.map((s) => (
                            <option key={s} value={s}>
                              {INQUIRY_STATUS_LABELS[s]}
                            </option>
                          ))}
                        </select>

                        <button
                          type="button"
                          onClick={() => setConfirmDeleteId(selectedInquiry.id)}
                          aria-label="Delete inquiry"
                          className="w-10 h-10 inline-flex items-center justify-center border border-[var(--border)] text-muted-foreground hover:text-[var(--destructive)] hover:border-[var(--destructive)]"
                        >
                          <Trash2 className="w-4 h-4" />
                        </button>
                      </div>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-3 gap-4 text-xs">
                      <div>
                        <span className="text-muted-foreground block mb-1">
                          Project type
                        </span>
                        <span className="font-semibold">
                          {selectedInquiry.projectType}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block mb-1">
                          Collaboration
                        </span>
                        <span className="font-semibold">
                          {selectedInquiry.collaboration || 'Not specified'}
                        </span>
                      </div>
                      <div>
                        <span className="text-muted-foreground block mb-1">
                          Budget range
                        </span>
                        <span className="font-semibold">
                          {selectedInquiry.budget || 'Not specified'}
                        </span>
                      </div>
                    </div>

                    {selectedInquiry.website && (
                      <div className="text-xs">
                        <span className="text-muted-foreground block mb-1">
                          Reference link
                        </span>
                        <a
                          href={selectedInquiry.website}
                          target="_blank"
                          rel="noopener noreferrer"
                          className="text-primary hover:underline break-all"
                        >
                          {selectedInquiry.website}
                        </a>
                      </div>
                    )}

                    <div>
                      <span className="text-xs text-muted-foreground block mb-2">
                        Message
                      </span>
                      <p className="text-sm leading-relaxed whitespace-pre-wrap border border-[var(--border)] bg-[var(--background)] p-4">
                        {selectedInquiry.message}
                      </p>
                    </div>

                    <div className="space-y-3 pt-4 border-t border-[var(--border)]">
                      <label htmlFor="privateNotes" className="text-xs font-semibold block">
                        Private notes
                      </label>
                      <textarea
                        id="privateNotes"
                        rows={3}
                        value={noteDraft}
                        onChange={(e) => setNoteDraft(e.target.value)}
                        placeholder="Add internal notes for this inquiry…"
                        className="w-full p-3 bg-[var(--background)] border border-[var(--border)] text-sm focus:border-primary focus:outline-none resize-y"
                      />
                      <button
                        type="button"
                        disabled={
                          busyId === selectedInquiry.id ||
                          noteDraft === selectedInquiry.privateNotes
                        }
                        onClick={handleSaveNotes}
                        className="h-9 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-40"
                      >
                        Save notes
                      </button>
                    </div>
                  </div>
                )}
              </div>
            )}
          </div>
        )}

        {tab === 'availability' && (
          <div className="grid grid-cols-1 lg:grid-cols-12 gap-8 items-start">
            <div className="lg:col-span-7 space-y-6">
              <div className="flex flex-wrap items-center justify-between gap-4">
                <h2 className="font-display font-bold text-xl">
                  Availability statuses
                </h2>
                {missingDefaultPresets.length > 0 && (
                  <button
                    type="button"
                    disabled={busyId === 'seed'}
                    onClick={handleSeedDefaultPresets}
                    className="inline-flex items-center gap-1.5 h-9 px-4 border border-[var(--border)] text-xs font-semibold hover:border-primary"
                  >
                    <Plus className="w-3.5 h-3.5" />
                    {presets.length === 0
                      ? 'Add 7 standard templates'
                      : `Add ${missingDefaultPresets.length} missing templates`}
                  </button>
                )}
              </div>

              {presets.length === 0 ? (
                <div className="border border-[var(--border)] bg-[var(--card)] p-8 text-sm text-muted-foreground">
                  No availability statuses configured yet. Create one using the
                  form or add starter statuses.
                </div>
              ) : (
                <div className="border border-[var(--border)] bg-[var(--card)] divide-y divide-[var(--border)]">
                  {presets.map((preset) => {
                    const isCurrent = settings.currentStatusId === preset.id;
                    return (
                      <div
                        key={preset.id}
                        className="p-5 flex flex-col sm:flex-row sm:items-center justify-between gap-4"
                      >
                        <div className="space-y-1 min-w-0">
                          <div className="flex items-center gap-2.5">
                            <span
                              className="w-2.5 h-2.5 rounded-full shrink-0"
                              style={{ backgroundColor: preset.indicatorColor }}
                              aria-hidden="true"
                            />
                            <span className="font-semibold text-sm">
                              {preset.displayText}
                            </span>
                            {!preset.isActive && (
                              <span className="text-[11px] text-muted-foreground">
                                (Hidden from visitors)
                              </span>
                            )}
                          </div>
                          <p className="text-xs text-muted-foreground pl-5">
                            {preset.supportingMessage || preset.name}
                          </p>
                        </div>

                        <div className="flex items-center gap-2 shrink-0">
                          <button
                            type="button"
                            disabled={isCurrent || busyId === 'current-status'}
                            onClick={() => handleSetCurrentStatus(preset.id)}
                            className={`h-8 px-3 text-xs font-semibold border transition-colors ${
                              isCurrent
                                ? 'bg-primary text-primary-foreground border-primary'
                                : 'border-[var(--border)] hover:border-primary'
                            }`}
                          >
                            {isCurrent ? 'Current' : 'Set active'}
                          </button>
                          <button
                            type="button"
                            onClick={() => {
                              setEditingPresetId(preset.id);
                              setPresetName(preset.name);
                              setPresetDisplay(preset.displayText);
                              setPresetColor(preset.indicatorColor);
                              setPresetMessage(preset.supportingMessage);
                              setPresetActive(preset.isActive);
                              setPresetOrder(preset.sortOrder);
                            }}
                            className="h-8 px-3 text-xs font-semibold border border-[var(--border)] hover:border-primary"
                          >
                            Edit
                          </button>
                          <button
                            type="button"
                            aria-label={`Delete ${preset.name}`}
                            onClick={() => handleDeletePreset(preset.id)}
                            className="w-8 h-8 inline-flex items-center justify-center border border-[var(--border)] text-muted-foreground hover:text-[var(--destructive)]"
                          >
                            <Trash2 className="w-3.5 h-3.5" />
                          </button>
                        </div>
                      </div>
                    );
                  })}
                </div>
              )}

              {(() => {
                const liveSchedule = evaluateTemporarySchedule(
                  {
                    temporaryEnabled: settings.temporaryEnabled,
                    temporaryStatusId: settings.temporaryStatusId,
                    temporaryStartAt: settings.temporaryStartAt,
                    temporaryEndAt: settings.temporaryEndAt,
                    temporaryTimezone: settings.temporaryTimezone,
                  },
                  serverNowMs,
                );
                const stateLabel =
                  liveSchedule.state === 'active'
                    ? 'Active now'
                    : liveSchedule.state === 'scheduled'
                      ? 'Scheduled'
                      : liveSchedule.state === 'expired'
                        ? 'Expired (reverted to default)'
                        : 'Disabled';

                return (
                  <form
                    onSubmit={handleSaveTemporary}
                    className="border border-[var(--border)] bg-[var(--card)] p-6 space-y-4"
                  >
                    <div className="flex flex-wrap items-center justify-between gap-4">
                      <div>
                        <h3 className="font-display font-bold text-lg">
                          Temporary schedule override
                        </h3>
                        <p className="text-xs text-muted-foreground mt-0.5">
                          Current state:{' '}
                          <strong className="text-[var(--foreground)]">
                            {stateLabel}
                          </strong>
                          {liveSchedule.endUtcMs !== null && (
                            <>
                              {' '}
                              · Ends{' '}
                              {formatUtcInTimezone(
                                liveSchedule.endUtcMs,
                                liveSchedule.timezone,
                              )}{' '}
                              ({liveSchedule.timezone})
                            </>
                          )}
                        </p>
                      </div>
                      <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                        <input
                          type="checkbox"
                          checked={tempDraft.temporaryEnabled}
                          onChange={(e) =>
                            setTempDraft((prev) => ({
                              ...prev,
                              temporaryEnabled: e.target.checked,
                            }))
                          }
                        />
                        Enabled
                      </label>
                    </div>

                    <div className="grid grid-cols-1 sm:grid-cols-2 gap-4">
                      <div>
                        <label
                          htmlFor="temp-status"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Availability status
                        </label>
                        <select
                          id="temp-status"
                          value={tempDraft.temporaryStatusId}
                          onChange={(e) =>
                            setTempDraft((prev) => ({
                              ...prev,
                              temporaryStatusId: e.target.value,
                            }))
                          }
                          className={inputClass}
                        >
                          <option value="">Select status</option>
                          {presets.map((p) => (
                            <option key={p.id} value={p.id}>
                              {p.displayText}
                            </option>
                          ))}
                        </select>
                      </div>

                      <div>
                        <label
                          htmlFor="temp-timezone"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Timezone
                        </label>
                        <select
                          id="temp-timezone"
                          value={
                            TIMEZONE_OPTIONS.some(
                              (tz) => tz.value === tempDraft.temporaryTimezone,
                            )
                              ? tempDraft.temporaryTimezone
                              : 'custom'
                          }
                          onChange={(e) => {
                            if (e.target.value !== 'custom') {
                              setTempDraft((prev) => ({
                                ...prev,
                                temporaryTimezone: e.target.value,
                              }));
                            }
                          }}
                          className={inputClass}
                        >
                          {TIMEZONE_OPTIONS.map((tz) => (
                            <option key={tz.value} value={tz.value}>
                              {tz.label}
                            </option>
                          ))}
                          <option value="custom">Custom IANA timezone</option>
                        </select>
                        {!TIMEZONE_OPTIONS.some(
                          (tz) => tz.value === tempDraft.temporaryTimezone,
                        ) && (
                          <input
                            type="text"
                            aria-label="Custom IANA timezone"
                            placeholder="e.g. Asia/Karachi"
                            value={tempDraft.temporaryTimezone}
                            onChange={(e) =>
                              setTempDraft((prev) => ({
                                ...prev,
                                temporaryTimezone: e.target.value,
                              }))
                            }
                            className={`${inputClass} mt-2`}
                          />
                        )}
                      </div>

                      <div>
                        <label
                          htmlFor="temp-start-date"
                          className="block text-xs font-semibold mb-1.5"
                        >
                          Start date
                        </label>
                        <input
                          id="temp-start-date"
                          type="date"
                          value={tempDraft.startDate}
                          onChange={(e) =>
                            setTempDraft((prev) => ({
                              ...prev,
                              startDate: e.target.value,
                            }))
                          }
                          className={inputClass}
                        />
                      </div>

                      <div className="grid grid-cols-2 gap-3">
                        <div>
                          <label
                            htmlFor="temp-end-date"
                            className="block text-xs font-semibold mb-1.5"
                          >
                            End date
                          </label>
                          <input
                            id="temp-end-date"
                            type="date"
                            value={tempDraft.endDate}
                            onChange={(e) =>
                              setTempDraft((prev) => ({
                                ...prev,
                                endDate: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                        <div>
                          <label
                            htmlFor="temp-end-time"
                            className="block text-xs font-semibold mb-1.5"
                          >
                            End time
                          </label>
                          <input
                            id="temp-end-time"
                            type="time"
                            value={tempDraft.endTime}
                            onChange={(e) =>
                              setTempDraft((prev) => ({
                                ...prev,
                                endTime: e.target.value,
                              }))
                            }
                            className={inputClass}
                          />
                        </div>
                      </div>
                    </div>

                    <div>
                      <label
                        htmlFor="temp-message"
                        className="block text-xs font-semibold mb-1.5"
                      >
                        Optional status message
                      </label>
                      <input
                        id="temp-message"
                        type="text"
                        maxLength={240}
                        placeholder="e.g. Available for new projects from January 16."
                        value={tempDraft.temporaryMessage}
                        onChange={(e) =>
                          setTempDraft((prev) => ({
                            ...prev,
                            temporaryMessage: e.target.value,
                          }))
                        }
                        className={inputClass}
                      />
                      <p className="mt-1 text-[11px] text-muted-foreground">
                        When the end date and time pass in {tempDraft.temporaryTimezone},
                        the site automatically restores your default availability status.
                      </p>
                    </div>

                    <button
                      type="submit"
                      disabled={busyId === 'temp'}
                      className="h-9 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                    >
                      Save schedule
                    </button>
                  </form>
                );
              })()}
            </div>

            <form
              onSubmit={handleSavePreset}
              className="lg:col-span-5 border border-[var(--border)] bg-[var(--card)] p-6 space-y-4"
            >
              <h3 className="font-display font-bold text-lg">
                {editingPresetId ? 'Edit status' : 'Add status'}
              </h3>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Internal name
                </label>
                <input
                  type="text"
                  required
                  value={presetName}
                  onChange={(e) => setPresetName(e.target.value)}
                  placeholder="e.g. Available"
                  className={inputClass}
                />
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Public display text
                </label>
                <input
                  type="text"
                  required
                  value={presetDisplay}
                  onChange={(e) => setPresetDisplay(e.target.value)}
                  placeholder="e.g. Available for new projects"
                  className={inputClass}
                />
              </div>

              <div className="grid grid-cols-2 gap-4">
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Indicator color
                  </label>
                  <div className="flex items-center gap-2">
                    <input
                      type="color"
                      aria-label="Pick indicator color"
                      value={presetColor}
                      onChange={(e) => setPresetColor(e.target.value)}
                      className="w-10 h-10 p-0.5 bg-[var(--background)] border border-[var(--border)]"
                    />
                    <input
                      type="text"
                      value={presetColor}
                      onChange={(e) => setPresetColor(e.target.value)}
                      className={inputClass}
                    />
                  </div>
                  <div className="flex flex-wrap items-center gap-1.5 mt-2">
                    {INDICATOR_COLOR_PRESETS.map((swatch) => (
                      <button
                        key={swatch.value}
                        type="button"
                        onClick={() => setPresetColor(swatch.value)}
                        title={swatch.label}
                        aria-label={swatch.label}
                        className={`w-5 h-5 rounded-full border ${
                          presetColor.toLowerCase() === swatch.value.toLowerCase()
                            ? 'border-[var(--foreground)] scale-110'
                            : 'border-[var(--border)]'
                        } transition-transform`}
                        style={{ backgroundColor: swatch.value }}
                      />
                    ))}
                  </div>
                </div>
                <div>
                  <label className="block text-xs font-semibold mb-1.5">
                    Sort order
                  </label>
                  <input
                    type="number"
                    min={0}
                    max={1000}
                    value={presetOrder}
                    onChange={(e) => setPresetOrder(Number(e.target.value))}
                    className={inputClass}
                  />
                </div>
              </div>

              <div>
                <label className="block text-xs font-semibold mb-1.5">
                  Supporting message
                </label>
                <input
                  type="text"
                  value={presetMessage}
                  onChange={(e) => setPresetMessage(e.target.value)}
                  placeholder="Short note shown beneath the status"
                  className={inputClass}
                />
              </div>

              <label className="inline-flex items-center gap-2 text-xs font-semibold cursor-pointer">
                <input
                  type="checkbox"
                  checked={presetActive}
                  onChange={(e) => setPresetActive(e.target.checked)}
                />
                Visible to visitors when active
              </label>

              <div className="flex items-center gap-2 pt-2">
                <button
                  type="submit"
                  disabled={busyId === 'preset'}
                  className="h-9 px-5 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
                >
                  {editingPresetId ? 'Update status' : 'Create status'}
                </button>
                {editingPresetId && (
                  <button
                    type="button"
                    onClick={resetPresetForm}
                    className="h-9 px-4 border border-[var(--border)] text-xs font-semibold"
                  >
                    Cancel
                  </button>
                )}
              </div>
            </form>
          </div>
        )}

        {tab === 'social' && (
          <form
            onSubmit={handleSaveSocials}
            className="max-w-xl border border-[var(--border)] bg-[var(--card)] p-6 sm:p-8 space-y-5"
          >
            <div>
              <h2 className="font-display font-bold text-xl mb-1">
                Social links
              </h2>
              <p className="text-xs text-muted-foreground">
                Only platforms with a saved URL appear on the public contact
                section.
              </p>
            </div>

            {SOCIAL_PLATFORMS.map((platform) => (
              <div key={platform.key}>
                <label
                  htmlFor={`social-${platform.key}`}
                  className="block text-xs font-semibold mb-1.5"
                >
                  {platform.label}
                </label>
                <input
                  id={`social-${platform.key}`}
                  type="url"
                  placeholder="https://"
                  value={socialDraft[platform.key]}
                  onChange={(e) =>
                    setSocialDraft((prev) => ({
                      ...prev,
                      [platform.key]: e.target.value,
                    }))
                  }
                  className={inputClass}
                />
              </div>
            ))}

            <button
              type="submit"
              disabled={busyId === 'social'}
              className="h-10 px-6 bg-primary text-primary-foreground text-xs font-semibold disabled:opacity-50"
            >
              Save social links
            </button>
          </form>
        )}
      </main>

      {confirmDeleteId && (
        <div
          className="fixed inset-0 z-50 bg-black/60 flex items-center justify-center p-4"
          role="dialog"
          aria-modal="true"
        >
          <div className="max-w-sm w-full border border-[var(--border)] bg-[var(--card)] p-6 space-y-4">
            <h3 className="font-display font-bold text-lg">Delete inquiry?</h3>
            <p className="text-sm text-muted-foreground">
              Delete this inquiry permanently? This cannot be undone.
            </p>
            <div className="flex items-center justify-end gap-2">
              <button
                type="button"
                onClick={() => setConfirmDeleteId(null)}
                className="h-9 px-4 border border-[var(--border)] text-xs font-semibold"
              >
                Cancel
              </button>
              <button
                type="button"
                disabled={busyId === confirmDeleteId}
                onClick={() => handleDeleteInquiry(confirmDeleteId)}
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


/* ==========================================================================
   FILE: src/pages/AuthPage.tsx
   ========================================================================== */
import { useEffect, useState } from 'react';
import { ArrowLeft } from 'lucide-react';
import { useAuth } from '../components/AuthContext';

export function AuthPage({ onNavigate }: { onNavigate: (path: string) => void }) {
  const { user, authReady, signInWithGoogle } = useAuth();
  const [busy, setBusy] = useState(false);
  const [error, setError] = useState('');

  useEffect(() => {
    if (authReady && user) {
      onNavigate('/admin');
    }
  }, [authReady, user, onNavigate]);

  const handleGoogleSignIn = async () => {
    setBusy(true);
    setError('');
    try {
      await signInWithGoogle();
      onNavigate('/admin');
    } catch {
      setError('Sign-in did not complete. Please try again.');
      setBusy(false);
    }
  };

  return (
    <main className="min-h-screen flex items-center justify-center px-6 py-16">
      <div className="w-full max-w-md border border-[var(--border)] bg-[var(--card)] p-8 sm:p-10">
        <span className="eyebrow mb-4">aqeel creates · Studio</span>
        <h1 className="font-display font-extrabold text-3xl sm:text-4xl tracking-tight mb-3">
          Private <span className="text-primary">area.</span>
        </h1>
        <p className="text-sm text-muted-foreground leading-relaxed mb-8">
          Sign in to manage inquiries, availability and social links.
        </p>

        <button
          type="button"
          disabled={busy}
          onClick={handleGoogleSignIn}
          className="w-full h-11 px-5 border border-[var(--border)] bg-[var(--background)] text-[var(--foreground)] text-sm font-semibold inline-flex items-center justify-center gap-3 hover:border-primary transition-colors disabled:opacity-60"
        >
          <svg aria-hidden="true" viewBox="0 0 24 24" className="w-4 h-4">
            <path
              fill="#4285F4"
              d="M23.49 12.27c0-.79-.07-1.54-.19-2.27H12v4.51h6.47c-.29 1.48-1.14 2.73-2.4 3.58v3h3.86c2.26-2.09 3.56-5.17 3.56-8.82z"
            />
            <path
              fill="#34A853"
              d="M12 24c3.24 0 5.95-1.08 7.93-2.91l-3.86-3c-1.08.72-2.45 1.16-4.07 1.16-3.13 0-5.78-2.11-6.73-4.96H1.29v3.09C3.26 21.3 7.31 24 12 24z"
            />
            <path
              fill="#FBBC05"
              d="M5.27 14.29c-.25-.72-.38-1.49-.38-2.29s.14-1.57.38-2.29V6.62H1.29C.47 8.24 0 10.06 0 12s.47 3.76 1.29 5.38l3.98-3.09z"
            />
            <path
              fill="#EA4335"
              d="M12 4.75c1.77 0 3.35.61 4.6 1.8l3.42-3.42C17.95 1.19 15.24 0 12 0 7.31 0 3.26 2.7 1.29 6.62l3.98 3.09c.95-2.85 3.6-4.96 6.73-4.96z"
            />
          </svg>
          {busy ? 'Signing in…' : 'Sign in with Google'}
        </button>

        {error && (
          <p className="mt-4 text-xs text-[var(--destructive)]" role="alert">
            {error}
          </p>
        )}

        <div className="mt-8 pt-6 border-t border-[var(--border)]">
          <a
            href="/"
            onClick={(e) => {
              e.preventDefault();
              onNavigate('/');
            }}
            className="inline-flex items-center gap-2 text-xs font-semibold text-muted-foreground hover:text-primary transition-colors"
          >
            <ArrowLeft className="w-3.5 h-3.5" />
            Back to the portfolio
          </a>
        </div>
      </div>
    </main>
  );
}
