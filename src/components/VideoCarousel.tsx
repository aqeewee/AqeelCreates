import React, { useEffect, useRef, useState } from 'react';
import {
  ArrowLeft,
  ArrowRight,
  Volume1,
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
const DEFAULT_VOLUME = 0.6;

interface CarouselSlideVideoProps {
  src: string;
  title: string;
  isActive: boolean;
  muted: boolean;
  volume: number;
  onError: () => void;
}

function CarouselSlideVideo({
  src,
  title,
  isActive,
  muted,
  volume,
  onError,
}: CarouselSlideVideoProps) {
  const videoRef = useRef<HTMLVideoElement | null>(null);
  const wasActiveRef = useRef(isActive);

  useEffect(() => {
    const el = videoRef.current;
    if (!el) return;

    const safeVolume = Math.max(0, Math.min(1, volume));
    el.volume = safeVolume;

    if (isActive) {
      if (!wasActiveRef.current) {
        try {
          el.currentTime = 0;
        } catch {
          // Ignore seek errors before metadata loads
        }
      }
      el.muted = muted || safeVolume === 0;
      el.play().catch(() => {});
    } else {
      el.pause();
      el.muted = true;
    }

    wasActiveRef.current = isActive;
  }, [isActive, muted, volume, src]);

  return (
    <video
      ref={videoRef}
      src={src}
      autoPlay={isActive}
      loop={isActive}
      muted={isActive ? muted || volume === 0 : true}
      playsInline
      preload="auto"
      aria-label={title}
      onLoadedMetadata={(e) => {
        const el = e.currentTarget;
        el.volume = Math.max(0, Math.min(1, volume));
        if (!isActive) {
          el.pause();
          const seekTo = Math.min(0.5, (el.duration || 1) / 4);
          if (Number.isFinite(seekTo) && seekTo > 0) {
            try {
              el.currentTime = seekTo;
            } catch {
              // Keep default first frame if seeking is blocked
            }
          }
        }
      }}
      onPlay={(e) => {
        if (!isActive) {
          e.currentTarget.pause();
        }
      }}
      onError={onError}
      className={`w-full h-full object-cover ${isActive ? '' : 'pointer-events-none'}`}
    />
  );
}

export function VideoCarousel({
  items,
  format,
  onNavigate,
}: VideoCarouselProps) {
  // Unbounded virtual index so slides never snap backward across the stage when looping.
  const [stepIndex, setStepIndex] = useState(0);
  const [muted, setMuted] = useState(true);
  const [volume, setVolume] = useState(DEFAULT_VOLUME);
  const lastVolumeRef = useRef(DEFAULT_VOLUME);
  const [failedVideos, setFailedVideos] = useState<Record<string, boolean>>({});
  const total = items.length;

  const step = (delta: number) => {
    setStepIndex((prev) => prev + delta);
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

  if (total === 0) return null;

  return (
    <div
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
        }
      }}
    >
      <div className="short-stage">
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
              <div className="short-slide-media">
                {!isFar && hasVideo && project.video ? (
                  <CarouselSlideVideo
                    src={project.video}
                    title={project.title}
                    isActive={isActive}
                    muted={muted}
                    volume={volume}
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

                {isActive && (
                  <div
                    className="video-audio-control absolute top-4 right-4 z-10 flex items-center bg-black/45 text-white backdrop-blur-sm border border-white/20 transition-colors hover:bg-black/65"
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
