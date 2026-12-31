import React, { createContext, useContext, useEffect, useState } from 'react';
import { ArrowUpRight, Moon, Sun } from 'lucide-react';
import { useTheme } from '../hooks/useTheme';
import { BrandWordmark } from './BrandWordmark';

const HeaderSlotContext = createContext<HTMLDivElement | null>(null);

export function useHeaderSlot(): HTMLDivElement | null {
  return useContext(HeaderSlotContext);
}

interface SiteLayoutProps {
  currentPath: string;
  onNavigate: (path: string) => void;
  children: React.ReactNode;
}

export function SiteLayout({
  currentPath,
  onNavigate,
  children,
}: SiteLayoutProps) {
  const { dark, toggleTheme } = useTheme();
  const [scrolled, setScrolled] = useState(false);
  const [headerSlot, setHeaderSlot] = useState<HTMLDivElement | null>(null);

  const isInsightsActive =
    currentPath === '/insights' || currentPath.startsWith('/insights/');
  const isInsightsIndex = currentPath === '/insights' || currentPath === '/insights/';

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
    <HeaderSlotContext.Provider value={headerSlot}>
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
          <div
            className={`page-width flex items-center justify-between gap-x-3 sm:gap-x-6 ${
              isInsightsIndex
                ? 'flex-wrap lg:flex-nowrap gap-y-2.5 py-3 lg:py-0 lg:h-20'
                : 'h-[4.5rem] md:h-20'
            }`}
          >
            <a
              href="/"
              onClick={(e) => handleLinkClick(e, '/')}
              aria-label="aqeel creates home"
              className="order-1 inline-flex items-center shrink-0 hover:opacity-90 transition-opacity"
            >
              <BrandWordmark variant="header" />
            </a>

            {isInsightsIndex && (
              <div
                ref={setHeaderSlot}
                className="order-3 lg:order-2 w-full lg:w-auto lg:flex-1 flex items-center justify-center min-w-0"
              />
            )}

            <div className="order-2 lg:order-3 flex items-center gap-2 sm:gap-3 shrink-0">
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

      <footer className="site-footer w-full mt-auto bg-[var(--background)]">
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
              href="/insights/"
              onClick={(e) => handleLinkClick(e, '/insights/')}
              aria-current={isInsightsActive ? 'page' : undefined}
              className={`hover:text-primary transition-colors whitespace-nowrap ${
                isInsightsActive ? 'text-primary font-semibold' : ''
              }`}
            >
              Insights
            </a>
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
    </HeaderSlotContext.Provider>
  );
}
