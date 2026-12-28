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

