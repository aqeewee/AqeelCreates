import { useCallback, useEffect, useRef, useState } from 'react';
import {
  ArrowUpRight,
  Asterisk,
  Plus,
} from 'lucide-react';
import {
  PROJECTS,
  SERVICES,
  getPublishedShortFormProjects,
  type ProjectFormat,
} from '../data/portfolio';
import { BrandWordmark } from './BrandWordmark';
import { CylindricalVideoCarousel } from './CylindricalVideoCarousel';
import { MagneticSkills } from './MagneticSkills';
import { VideoCarousel } from './VideoCarousel';

interface SectionHeadingProps {
  label?: string;
  highlightLabel?: boolean;
  title: string;
  subtitle?: string;
  linkTo?: string;
  linkLabel?: string;
  onNavigate?: (path: string) => void;
}

export function SectionHeading({
  label = 'The Portfolio',
  highlightLabel = false,
  title,
  subtitle,
  linkTo,
  linkLabel,
  onNavigate,
}: SectionHeadingProps) {
  return (
    <div className="max-w-2xl mx-auto text-center flex flex-col items-center gap-4 mb-12 md:mb-14">
      <span className={highlightLabel ? 'eyebrow eyebrow-spec' : 'eyebrow'}>
        {label}
      </span>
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
  const shortFormItems = getPublishedShortFormProjects(PROJECTS);
  const [stageHeight, setStageHeight] = useState<number | null>(null);
  const [introHeightPx, setIntroHeightPx] = useState<number | null>(null);

  const handleStageHeightChange = useCallback((height: number) => {
    setStageHeight(height);
  }, []);

  useEffect(() => {
    const syncFoldHeight = () => {
      const vw = window.innerWidth || 1440;
      const vh = window.visualViewport?.height ?? window.innerHeight ?? 900;
      const headerEl = document.querySelector<HTMLElement>('.site-header');
      const headerH = headerEl
        ? headerEl.getBoundingClientRect().height
        : vw < 768
          ? 72
          : 80;
      const halfStage =
        stageHeight !== null ? stageHeight / 2 : vh * 0.24;
      const minIntro = vw < 640 ? 250 : 300;
      setIntroHeightPx(Math.max(minIntro, Math.round(vh - headerH - halfStage)));
    };

    syncFoldHeight();
    window.addEventListener('resize', syncFoldHeight, { passive: true });
    window.visualViewport?.addEventListener('resize', syncFoldHeight);
    return () => {
      window.removeEventListener('resize', syncFoldHeight);
      window.visualViewport?.removeEventListener('resize', syncFoldHeight);
    };
  }, [stageHeight]);

  const introStyle =
    introHeightPx !== null
      ? ({ minHeight: `${introHeightPx}px` } as React.CSSProperties)
      : undefined;

  return (
    <section className="hero-section relative band-canvas pb-10 sm:pb-14 overflow-x-clip">
      <div
        style={introStyle}
        className="page-width hero-intro-fold relative z-10 text-center flex flex-col items-center"
      >
        <div className="w-full flex flex-wrap items-center justify-center gap-x-6 gap-y-2 pb-1">
          <span className="eyebrow">Creative thinking. Thoughtful editing.</span>
          <span className="hidden sm:inline text-muted-foreground/40" aria-hidden="true">
            ·
          </span>
          <span className="eyebrow">Independent video editor</span>
        </div>

        <div className="flex-1 w-full flex flex-col items-center justify-center py-2 sm:py-4">
          <div className="inline-flex items-center gap-2.5 mb-4 sm:mb-5 text-primary">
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
            className="mt-6 sm:mt-8 lg:mt-10 text-base sm:text-lg leading-relaxed text-muted-foreground max-w-lg text-balance"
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

      {shortFormItems.length > 0 && (
        <div
          data-cursor-spotlight="off"
          className="relative z-10 w-full mt-0"
        >
          <CylindricalVideoCarousel
            items={shortFormItems}
            onStageHeightChange={handleStageHeightChange}
          />
        </div>
      )}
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
  const items = isShort
    ? getPublishedShortFormProjects(PROJECTS)
    : PROJECTS.filter((p) => p.format === format && p.published !== false);

  return (
    <section
      id={isShort ? 'short-form' : 'long-form'}
      data-cursor-spotlight="off"
      className={`section-space ${isShort ? 'band-surface' : 'band-tint'}`}
    >
      <div className="page-width">
        <SectionHeading
          label={isShort ? 'Short-form' : 'Long-form'}
          highlightLabel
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
  const sectionRef = useRef<HTMLElement | null>(null);

  useEffect(() => {
    const section = sectionRef.current;
    if (!section) return;

    const configs: Record<
      string,
      { dir: number; lerp: number; desktop: number; mobile: number }
    > = {
      portrait: { dir: -1, lerp: 0.055, desktop: 52, mobile: 24 },
      eyebrow: { dir: 1, lerp: 0.082, desktop: 34, mobile: 16 },
      heading: { dir: 1, lerp: 0.068, desktop: 44, mobile: 20 },
      lead: { dir: 1, lerp: 0.054, desktop: 54, mobile: 24 },
      body: { dir: 1, lerp: 0.044, desktop: 62, mobile: 28 },
      tagline: { dir: 1, lerp: 0.036, desktop: 68, mobile: 30 },
    };

    const layers = Array.from(
      section.querySelectorAll<HTMLElement>('[data-about-drift]'),
    );

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;
    if (reducedMotion) {
      layers.forEach((el) => {
        el.style.transform = 'translate3d(0, 0, 0)';
      });
      return;
    }

    const currentXMap: Record<string, number> = {};
    let progress = 0;
    let rafId = 0;

    const computeProgress = () => {
      const rect = section.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const sectionCenter = rect.top + rect.height / 2;
      const viewportCenter = vh / 2;
      // Gently converges to 0 when centered so columns align cleanly while reading,
      // then glides subtly back as you scroll away.
      progress = Math.max(-0.55, Math.min(1, (sectionCenter - viewportCenter) / vh));
    };

    const tick = () => {
      const isMobile = window.innerWidth < 768;
      let stillMoving = false;

      layers.forEach((el) => {
        const key = el.dataset.aboutDrift ?? 'portrait';
        const cfg = configs[key] ?? configs.portrait;
        const maxShift = isMobile ? cfg.mobile : cfg.desktop;
        const targetX = cfg.dir * progress * maxShift;
        const prev = currentXMap[key] ?? targetX;
        const next = prev + (targetX - prev) * cfg.lerp;

        if (Math.abs(targetX - next) > 0.08) {
          currentXMap[key] = next;
          el.style.transform = `translate3d(${next.toFixed(2)}px, 0, 0)`;
          stillMoving = true;
        } else {
          currentXMap[key] = targetX;
          el.style.transform = `translate3d(${targetX.toFixed(2)}px, 0, 0)`;
        }
      });

      if (stillMoving) {
        rafId = requestAnimationFrame(tick);
      } else {
        rafId = 0;
      }
    };

    const kick = () => {
      computeProgress();
      if (!rafId) {
        rafId = requestAnimationFrame(tick);
      }
    };

    computeProgress();
    const isMobile = window.innerWidth < 768;
    layers.forEach((el) => {
      const key = el.dataset.aboutDrift ?? 'portrait';
      const cfg = configs[key] ?? configs.portrait;
      const maxShift = isMobile ? cfg.mobile : cfg.desktop;
      const initialX = cfg.dir * progress * maxShift;
      currentXMap[key] = initialX;
      el.style.transform = `translate3d(${initialX.toFixed(2)}px, 0, 0)`;
    });

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });

    return () => {
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, []);

  return (
    <section
      ref={sectionRef}
      className={`section-space band-${band} ${band === 'canvas' ? 'about-section ' : ''}overflow-x-clip`}
    >
      <div className="page-width relative z-10">
        <div className="max-w-6xl mx-auto grid grid-cols-1 lg:grid-cols-2 gap-10 lg:gap-12 items-stretch">
          <div
            data-about-drift="portrait"
            data-edge-shine
            className="w-full h-full border border-[var(--border)] bg-[var(--card)] flex flex-col overflow-hidden will-change-transform"
          >
            <span className="edge-shine-ring" aria-hidden="true" />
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
              <span
                data-about-drift="eyebrow"
                className="eyebrow mb-4 will-change-transform"
              >
                A little about me
              </span>
              <h2
                data-about-drift="heading"
                className="font-display font-extrabold text-4xl sm:text-5xl xl:text-[3.3rem] tracking-tight leading-[1.04] mb-6 text-balance will-change-transform"
              >
                More than cuts.
                <br />
                <span className="text-primary">A point of view.</span>
              </h2>
              <p
                data-about-drift="lead"
                data-light-reveal="bright"
                className="text-lg sm:text-xl font-medium leading-relaxed mb-5 max-w-xl will-change-transform"
              >
                I’m Aqeel Ahmad, a video editor passionate about transforming ideas
                into engaging visual experiences.
              </p>
              <p
                data-about-drift="body"
                data-light-reveal="muted"
                className="text-[15px] leading-relaxed text-muted-foreground max-w-xl will-change-transform"
              >
                I believe great editing goes beyond arranging clips. It’s about
                understanding the message, creating rhythm, building emotion, and
                presenting stories in a way that connects with audiences.
              </p>
            </div>

            <div
              data-about-drift="tagline"
              className="mt-8 lg:mt-10 pt-5 border-t border-[var(--border)] w-full flex items-center justify-center lg:justify-start will-change-transform"
            >
              <p
                data-light-reveal="muted"
                className="text-xs sm:text-sm leading-relaxed text-muted-foreground max-w-md"
              >
                Creative thinking. Technical precision. A thoughtful approach to
                every frame.
              </p>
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

