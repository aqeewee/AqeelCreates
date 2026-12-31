import React, {
  forwardRef,
  useEffect,
  useImperativeHandle,
  useMemo,
  useRef,
  useState,
} from 'react';
import {
  CYLINDRICAL_CAROUSEL_CONFIG,
  resolveCarouselBreakpoint,
  type CylindricalBreakpointConfig,
  type CylindricalCarouselConfig,
} from '../data/carouselConfig';
import type { ProjectItem } from '../data/portfolio';

interface CarouselSlot {
  slotKey: string;
  project: ProjectItem;
  isDuplicate: boolean;
}

interface CardHandle {
  setElement: () => HTMLDivElement | null;
  setPlayback: (shouldLoad: boolean, shouldPlay: boolean) => void;
}

interface CylindricalVideoCardProps {
  project: ProjectItem;
  isDuplicate: boolean;
  borderRadiusPx: number;
  reducedMotion: boolean;
}

function buildCarouselSlots(
  items: readonly ProjectItem[],
  minVisibleSlots: number,
): CarouselSlot[] {
  if (items.length === 0) return [];
  const repeats = Math.max(1, Math.ceil(minVisibleSlots / items.length));
  const slots: CarouselSlot[] = [];

  for (let r = 0; r < repeats; r += 1) {
    for (let i = 0; i < items.length; i += 1) {
      const project = items[i];
      slots.push({
        slotKey: `${project.slug}-r${r}`,
        project,
        isDuplicate: r > 0,
      });
    }
  }
  return slots;
}

function positiveModulo(value: number, mod: number): number {
  if (mod <= 0) return 0;
  return ((value % mod) + mod) % mod;
}

interface CylindricalPlacement {
  transform: string;
  opacity: number;
  zIndex: number;
  visible: boolean;
  shouldLoad: boolean;
  shouldPlay: boolean;
}

function computeCylindricalPlacement(
  signedOffset: number,
  bp: CylindricalBreakpointConfig,
  halfViewport: number,
  preloadBufferCards: number,
  mountBufferCards: number,
): CylindricalPlacement {
  const pitch = bp.cardWidth + bp.gap;
  const maxAngleRad = (bp.maxAngleDeg * Math.PI) / 180;
  const rawAngle = signedOffset / bp.cylinderRadius;
  const clampedAngle = Math.max(-maxAngleRad, Math.min(maxAngleRad, rawAngle));
  const absAngle = Math.abs(clampedAngle);

  // Concave cylindrical arc: center card faces straight forward; outer cards curve
  // strongly toward the viewer and angle inward along the imaginary horizontal cylinder.
  const x = bp.cylinderRadius * Math.sin(clampedAngle);
  const z = bp.cylinderRadius * (1 - Math.cos(clampedAngle));
  const rotateYDeg = (-clampedAngle * 180) / Math.PI;
  const scale = 1 - Math.pow(absAngle / maxAngleRad, 1.35) * 0.18;

  const denom = Math.max(120, bp.perspective - z);
  const projectedScale = bp.perspective / denom;
  const screenX = x * projectedScale;
  const halfProjectedWidth = (bp.cardWidth * scale * projectedScale) / 2;

  const visibleLimit = halfViewport + bp.cardWidth * 0.85;
  const insideArc = Math.abs(rawAngle) < maxAngleRad * 1.12;
  const visible =
    insideArc && Math.abs(screenX) - halfProjectedWidth < visibleLimit;

  const absOffset = Math.abs(signedOffset);
  const shouldPlay =
    visible && absOffset <= halfViewport + pitch * 0.72;
  const shouldLoad =
    absOffset <= halfViewport + pitch * Math.max(preloadBufferCards, 0.8);
  const withinMount =
    absOffset <= halfViewport + pitch * Math.max(mountBufferCards, preloadBufferCards);

  const zIndex = Math.round(100 - (absAngle / maxAngleRad) * 40);

  return {
    transform: `translate3d(${x.toFixed(2)}px, 0px, ${z.toFixed(2)}px) rotateY(${rotateYDeg.toFixed(2)}deg) scale(${scale.toFixed(4)})`,
    opacity: visible ? 1 : 0,
    zIndex,
    visible: visible || withinMount,
    shouldLoad,
    shouldPlay,
  };
}

const CylindricalVideoCard = forwardRef<CardHandle, CylindricalVideoCardProps>(
  function CylindricalVideoCard(
    { project, isDuplicate, borderRadiusPx, reducedMotion },
    ref,
  ) {
    const slotRef = useRef<HTMLDivElement | null>(null);
    const videoRef = useRef<HTMLVideoElement | null>(null);
    const shouldPlayRef = useRef(false);
    const [shouldMountSrc, setShouldMountSrc] = useState(false);
    const [videoReady, setVideoReady] = useState(false);
    const [videoFailed, setVideoFailed] = useState(false);
    const [posterFailed, setPosterFailed] = useState(false);

    useEffect(() => {
      setVideoReady(false);
      setVideoFailed(false);
    }, [project.video]);

    useEffect(() => {
      setPosterFailed(false);
    }, [project.poster]);

    const tryPlay = (el: HTMLVideoElement) => {
      if (!shouldPlayRef.current || reducedMotion) return;
      el.muted = true;
      el.defaultMuted = true;
      const promise = el.play();
      if (promise && typeof promise.catch === 'function') {
        promise.catch(() => {
          // Autoplay blocked or interrupted; poster/backdrop remains visible cleanly.
        });
      }
    };

    useImperativeHandle(
      ref,
      () => ({
        setElement: () => slotRef.current,
        setPlayback: (nextLoad: boolean, nextPlay: boolean) => {
          shouldPlayRef.current = nextPlay;

          if (nextLoad) {
            setShouldMountSrc((prev) => (prev ? prev : true));
          }

          const el = videoRef.current;
          if (!el) return;

          if (nextPlay && !reducedMotion) {
            if (el.paused) tryPlay(el);
          } else if (!el.paused) {
            // Pause without resetting currentTime so playback resumes naturally in place.
            el.pause();
          }
        },
      }),
      [reducedMotion],
    );

    useEffect(() => {
      const el = videoRef.current;
      if (!el || !shouldMountSrc) return;
      if (shouldPlayRef.current && !reducedMotion) {
        tryPlay(el);
      } else {
        el.pause();
      }
    }, [shouldMountSrc, reducedMotion, project.video]);

    useEffect(() => {
      return () => {
        const el = videoRef.current;
        if (el) {
          el.pause();
        }
      };
    }, []);

    const showVideo = Boolean(project.video && !videoFailed);
    const showPoster = Boolean(project.poster && !posterFailed);

    return (
      <div
        ref={slotRef}
        className="cyl-card-slot"
        aria-hidden={isDuplicate ? 'true' : undefined}
        style={{
          borderRadius: `${borderRadiusPx}px`,
        }}
      >
        <div
          data-edge-shine
          className="cyl-card-surface"
          style={{
            borderRadius: `${borderRadiusPx}px`,
          }}
        >
          {/* Tone backdrop & optional poster keep frames crisp before video plays */}
          <div className={`cyl-card-fallback tone-${project.tone}`}>
            {showPoster && (
              <img
                src={project.poster}
                alt={isDuplicate ? '' : project.title}
                referrerPolicy="no-referrer"
                loading="lazy"
                decoding="async"
                onError={() => setPosterFailed(true)}
                className="w-full h-full object-cover"
              />
            )}
          </div>

          {showVideo && (
            <video
              ref={videoRef}
              src={shouldMountSrc ? project.video : undefined}
              poster={showPoster ? project.poster : undefined}
              muted
              loop
              playsInline
              autoPlay={!reducedMotion}
              preload={shouldMountSrc ? 'auto' : 'none'}
              disablePictureInPicture
              aria-hidden="true"
              tabIndex={-1}
              onLoadedData={(e) => {
                setVideoReady(true);
                if (shouldPlayRef.current && !reducedMotion) {
                  tryPlay(e.currentTarget);
                }
              }}
              onCanPlay={(e) => {
                setVideoReady(true);
                if (shouldPlayRef.current && !reducedMotion && e.currentTarget.paused) {
                  tryPlay(e.currentTarget);
                }
              }}
              onPlaying={() => setVideoReady(true)}
              onError={() => {
                setVideoFailed(true);
                setVideoReady(false);
              }}
              className={`cyl-card-video ${videoReady ? 'is-ready' : ''}`}
            />
          )}
          <span className="edge-shine-ring" aria-hidden="true" />
        </div>
      </div>
    );
  },
);

export interface CylindricalVideoCarouselProps {
  items: readonly ProjectItem[];
  onNavigate?: (path: string) => void;
  onStageHeightChange?: (stageHeight: number) => void;
  config?: CylindricalCarouselConfig;
}

export function CylindricalVideoCarousel({
  items,
  onStageHeightChange,
  config = CYLINDRICAL_CAROUSEL_CONFIG,
}: CylindricalVideoCarouselProps) {
  const rootRef = useRef<HTMLDivElement | null>(null);
  const stageRef = useRef<HTMLDivElement | null>(null);
  const cardHandlesRef = useRef<Array<CardHandle | null>>([]);
  const scrollOffsetRef = useRef(0);
  const isHoveredRef = useRef(false);
  const isInViewRef = useRef(true);
  const pageVisibleRef = useRef(
    typeof document !== 'undefined' ? !document.hidden : true,
  );
  const reducedMotionRef = useRef(false);
  const prevTrackLengthRef = useRef(0);

  const [reducedMotion, setReducedMotion] = useState(false);
  const [bp, setBp] = useState<CylindricalBreakpointConfig>(() =>
    resolveCarouselBreakpoint(
      typeof window !== 'undefined' ? window.innerWidth : 1440,
      typeof window !== 'undefined'
        ? (window.visualViewport?.height ?? window.innerHeight)
        : 900,
    ),
  );

  useEffect(() => {
    onStageHeightChange?.(bp.stageHeight);
  }, [bp.stageHeight, onStageHeightChange]);

  useEffect(() => {
    const mq = window.matchMedia('(prefers-reduced-motion: reduce)');
    const sync = () => {
      reducedMotionRef.current = mq.matches;
      setReducedMotion(mq.matches);
    };
    sync();
    mq.addEventListener('change', sync);
    return () => mq.removeEventListener('change', sync);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root) return;

    const updateSize = () => {
      const width = window.innerWidth || root.clientWidth || 1440;
      const height = window.visualViewport?.height ?? window.innerHeight ?? 900;
      setBp((prev) => {
        const next = resolveCarouselBreakpoint(width, height);
        return prev.id === next.id ? prev : next;
      });
    };

    updateSize();
    const ro =
      typeof ResizeObserver !== 'undefined'
        ? new ResizeObserver(updateSize)
        : null;
    ro?.observe(root);
    window.addEventListener('resize', updateSize, { passive: true });
    window.visualViewport?.addEventListener('resize', updateSize);
    return () => {
      ro?.disconnect();
      window.removeEventListener('resize', updateSize);
      window.visualViewport?.removeEventListener('resize', updateSize);
    };
  }, []);

  const slots = useMemo(
    () => buildCarouselSlots(items, bp.minVisibleSlots),
    [items, bp.minVisibleSlots],
  );

  useEffect(() => {
    cardHandlesRef.current.length = slots.length;
  }, [slots.length]);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        isInViewRef.current = Boolean(entry?.isIntersecting);
      },
      { threshold: 0.01, rootMargin: '160px 0px' },
    );

    observer.observe(root);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const onVisibility = () => {
      pageVisibleRef.current = !document.hidden;
    };
    document.addEventListener('visibilitychange', onVisibility);
    return () => document.removeEventListener('visibilitychange', onVisibility);
  }, []);

  useEffect(() => {
    const root = rootRef.current;
    if (!root || slots.length === 0) return;

    const pitch = bp.cardWidth + bp.gap;
    const totalLength = slots.length * pitch;
    const halfLength = totalLength / 2;

    // Preserve smooth horizontal continuity when project count or breakpoint changes.
    if (prevTrackLengthRef.current > 0 && prevTrackLengthRef.current !== totalLength) {
      scrollOffsetRef.current = positiveModulo(scrollOffsetRef.current, totalLength);
    }
    prevTrackLengthRef.current = totalLength;

    let rafId = 0;
    let lastTime = performance.now();
    const directionSign = config.direction === 'left' ? 1 : -1;

    const lastLoadState = new Array<boolean>(slots.length).fill(false);
    const lastPlayState = new Array<boolean>(slots.length).fill(false);

    const layoutFrame = (allowPlayback: boolean) => {
      const halfViewport = (root.clientWidth || window.innerWidth || 1440) / 2;
      const offset = scrollOffsetRef.current;

      for (let i = 0; i < slots.length; i += 1) {
        const handle = cardHandlesRef.current[i];
        const el = handle?.setElement();
        if (!handle || !el) continue;

        const signedOffset =
          positiveModulo(i * pitch - offset + halfLength, totalLength) - halfLength;

        const placement = computeCylindricalPlacement(
          signedOffset,
          bp,
          halfViewport,
          config.preloadBufferCards,
          config.mountBufferCards,
        );

        el.style.transform = placement.transform;
        el.style.opacity = String(placement.opacity);
        el.style.zIndex = String(placement.zIndex);
        el.style.visibility = placement.visible ? 'visible' : 'hidden';
        el.style.pointerEvents = placement.opacity > 0 ? 'auto' : 'none';

        const nextLoad = placement.shouldLoad;
        const nextPlay =
          allowPlayback &&
          !reducedMotionRef.current &&
          isInViewRef.current &&
          pageVisibleRef.current &&
          placement.shouldPlay;

        if (nextLoad !== lastLoadState[i] || nextPlay !== lastPlayState[i]) {
          lastLoadState[i] = nextLoad;
          lastPlayState[i] = nextPlay;
          handle.setPlayback(nextLoad, nextPlay);
        }
      }
    };

    // Initial synchronous placement so frames render aligned immediately.
    layoutFrame(true);

    const tick = (now: number) => {
      const dt = Math.min(0.05, Math.max(0, (now - lastTime) / 1000));
      lastTime = now;

      const activeMotion =
        !reducedMotionRef.current &&
        isInViewRef.current &&
        pageVisibleRef.current &&
        !(config.pauseOnHover && isHoveredRef.current);

      if (activeMotion) {
        scrollOffsetRef.current = positiveModulo(
          scrollOffsetRef.current + directionSign * config.speedPxPerSec * dt,
          totalLength,
        );
      }

      layoutFrame(isInViewRef.current && pageVisibleRef.current);
      rafId = requestAnimationFrame(tick);
    };

    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      for (let i = 0; i < slots.length; i += 1) {
        cardHandlesRef.current[i]?.setPlayback(lastLoadState[i], false);
      }
    };
  }, [slots, bp, config, reducedMotion]);

  if (items.length === 0) return null;

  return (
    <div
      ref={rootRef}
      className="cyl-carousel"
      role="region"
      aria-roledescription="carousel"
      aria-label="Short-form video showcase"
      onMouseEnter={() => {
        isHoveredRef.current = true;
      }}
      onMouseLeave={() => {
        isHoveredRef.current = false;
      }}
      style={
        {
          '--cyl-card-w': `${bp.cardWidth}px`,
          '--cyl-card-h': `${bp.cardHeight}px`,
          '--cyl-stage-h': `${bp.stageHeight}px`,
          '--cyl-perspective': `${bp.perspective}px`,
          '--cyl-glow-light': String(config.ambientGlowOpacityLight),
          '--cyl-glow-dark': String(config.ambientGlowOpacityDark),
        } as React.CSSProperties
      }
    >
      <div className="cyl-ambient-glow" aria-hidden="true" />

      <div className="cyl-viewport">
        <div ref={stageRef} className="cyl-stage">
          <div className="cyl-world">
            {slots.map((slot, index) => (
              <CylindricalVideoCard
                key={slot.slotKey}
                ref={(handle) => {
                  cardHandlesRef.current[index] = handle;
                }}
                project={slot.project}
                isDuplicate={slot.isDuplicate}
                borderRadiusPx={config.borderRadiusPx}
                reducedMotion={reducedMotion}
              />
            ))}
          </div>
        </div>
      </div>
    </div>
  );
}
