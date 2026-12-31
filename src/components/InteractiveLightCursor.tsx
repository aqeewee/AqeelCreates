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

/**
 * Tracks cursor position locally inside media frames ([data-edge-shine]),
 * driving a consistent electric-blue edge sheen across hero, video, and image frames.
 * Intentionally runs even inside [data-cursor-spotlight="off"] sections.
 */
class FrameEdgeShineInteraction {
  private activeFrame: HTMLElement | null = null;

  private clearActive(): void {
    if (!this.activeFrame) return;
    this.activeFrame.classList.remove('is-edge-lit');
    this.activeFrame = null;
  }

  onPointerMove(e: PointerEvent): void {
    const target = e.target as HTMLElement | null;
    const frame = target?.closest<HTMLElement>('[data-edge-shine]') ?? null;

    if (!frame) {
      this.clearActive();
      return;
    }

    if (this.activeFrame && this.activeFrame !== frame) {
      this.activeFrame.classList.remove('is-edge-lit');
    }

    const rect = frame.getBoundingClientRect();
    if (rect.width > 0 && rect.height > 0) {
      const pctX = ((e.clientX - rect.left) / rect.width) * 100;
      const pctY = ((e.clientY - rect.top) / rect.height) * 100;
      frame.style.setProperty('--edge-shine-x', `${pctX.toFixed(1)}%`);
      frame.style.setProperty('--edge-shine-y', `${pctY.toFixed(1)}%`);
    }
    frame.classList.add('is-edge-lit');
    this.activeFrame = frame;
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
  coreRef,
}: {
  dotRef: React.RefObject<HTMLDivElement | null>;
  coreRef: React.RefObject<HTMLSpanElement | null>;
}) {
  return (
    <div ref={dotRef} className="light-cursor-dot" aria-hidden="true">
      <span ref={coreRef} className="light-cursor-dot-core" />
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
  const coreRef = useRef<HTMLSpanElement>(null);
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
    const core = coreRef.current;
    const trailCanvas = trailCanvasRef.current;
    if (!spotlight || !dot || !core || !trailCanvas) return;

    const trailCtx = trailCanvas.getContext('2d');
    if (!trailCtx) return;

    document.documentElement.classList.add('custom-cursor-enabled');

    const exclusion = new SectionExclusionManager(cfg.excludedSectionSelector);
    const scrollFx = new ScrollInteraction(dot, cfg.scrollIdleDelayMs);
    const reveals = new LightRevealInteraction(cfg);
    const buttonLight = new ButtonLightInteraction(cfg);
    const edgeShine = new FrameEdgeShineInteraction();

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
    let currentStretch = 1;
    let moveAngle = 0;

    const trailNodes = Array.from({ length: TRAIL_NODE_COUNT }, () => ({
      x: targetX,
      y: targetY,
    }));
    const particles: TrailParticle[] = [];

    const applyTransforms = () => {
      const squash = 1 / Math.sqrt(currentStretch);
      dot.style.transform = `translate3d(${dotX}px, ${dotY}px, 0) translate(-50%, -50%) rotate(${moveAngle.toFixed(4)}rad) scale(${currentStretch.toFixed(3)}, ${squash.toFixed(3)})`;
      spotlight.style.transform = `translate3d(${spotX}px, ${spotY}px, 0) translate(-50%, -50%)`;
    };

    const syncExclusionState = () => {
      const isOff = exclusion.evaluateAt(targetX, targetY);
      spotlight.classList.toggle('is-spotlight-hidden', isOff);
      return isOff;
    };

    const spawnParticles = (ax: number, ay: number, vx: number, vy: number, speed: number) => {
      spawnAccumulator += Math.min(speed, 28) * 0.09;
      while (spawnAccumulator >= 1) {
        spawnAccumulator -= 1;
        if (particles.length >= MAX_TRAIL_PARTICLES) {
          particles.shift();
        }
        const spread = (Math.random() - 0.5) * 1.15;
        const nx = -vy / (speed || 1);
        const ny = vx / (speed || 1);
        particles.push({
          x: ax + nx * spread * 5,
          y: ay + ny * spread * 5,
          vx: -vx * 0.045 + nx * spread * 0.9,
          vy: -vy * 0.045 + ny * spread * 0.9,
          radius: 1.1 + Math.random() * 1.6,
          life: 1,
          decay: 0.022 + Math.random() * 0.018,
          bright: Math.random() < 0.38,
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

      // Complementary warm amber-gold glowing magnetic ribbon (distinct from site blue/white/dark).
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

          // Soft warm amber ambient outer glow pass
          trailCtx.beginPath();
          trailCtx.moveTo(mx1, my1);
          trailCtx.quadraticCurveTo(p1.x, p1.y, mx2, my2);
          trailCtx.strokeStyle = isDark
            ? `rgba(245, 158, 11, ${(fade * 0.26).toFixed(3)})`
            : `rgba(217, 119, 6, ${(fade * 0.18).toFixed(3)})`;
          trailCtx.lineWidth = Math.max(1.2, t * 10);
          trailCtx.stroke();

          // Crisp luminous gold core thread pass
          trailCtx.beginPath();
          trailCtx.moveTo(mx1, my1);
          trailCtx.quadraticCurveTo(p1.x, p1.y, mx2, my2);
          trailCtx.strokeStyle = isDark
            ? `rgba(255, 232, 163, ${(fade * 0.72).toFixed(3)})`
            : `rgba(234, 138, 12, ${(fade * 0.54).toFixed(3)})`;
          trailCtx.lineWidth = Math.max(0.6, t * 2.6);
          trailCtx.stroke();
        }
      }

      // Update & draw magnetic trailing particles
      for (let i = particles.length - 1; i >= 0; i -= 1) {
        const pt = particles[i];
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

        // Soft warm halo
        trailCtx.beginPath();
        trailCtx.arc(pt.x, pt.y, r * 2.3, 0, Math.PI * 2);
        trailCtx.fillStyle = isDark
          ? `rgba(245, 158, 11, ${(a * 0.28).toFixed(3)})`
          : `rgba(217, 119, 6, ${(a * 0.16).toFixed(3)})`;
        trailCtx.fill();

        // Crisp particle core
        trailCtx.beginPath();
        trailCtx.arc(pt.x, pt.y, r, 0, Math.PI * 2);
        trailCtx.fillStyle = isDark
          ? pt.bright
            ? `rgba(255, 244, 204, ${(a * 0.95).toFixed(3)})`
            : `rgba(251, 191, 36, ${(a * 0.85).toFixed(3)})`
          : pt.bright
            ? `rgba(180, 83, 9, ${(a * 0.72).toFixed(3)})`
            : `rgba(234, 138, 12, ${(a * 0.65).toFixed(3)})`;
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

      const vx = dotX - prevAnchorX;
      const vy = dotY - prevAnchorY;
      const speed = Math.hypot(vx, vy);

      // Velocity-driven liquid squash & stretch aligned with movement direction.
      const targetStretch = pointerVisible
        ? 1 + Math.min(0.82, speed * 0.032)
        : 1;
      currentStretch += (targetStretch - currentStretch) * (targetStretch > currentStretch ? 0.28 : 0.16);
      if (speed > 0.8 && speed < 300) {
        moveAngle = Math.atan2(vy, vx);
      }

      applyTransforms();

      if (trailNodesInitialized && pointerVisible && speed > 1.4 && speed < 260) {
        spawnParticles(dotX, dotY, vx, vy, speed);
      }

      prevAnchorX = dotX;
      prevAnchorY = dotY;

      const trailActive = renderTrail(dotX, dotY, speed);

      const isOff = exclusion.isExcluded();
      reveals.update(spotX, spotY, !pointerVisible || isOff);

      const dotSettled =
        Math.abs(dDx) < 0.15 &&
        Math.abs(dDy) < 0.15 &&
        Math.abs(currentStretch - 1) < 0.008;
      const spotSettled = Math.abs(sDx) < 0.15 && Math.abs(sDy) < 0.15;

      if (dotSettled && spotSettled && !lastScrollUpdate && !trailActive) {
        dotX = targetX;
        dotY = targetY;
        spotX = targetX;
        spotY = targetY;
        currentStretch = 1;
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
        prevAnchorX = dotX;
        prevAnchorY = dotY;
        currentStretch = 1;
        trailNodes.forEach((n) => {
          n.x = dotX;
          n.y = dotY;
        });
        trailNodesInitialized = true;
        dot.classList.add('is-visible');
        spotlight.classList.add('is-visible');
      }

      const isOff = syncExclusionState();
      buttonLight.onPointerMove(e, isOff);
      edgeShine.onPointerMove(e);
      ensureLoop();
    };

    const onPointerLeave = () => {
      pointerVisible = false;
      dot.classList.remove('is-visible');
      spotlight.classList.remove('is-visible');
      reveals.resetAll();
      buttonLight.onPointerLeave();
      edgeShine.onPointerLeave();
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
      edgeShine.destroy();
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
      <CursorDot dotRef={dotRef} coreRef={coreRef} />
    </>
  );
}
