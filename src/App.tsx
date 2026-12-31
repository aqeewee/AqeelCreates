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
import { SeoHead } from './components/SeoHead';
import { SiteLayout } from './components/SiteLayout';
import { CASE_STUDY_SECTIONS, PROJECTS } from './data/portfolio';
import { AdminPage } from './pages/AdminPage';
import { AuthPage } from './pages/AuthPage';
import { InsightArticlePage } from './pages/InsightArticlePage';
import { InsightsPage } from './pages/InsightsPage';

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
            data-edge-shine
            className={`mx-auto mb-10 border border-[var(--border)] overflow-hidden ${
              project.format === 'short'
                ? 'w-full max-w-sm aspect-[9/16]'
                : 'w-full max-w-5xl aspect-video'
            }`}
          >
            <span className="edge-shine-ring" aria-hidden="true" />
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

  const normalizedPath = pathname !== '/' ? pathname.replace(/\/+$/, '') : '/';

  const renderContent = () => {
    if (normalizedPath === '/auth') {
      return (
        <>
          <SeoHead
            title="Sign in — aqeel creates Studio"
            description="Private administrator sign-in."
            robots="noindex, nofollow"
          />
          <AuthPage onNavigate={navigate} />
        </>
      );
    }
    if (normalizedPath === '/admin') {
      return (
        <>
          <SeoHead
            title="Studio Admin — aqeel creates"
            description="Private studio management dashboard."
            robots="noindex, nofollow"
          />
          <AdminPage onNavigate={navigate} />
        </>
      );
    }

    let page: React.ReactNode;
    if (normalizedPath === '/') {
      page = <HomePage onNavigate={navigate} />;
    } else if (normalizedPath === '/insights') {
      page = <InsightsPage onNavigate={navigate} />;
    } else if (normalizedPath.startsWith('/insights/')) {
      const slug = decodeURIComponent(normalizedPath.slice('/insights/'.length));
      page = <InsightArticlePage slug={slug} onNavigate={navigate} />;
    } else if (normalizedPath === '/work') {
      page = <WorkPage onNavigate={navigate} />;
    } else if (normalizedPath.startsWith('/work/')) {
      const slug = normalizedPath.slice('/work/'.length);
      page = <CaseStudyPage slug={slug} onNavigate={navigate} />;
    } else if (normalizedPath === '/about') {
      page = <AboutPage />;
    } else if (normalizedPath === '/services') {
      page = <ServicesPage />;
    } else if (normalizedPath === '/contact') {
      page = <ContactSection />;
    } else {
      page = (
        <>
          <SeoHead
            title="Page not found | aqeel creates"
            description="The page you were looking for could not be found."
            robots="noindex, nofollow"
          />
          <section className="page-width py-24 sm:py-32 text-center flex flex-col items-center">
            <span className="eyebrow mb-4">404 · Not found</span>
            <h1 className="font-display font-extrabold text-4xl sm:text-5xl tracking-tight mb-4">
              Page not found<span className="text-primary">.</span>
            </h1>
            <p className="text-sm sm:text-base text-muted-foreground max-w-md mb-8">
              The link may be outdated or the page may have moved.
            </p>
            <div className="flex flex-wrap items-center justify-center gap-3">
              <a
                href="/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/');
                }}
                className="inline-flex items-center gap-2 h-11 px-6 bg-primary text-primary-foreground text-xs font-semibold"
              >
                <ArrowLeft className="w-4 h-4" aria-hidden="true" />
                Back home
              </a>
              <a
                href="/insights/"
                onClick={(e) => {
                  e.preventDefault();
                  navigate('/insights/');
                }}
                className="inline-flex items-center gap-2 h-11 px-6 border border-[var(--border)] bg-[var(--card)] text-xs font-semibold hover:border-primary"
              >
                Browse Insights
              </a>
            </div>
          </section>
        </>
      );
    }

    return (
      <SiteLayout currentPath={normalizedPath} onNavigate={navigate}>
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
