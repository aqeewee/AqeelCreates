import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Pause,
  Play,
  Volume1,
  Volume2,
  VolumeX,
} from 'lucide-react';
import type { ProjectFormat, ProjectItem } from '../data/portfolio';

function wrapIndex(index: number, length: number): number {
  if (length === 0) return 0;
  return ((index % length) + length) % length;
}

function formatVideoTime(seconds: number): string {
  if (!Number.isFinite(seconds) || seconds < 0) return '0:00';
  const total = Math.floor(seconds);
  const mins = Math.floor(total / 60);
  const secs = total % 60;
  return `${mins}:${String(secs).padStart(2, '0')}`;
}

interface VideoCarouselProps {
  items: ProjectItem[];
  format: ProjectFormat;
  onNavigate: (path: string) => void;
}

const SLOT_OFFSETS = [-3, -2, -1, 0, 1, 2, 3] as const;
const DEFAULT_VOLUME = 0.6;

interface CarouselSlideVideoProps {
  src: string;
  title: string;
  isActive: boolean;
  shouldPlay: boolean;
  muted: boolean;
  volume: number;
  onAutoplayMuted: () => void;
  onTogglePlay: () => void;
  onTimeInfo?: (current: number, duration: number) => void;
  onError: () => void;
}

function CarouselSlideVideo({
  src,
  title,
  isActive,
  shouldPlay,
  muted,
  volume,
  onAutoplayMuted,
  onTogglePlay,
  onTimeInfo,
  onError,
}: CarouselSlideVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wasActiveRef = useRef(isActive);
  const hasSeekedPreviewRef = useRef(false);

  const attemptPlay = (el: HTMLVideoElement) => {
    if (!isActive || !shouldPlay) return;

    const safeVolume = Math.max(0, Math.min(1, volume));
    el.volume = safeVolume;
    const targetMuted = muted || safeVolume === 0;
    el.muted = targetMuted;
    if (targetMuted) {
      el.defaultMuted = true;
    }

    const playPromise = el.play();
    if (playPromise && typeof playPromise.catch === 'function') {
      playPromise.catch((err: unknown) => {
        const name =
          err && typeof err === 'object' && 'name' in err
            ? String((err as { name?: string }).name)
            : '';
        // If browser blocked unmuted autoplay on refresh, fall back to muted so the video always starts playing.
        if (name === 'NotAllowedError' && !el.muted) {
          el.muted = true;
          el.defaultMuted = true;
          onAutoplayMuted();
          el.play().catch(() => {});
        }
      });
    }
  };

  useEffect(() => {
    hasSeekedPreviewRef.current = false;
  }, [src]);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const safeVolume = Math.max(0, Math.min(1, volume));
    el.volume = safeVolume;

    if (isActive) {
      // Only reset to the start when this slide becomes the front active video.
      // Scrolling out and back in keeps currentTime intact so playback resumes in place.
      if (!wasActiveRef.current) {
        hasSeekedPreviewRef.current = false;
        try {
          el.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads
        }
        if (onTimeInfo && Number.isFinite(el.duration) && el.duration > 0) {
          onTimeInfo(0, el.duration);
        }
      }
      if (shouldPlay) {
        attemptPlay(el);
      } else {
        el.pause();
        el.muted = muted || safeVolume === 0;
      }
    } else {
      el.pause();
      el.muted = true;
      el.defaultMuted = true;
    }

    wasActiveRef.current = isActive;
  }, [isActive, shouldPlay, muted, volume, src]);

  return (
    <video
      ref={videoRef}
      src={src}
      loop={isActive}
      muted={isActive ? muted || volume === 0 : true}
      playsInline
      preload={isActive ? 'auto' : 'metadata'}
      aria-label={title}
      onClick={(e) => {
        if (isActive) {
          e.stopPropagation();
          onTogglePlay();
        }
      }}
      onLoadedMetadata={(e) => {
        const el = e.currentTarget;
        el.volume = Math.max(0, Math.min(1, volume));
        if (isActive && onTimeInfo) {
          onTimeInfo(el.currentTime || 0, Number.isFinite(el.duration) ? el.duration : 0);
        }
        if (!isActive) {
          el.pause();
          el.muted = true;
          if (!hasSeekedPreviewRef.current) {
            hasSeekedPreviewRef.current = true;
            const seekTo = Math.min(0.5, (el.duration || 1) / 4);
            if (Number.isFinite(seekTo) && seekTo > 0) {
              try {
                el.currentTime = seekTo;
              } catch {
                // Keep default first frame if seeking is blocked
              }
            }
          }
        } else if (shouldPlay) {
          attemptPlay(el);
        } else {
          el.pause();
        }
      }}
      onTimeUpdate={(e) => {
        if (isActive && onTimeInfo) {
          const el = e.currentTarget;
          onTimeInfo(el.currentTime || 0, Number.isFinite(el.duration) ? el.duration : 0);
        }
      }}
      onLoadedData={(e) => {
        if (isActive && shouldPlay && e.currentTarget.paused) {
          attemptPlay(e.currentTarget);
        }
      }}
      onCanPlay={(e) => {
        if (isActive && shouldPlay && e.currentTarget.paused) {
          attemptPlay(e.currentTarget);
        }
      }}
      onPlay={(e) => {
        if (!shouldPlay) {
          e.currentTarget.pause();
        }
      }}
      onError={onError}
      className={`w-full h-full object-cover ${
        isActive ? 'cursor-pointer' : 'pointer-events-none'
      }`}
    />
  );
}

export function VideoCarousel({
  items,
  format,
  onNavigate,
}: VideoCarouselProps) {
  // Opposing symmetrical drift: left side glides down (-1), right side glides up (+1), each with its own staggered lag.
  const DRIFT_CONFIG: Record<
    number,
    { lerp: number; desktop: number; mobile: number; direction: number }
  > = {
    '-3': { lerp: 0.02, desktop: 66, mobile: 30, direction: -1 },
    '-2': { lerp: 0.032, desktop: 56, mobile: 26, direction: -1 },
    '-1': { lerp: 0.056, desktop: 42, mobile: 20, direction: -1 },
    '0': { lerp: 0.085, desktop: 22, mobile: 12, direction: -1 },
    '1': { lerp: 0.048, desktop: 44, mobile: 22, direction: 1 },
    '2': { lerp: 0.028, desktop: 58, mobile: 28, direction: 1 },
    '3': { lerp: 0.018, desktop: 68, mobile: 32, direction: 1 },
  };

  // Unbounded virtual index so slides never snap backward across the stage when looping.
  const containerRef = useRef<HTMLDivElement | null>(null);
  const [stepIndex, setStepIndex] = useState(0);
  const [isInView, setIsInView] = useState(true);
  const [userPaused, setUserPaused] = useState(false);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const lastVolumeRef = useRef(DEFAULT_VOLUME);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const [activeTime, setActiveTime] = useState({ current: 0, duration: 0 });
  const total = items.length;

  useEffect(() => {
    setActiveTime({ current: 0, duration: 0 });
  }, [stepIndex]);

  useEffect(() => {
    const node = containerRef.current;
    if (!node || typeof IntersectionObserver === 'undefined') return;

    const observer = new IntersectionObserver(
      ([entry]) => {
        setIsInView(Boolean(entry?.isIntersecting && entry.intersectionRatio >= 0.15));
      },
      { threshold: [0, 0.15, 0.35] },
    );

    observer.observe(node);
    return () => observer.disconnect();
  }, []);

  useEffect(() => {
    const wrapper = containerRef.current;
    if (!wrapper) return;

    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    const getLayers = () =>
      Array.from(wrapper.querySelectorAll<HTMLDivElement>('.short-slide-drift'));

    if (reducedMotion) {
      getLayers().forEach((el) => {
        el.style.transform = 'translate3d(0, 0, 0)';
      });
      return;
    }

    const currentYMap: Record<number, number> = {};
    let progress = 0;
    let rafId = 0;

    const computeProgress = () => {
      const rect = wrapper.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const sectionCenter = rect.top + rect.height / 2;
      const viewportCenter = vh / 2;
      progress = Math.max(-1, Math.min(1, (sectionCenter - viewportCenter) / vh));
    };

    const tick = () => {
      const isMobile = window.innerWidth < 768;
      let stillMoving = false;

      getLayers().forEach((el) => {
        const offset = Number(el.dataset.driftOffset ?? 0);
        const cfg = DRIFT_CONFIG[offset] ?? DRIFT_CONFIG[0];
        const maxShift = isMobile ? cfg.mobile : cfg.desktop;
        // Left side drifts downward (-1) while right side drifts upward (+1) for balanced counter-motion.
        const targetY = cfg.direction * progress * maxShift;
        const prev = currentYMap[offset] ?? targetY;
        const next = prev + (targetY - prev) * cfg.lerp;

        if (Math.abs(targetY - next) > 0.08) {
          currentYMap[offset] = next;
          el.style.transform = `translate3d(0, ${next.toFixed(2)}px, 0)`;
          stillMoving = true;
        } else {
          currentYMap[offset] = targetY;
          el.style.transform = `translate3d(0, ${targetY.toFixed(2)}px, 0)`;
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
    getLayers().forEach((el) => {
      const offset = Number(el.dataset.driftOffset ?? 0);
      const cfg = DRIFT_CONFIG[offset] ?? DRIFT_CONFIG[0];
      const maxShift = isMobile ? cfg.mobile : cfg.desktop;
      const initialY = cfg.direction * progress * maxShift;
      currentYMap[offset] = initialY;
      el.style.transform = `translate3d(0, ${initialY.toFixed(2)}px, 0)`;
    });

    window.addEventListener('scroll', kick, { passive: true });
    window.addEventListener('resize', kick, { passive: true });

    return () => {
      window.removeEventListener('scroll', kick);
      window.removeEventListener('resize', kick);
      if (rafId) cancelAnimationFrame(rafId);
    };
  }, [stepIndex]);

  const step = (delta: number) => {
    setUserPaused(false);
    setStepIndex((prev) => prev + delta);
  };

  const togglePlay = () => {
    setUserPaused((p) => !p);
  };

  const toggleMute = (e: React.MouseEvent) => {
    e.stopPropagation();
    if (muted || volume === 0) {
      const restored = lastVolumeRef.current > 0 ? lastVolumeRef.current : DEFAULT_VOLUME;
      setVolume(restored);
      setMuted(false);
    } else {
      lastVolumeRef.current = volume;
      setMuted(true);
    }
  };

  const handleVolumeChange = (e: React.ChangeEvent<HTMLInputElement>) => {
    const next = parseFloat(e.target.value);
    setVolume(next);
    if (next > 0) {
      lastVolumeRef.current = next;
      if (muted) setMuted(false);
    } else {
      setMuted(true);
    }
  };

  const effectiveVolume = muted ? 0 : volume;
  const activePlaying = isInView && !userPaused;

  if (total === 0) return null;

  return (
    <div
      ref={containerRef}
      className={`short-carousel carousel-${format}`}
      role="region"
      aria-roledescription="carousel"
      aria-label={format === 'short' ? 'Short-form videos' : 'Long-form videos'}
      tabIndex={0}
      onKeyDown={(e) => {
        if (e.target instanceof HTMLInputElement && e.target.type === 'range') {
          return;
        }
        if (e.key === 'ArrowLeft') {
          e.preventDefault();
          step(-1);
        } else if (e.key === 'ArrowRight') {
          e.preventDefault();
          step(1);
        } else if (e.key === ' ') {
          e.preventDefault();
          togglePlay();
        }
      }}
    >
      <div className="short-stage">
        <div className="short-stage-track">
        {SLOT_OFFSETS.map((offset) => {
          const virtualIndex = stepIndex + offset;
          const project = items[wrapIndex(virtualIndex, total)];
          const isActive = offset === 0;
          const isFar = Math.abs(offset) > 2;
          const hasVideo = Boolean(project.video && !failedVideos[project.slug]);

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
              <div className="short-slide-drift" data-drift-offset={offset}>
                <div className="short-slide-media" data-edge-shine>
                  <span className="edge-shine-ring" aria-hidden="true" />
                  {!isFar && hasVideo && project.video ? (
                    <CarouselSlideVideo
                      src={project.video}
                      title={project.title}
                      isActive={isActive}
                      shouldPlay={isActive && activePlaying}
                      muted={muted}
                      volume={volume}
                      onAutoplayMuted={() => setMuted(true)}
                      onTogglePlay={togglePlay}
                      onTimeInfo={(current, duration) =>
                        setActiveTime({ current, duration })
                      }
                      onError={() =>
                        setFailedVideos((prev) => ({
                          ...prev,
                          [project.slug]: true,
                        }))
                      }
                    />
                  ) : (
                    <div className={`w-full h-full tone-${project.tone}`} />
                  )}

                  {isActive && hasVideo && (
                    <div
                      aria-label={`Video time ${formatVideoTime(activeTime.current)} of ${formatVideoTime(activeTime.duration)}`}
                      className="absolute top-4 right-4 z-10 inline-flex items-center h-7 px-2.5 bg-black/45 text-white/95 text-[11px] font-medium tabular-nums backdrop-blur-sm border border-white/20 pointer-events-none select-none"
                    >
                      {formatVideoTime(activeTime.current)}
                      <span className="mx-1 text-white/50">/</span>
                      {formatVideoTime(activeTime.duration)}
                    </div>
                  )}

                  {isActive && hasVideo && (
                    <button
                      type="button"
                      onClick={(e) => {
                        e.stopPropagation();
                        togglePlay();
                      }}
                      aria-label={userPaused ? 'Play video' : 'Pause video'}
                      title={userPaused ? 'Play video' : 'Pause video'}
                      className="absolute bottom-4 left-4 z-10 w-9 h-9 inline-flex items-center justify-center bg-black/45 text-white backdrop-blur-sm border border-white/20 transition-colors hover:bg-black/65"
                    >
                      {userPaused ? (
                        <Play className="w-4 h-4 fill-current" />
                      ) : (
                        <Pause className="w-4 h-4" />
                      )}
                    </button>
                  )}

                  {isActive && (
                    <div
                      className="video-audio-control absolute bottom-4 right-4 z-10 flex items-center bg-black/45 text-white backdrop-blur-sm border border-white/20 transition-colors hover:bg-black/65"
                      onClick={(e) => e.stopPropagation()}
                      onPointerDown={(e) => e.stopPropagation()}
                    >
                      <div className="video-volume-wrap flex items-center">
                        <input
                          type="range"
                          min={0}
                          max={1}
                          step={0.01}
                          value={effectiveVolume}
                          onChange={handleVolumeChange}
                          aria-label="Video volume"
                          title={`Volume: ${Math.round(effectiveVolume * 100)}%`}
                          className="video-volume-slider"
                          style={
                            {
                              '--vol-pct': `${Math.round(effectiveVolume * 100)}%`,
                            } as React.CSSProperties
                          }
                        />
                      </div>
                      <button
                        type="button"
                        onClick={toggleMute}
                        aria-label={muted || volume === 0 ? 'Unmute video' : 'Mute video'}
                        title={
                          hasVideo
                            ? muted || volume === 0
                              ? 'Unmute video'
                              : 'Mute video'
                            : 'Audio toggle activates once the MP4 file is added'
                        }
                        className="w-9 h-9 inline-flex items-center justify-center shrink-0 transition-opacity hover:opacity-90"
                      >
                        {muted || volume === 0 ? (
                          <VolumeX className="w-4 h-4" />
                        ) : volume < 0.5 ? (
                          <Volume1 className="w-4 h-4" />
                        ) : (
                          <Volume2 className="w-4 h-4" />
                        )}
                      </button>
                    </div>
                  )}
                </div>
              </div>
            </div>
          );
        })}
        </div>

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
