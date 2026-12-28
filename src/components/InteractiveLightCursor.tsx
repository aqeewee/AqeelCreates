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
