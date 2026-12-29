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

const CURSOR_TRIANGLE_PATH =
  'M5.6 3.7C4.2 2.9 2.7 4.0 3.0 5.6L5.8 21.8C6.1 23.4 8.0 23.9 9.0 22.6L12.8 17.5C13.2 17.0 13.7 16.6 14.3 16.4L20.8 14.0C22.3 13.4 22.5 11.3 21.1 10.5L5.6 3.7Z';

function TrailCanvas({
  canvasRef,
}: {
  canvasRef: React.RefObject<HTMLCanvasElement | null>;
}) {
  return (
    <canvas ref={canvasRef} className="light-cursor-trail" aria-hidden="true" />
  );
}

interface TrailParticle {
  x: number;
  y: number;
  vx: number;
  vy: number;
  radius: number;
  life: number;
  decay: number;
  bright: boolean;
}

const TRAIL_NODE_COUNT = 16;
const MAX_TRAIL_PARTICLES = 28;

function CursorDot({
  dotRef,
}: {
  dotRef: React.RefObject<HTMLDivElement | null>;
}) {
  return (
    <div ref={dotRef} className="light-cursor-dot" aria-hidden="true">
      <span className="light-cursor-dot-core">
        <span className="light-cursor-glass-blur" />
        <svg
          className="light-cursor-triangle"
          viewBox="0 0 26 26"
          width="26"
          height="26"
          fill="none"
          xmlns="http://www.w3.org/2000/svg"
        >
          <defs>
            <linearGradient
              id="cursor-glass-fill"
              x1="3"
              y1="3"
              x2="21"
              y2="22"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" style={{ stopColor: 'var(--cursor-glass-top)' }} />
              <stop offset="52%" style={{ stopColor: 'var(--cursor-glass-mid)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--cursor-glass-end)' }} />
            </linearGradient>
            <linearGradient
              id="cursor-glass-stroke"
              x1="3"
              y1="3"
              x2="21"
              y2="22"
              gradientUnits="userSpaceOnUse"
            >
              <stop offset="0%" style={{ stopColor: 'var(--cursor-rim-top)' }} />
              <stop offset="58%" style={{ stopColor: 'var(--cursor-rim-mid)' }} />
              <stop offset="100%" style={{ stopColor: 'var(--cursor-rim-end)' }} />
            </linearGradient>
          </defs>
          <path
            d={CURSOR_TRIANGLE_PATH}
            fill="url(#cursor-glass-fill)"
            stroke="url(#cursor-glass-stroke)"
            strokeWidth="1.25"
            strokeLinejoin="round"
          />
          <path
            d="M6.4 5.9C7.8 6.8 11.4 8.7 15.2 10.6"
            stroke="var(--cursor-spec-highlight)"
            strokeWidth="1"
            strokeLinecap="round"
          />
        </svg>
      </span>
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
  const trailCanvasRef = useRef<HTMLCanvasElement>(null);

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
    const trailCanvas = trailCanvasRef.current;
    if (!spotlight || !dot || !trailCanvas) return;

    const trailCtx = trailCanvas.getContext('2d');
    if (!trailCtx) return;

    document.documentElement.classList.add('custom-cursor-enabled');

    const exclusion = new SectionExclusionManager(cfg.excludedSectionSelector);
    const scrollFx = new ScrollInteraction(dot, cfg.scrollIdleDelayMs);
    const reveals = new LightRevealInteraction(cfg);
    const buttonLight = new ButtonLightInteraction(cfg);

    const resizeTrailCanvas = () => {
      const dpr = Math.min(window.devicePixelRatio || 1, 2);
      const w = window.innerWidth;
      const h = window.innerHeight;
      trailCanvas.width = Math.round(w * dpr);
      trailCanvas.height = Math.round(h * dpr);
      trailCanvas.style.width = `${w}px`;
      trailCanvas.style.height = `${h}px`;
      trailCtx.setTransform(dpr, 0, 0, dpr, 0, 0);
    };
    resizeTrailCanvas();

    let rafId = 0;
    let pointerVisible = false;
    let targetX = -cfg.spotlightRadius * 2;
    let targetY = -cfg.spotlightRadius * 2;
    let dotX = targetX;
    let dotY = targetY;
    let spotX = targetX;
    let spotY = targetY;
    let lastScrollUpdate = false;
    let prevAnchorX = targetX;
    let prevAnchorY = targetY;
    let trailOpacity = 0;
    let spawnAccumulator = 0;
    let trailNodesInitialized = false;

    const trailNodes = Array.from({ length: TRAIL_NODE_COUNT }, () => ({
      x: targetX,
      y: targetY,
    }));
    const particles: TrailParticle[] = [];

    const applyTransforms = () => {
      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-3.4px, -3.5px)`;
      spotlight.style.transform = `translate3d(${spotX}px, ${spotY}px, 0) translate(-50%, -50%)`;
    };

    const syncExclusionState = () => {
      const isOff = exclusion.evaluateAt(targetX, targetY);
      spotlight.classList.toggle('is-spotlight-hidden', isOff);
      return isOff;
    };

    const spawnParticles = (ax: number, ay: number, vx: number, vy: number, speed: number) => {
      spawnAccumulator += Math.min(speed, 28) * 0.085;
      while (spawnAccumulator >= 1) {
        spawnAccumulator -= 1;
        if (particles.length >= MAX_TRAIL_PARTICLES) {
          particles.shift();
        }
        const spread = (Math.random() - 0.5) * 1.1;
        const nx = -vy / (speed || 1);
        const ny = vx / (speed || 1);
        particles.push({
          x: ax + nx * spread * 4,
          y: ay + ny * spread * 4,
          vx: -vx * 0.04 + nx * spread * 0.85,
          vy: -vy * 0.04 + ny * spread * 0.85,
          radius: 1.0 + Math.random() * 1.5,
          life: 1,
          decay: 0.022 + Math.random() * 0.018,
          bright: Math.random() < 0.35,
        });
      }
    };

    const renderTrail = (anchorX: number, anchorY: number, speed: number) => {
      const vw = window.innerWidth;
      const vh = window.innerHeight;
      trailCtx.clearRect(0, 0, vw, vh);

      if (!trailNodesInitialized) {
        return false;
      }

      // Smooth magnetic chain follow: each node pulls gently toward the node ahead.
      trailNodes[0].x = anchorX;
      trailNodes[0].y = anchorY;
      for (let i = 1; i < TRAIL_NODE_COUNT; i += 1) {
        const prev = trailNodes[i - 1];
        const curr = trailNodes[i];
        curr.x += (prev.x - curr.x) * 0.44;
        curr.y += (prev.y - curr.y) * 0.44;
      }

      const isDark = document.documentElement.classList.contains('dark');
      const moving = pointerVisible && speed > 0.45;
      trailOpacity += ((moving ? 1 : 0) - trailOpacity) * (moving ? 0.24 : 0.11);

      let tailStretch = 0;
      for (let i = 1; i < TRAIL_NODE_COUNT; i += 1) {
        tailStretch += Math.hypot(
          trailNodes[i].x - trailNodes[i - 1].x,
          trailNodes[i].y - trailNodes[i - 1].y,
        );
      }

      // Draw tapered glowing magnetic ribbon only while moving or still settling.
      if (trailOpacity > 0.015 && tailStretch > 1.2) {
        trailCtx.lineCap = 'round';
        trailCtx.lineJoin = 'round';

        for (let i = 1; i < TRAIL_NODE_COUNT - 1; i += 1) {
          const p0 = trailNodes[i - 1];
          const p1 = trailNodes[i];
          const p2 = trailNodes[i + 1];
          const mx1 = (p0.x + p1.x) * 0.5;
          const my1 = (p0.y + p1.y) * 0.5;
          const mx2 = (p1.x + p2.x) * 0.5;
          const my2 = (p1.y + p2.y) * 0.5;
          const t = 1 - i / (TRAIL_NODE_COUNT - 1);
          const fade = t * t * trailOpacity;

          // Soft ambient outer glow pass
          trailCtx.beginPath();
          trailCtx.moveTo(mx1, my1);
          trailCtx.quadraticCurveTo(p1.x, p1.y, mx2, my2);
          trailCtx.strokeStyle = isDark
            ? `rgba(56, 112, 255, ${(fade * 0.22).toFixed(3)})`
            : `rgba(36, 91, 255, ${(fade * 0.14).toFixed(3)})`;
          trailCtx.lineWidth = Math.max(1.2, t * 9.5);
          trailCtx.stroke();

          // Crisp core thread pass
          trailCtx.beginPath();
          trailCtx.moveTo(mx1, my1);
          trailCtx.quadraticCurveTo(p1.x, p1.y, mx2, my2);
          trailCtx.strokeStyle = isDark
            ? `rgba(176, 208, 255, ${(fade * 0.62).toFixed(3)})`
            : `rgba(36, 91, 255, ${(fade * 0.42).toFixed(3)})`;
          trailCtx.lineWidth = Math.max(0.5, t * 2.4);
          trailCtx.stroke();
        }
      }

      // Update & draw magnetic trailing particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i];
        // Subtle magnetic pull toward the trailing cursor anchor
        const mdx = anchorX - pt.x;
        const mdy = anchorY - pt.y;
        const mDist = Math.hypot(mdx, mdy) || 1;
        const pull = pointerVisible ? Math.min(0.14, 6 / (mDist + 32)) : 0;

        pt.vx = pt.vx * 0.92 + (mdx / mDist) * pull;
        pt.vy = pt.vy * 0.92 + (mdy / mDist) * pull;
        pt.x += pt.vx;
        pt.y += pt.vy;
        pt.life -= pt.decay;

        if (pt.life <= 0) {
          particles.splice(i, 1);
          continue;
        }

        const a = pt.life * pt.life;
        const r = pt.radius * (0.45 + 0.55 * pt.life);

        // Soft halo
        trailCtx.beginPath();
        trailCtx.arc(pt.x, pt.y, r * 2.4, 0, Math.PI * 2);
        trailCtx.fillStyle = isDark
          ? `rgba(56, 112, 255, ${(a * 0.24).toFixed(3)})`
          : `rgba(36, 91, 255, ${(a * 0.14).toFixed(3)})`;
        trailCtx.fill();

        // Crisp particle core
        trailCtx.beginPath();
        trailCtx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        trailCtx.fillStyle = isDark
          ? pt.bright
            ? `rgba(235, 244, 255, ${(a * 0.9).toFixed(3)})`
            : `rgba(96, 148, 255, ${(a * 0.78).toFixed(3)})`
          : pt.bright
            ? `rgba(36, 91, 255, ${(a * 0.65).toFixed(3)})`
            : `rgba(72, 118, 255, ${(a * 0.5).toFixed(3)})`;
        trailCtx.fill();
      }

      return (
        particles.length > 0 ||
        (trailOpacity > 0.015 && tailStretch > 1.2) ||
        tailStretch > 1.5
      );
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

      const anchorX = dotX + 3.2;
      const anchorY = dotY + 3.8;
      const vx = anchorX - prevAnchorX;
      const vy = anchorY - prevAnchorY;
      const speed = Math.hypot(vx, vy);

      if (trailNodesInitialized && pointerVisible && speed > 1.4 && speed < 260) {
        spawnParticles(anchorX, anchorY, vx, vy, speed);
      }

      prevAnchorX = anchorX;
      prevAnchorY = anchorY;

      const trailActive = renderTrail(anchorX, anchorY, speed);

      const isOff = exclusion.isExcluded();
      reveals.update(spotX, spotY, !pointerVisible || isOff);

      const dotSettled = Math.abs(dDx) < 0.15 && Math.abs(dDy) < 0.15;
      const spotSettled = Math.abs(sDx) < 0.15 && Math.abs(sDy) < 0.15;

      if (dotSettled && spotSettled && !lastScrollUpdate && !trailActive) {
        dotX = targetX;
        dotY = targetY;
        spotX = targetX;
        spotY = targetY;
        applyTransforms();
        trailCtx.clearRect(0, 0, window.innerWidth, window.innerHeight);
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
        spotX = targetX;
        spotY = targetY;
        const ax = dotX + 3.2;
        const ay = dotY + 3.8;
        prevAnchorX = ax;
        prevAnchorY = ay;
        trailNodes.forEach((n) => {
          n.x = ax;
          n.y = ay;
        });
        trailNodesInitialized = true;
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
      ensureLoop();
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
      resizeTrailCanvas();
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
      <TrailCanvas canvasRef={trailCanvasRef} />
      <CursorDot dotRef={dotRef} />
    </>
  );
}
