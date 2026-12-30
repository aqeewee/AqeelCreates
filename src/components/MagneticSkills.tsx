import React, { useEffect, useRef } from 'react';
import { SKILL_BADGES } from '../data/portfolio';

export function MagneticSkills() {
  const fieldRef = useRef<HTMLDivElement>(null);

  useEffect(() => {
    const field = fieldRef.current;
    if (!field) return;

    const nodes = Array.from(
      field.querySelectorAll<HTMLDivElement>('.float-skill'),
    );
    const reducedMotion = window.matchMedia(
      '(prefers-reduced-motion: reduce)',
    ).matches;

    // Unique per-icon motion profiles so adjacent icons glide independently when scrolling.
    const profiles = nodes.map((_, idx) => {
      const a = Math.sin(idx * 12.9898 + 1.23) * 43758.5453;
      const b = Math.sin(idx * 78.233 + 4.56) * 43758.5453;
      const c = Math.sin(idx * 39.425 + 7.89) * 43758.5453;
      const randA = a - Math.floor(a); // 0..1
      const randB = b - Math.floor(b);
      const randC = c - Math.floor(c);
      const signX = idx % 2 === 0 ? 1 : -1;
      const signY = idx % 3 === 0 ? -1 : 1;
      return {
        scrollX: signX * (12 + randA * 18),
        scrollY: signY * (16 + randB * 22),
        scrollRot: (randC - 0.5) * 7,
        impulseWeight: 0.45 + randA * 0.75,
        impulseSignX: (randB - 0.5) * 0.9,
        lerp: 0.045 + randC * 0.05,
        floatPeriodY: 1320 + randA * 380,
        floatPeriodX: 1750 + randB * 450,
        breathPeriod: 2050 + randC * 550,
        phase: idx * 1.45 + randA * 2.1,
      };
    });

    const state = nodes.map(() => ({
      x: 0,
      y: 0,
      vx: 0,
      vy: 0,
      sx: 0,
      sy: 0,
      sr: 0,
    }));

    let pointer: { x: number; y: number } | null = null;
    let rafId = 0;
    let scrollProgress = 0;
    let lastScrollY = window.scrollY;

    const computeScrollProgress = () => {
      const rect = field.getBoundingClientRect();
      const vh = window.innerHeight || 1;
      const center = rect.top + rect.height / 2;
      scrollProgress = Math.max(-1, Math.min(1, (center - vh / 2) / vh));
    };

    const onScroll = () => {
      const currentScrollY = window.scrollY;
      const deltaY = Math.max(-60, Math.min(60, currentScrollY - lastScrollY));
      lastScrollY = currentScrollY;
      computeScrollProgress();

      if (!reducedMotion && Math.abs(deltaY) > 0.5) {
        const isMobile = window.innerWidth < 640;
        const scale = isMobile ? 0.022 : 0.036;
        state.forEach((s, idx) => {
          const p = profiles[idx];
          if (!p) return;
          // Gentle opposite/varied inertial nudge as the user scrolls up or down.
          s.vy += -deltaY * scale * p.impulseWeight * (idx % 2 === 0 ? 1 : -0.78);
          s.vx += deltaY * scale * p.impulseSignX;
        });
      }
    };

    const onResize = () => {
      computeScrollProgress();
    };

    const onPointerMove = (e: PointerEvent) => {
      const rect = field.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onPointerLeave = () => {
      pointer = null;
    };

    computeScrollProgress();
    const isInitialMobile = window.innerWidth < 640;
    state.forEach((s, idx) => {
      const p = profiles[idx];
      if (!p || reducedMotion) return;
      const m = isInitialMobile ? 0.55 : 1;
      s.sx = p.scrollX * m * scrollProgress;
      s.sy = p.scrollY * m * scrollProgress;
      s.sr = p.scrollRot * m * scrollProgress;
    });

    const tick = (now: number) => {
      const rect = field.getBoundingClientRect();
      const mobileFactor = window.innerWidth < 640 ? 0.55 : 1;

      nodes.forEach((node, idx) => {
        const s = state[idx];
        const cfg = SKILL_BADGES[idx];
        const p = profiles[idx];
        if (!s || !cfg || !p) return;

        // Slightly enhanced organic floating & gentle breathing scale pulse.
        const driftY = reducedMotion
          ? 0
          : Math.sin(now / p.floatPeriodY + p.phase) * 12.5;
        const driftX = reducedMotion
          ? 0
          : Math.cos(now / p.floatPeriodX + p.phase * 0.8) * 8.5;
        const breathScale = reducedMotion
          ? 1
          : 1 + Math.sin(now / p.breathPeriod + p.phase * 1.1) * 0.035;

        // Smooth per-icon scroll parallax target with staggered lag.
        const targetSX = reducedMotion ? 0 : p.scrollX * mobileFactor * scrollProgress;
        const targetSY = reducedMotion ? 0 : p.scrollY * mobileFactor * scrollProgress;
        const targetSR = reducedMotion ? 0 : p.scrollRot * mobileFactor * scrollProgress;
        s.sx += (targetSX - s.sx) * p.lerp;
        s.sy += (targetSY - s.sy) * p.lerp;
        s.sr += (targetSR - s.sr) * p.lerp;

        if (pointer) {
          const cx = (cfg.x / 100) * rect.width + s.x + s.sx;
          const cy = (cfg.y / 100) * rect.height + s.y + s.sy;
          const dx = cx - pointer.x;
          const dy = cy - pointer.y;
          const dist = Math.hypot(dx, dy) || 1;
          const radius = 165 * cfg.size;
          if (dist < radius) {
            const force = (1 - dist / radius) * 2.5;
            s.vx += (dx / dist) * force;
            s.vy += (dy / dist) * force;
          }
        }

        s.vx += -s.x * 0.014;
        s.vy += -s.y * 0.014;
        s.vx *= 0.9;
        s.vy *= 0.9;
        s.x += s.vx;
        s.y += s.vy;

        const maxX = rect.width * 0.36;
        const maxY = rect.height * 0.36;
        s.x = Math.max(-maxX, Math.min(maxX, s.x));
        s.y = Math.max(-maxY, Math.min(maxY, s.y));

        const totalX = s.x + driftX + s.sx;
        const totalY = s.y + driftY + s.sy;
        const totalRot = s.vx * 1.4 + s.sr;

        node.style.transform = `translate(-50%, -50%) translate3d(${totalX.toFixed(
          2,
        )}px, ${totalY.toFixed(2)}px, 0) rotate(${totalRot.toFixed(
          2,
        )}deg) scale(${breathScale.toFixed(4)})`;
      });
      rafId = requestAnimationFrame(tick);
    };

    field.addEventListener('pointermove', onPointerMove);
    field.addEventListener('pointerleave', onPointerLeave);
    window.addEventListener('scroll', onScroll, { passive: true });
    window.addEventListener('resize', onResize, { passive: true });
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      field.removeEventListener('pointermove', onPointerMove);
      field.removeEventListener('pointerleave', onPointerLeave);
      window.removeEventListener('scroll', onScroll);
      window.removeEventListener('resize', onResize);
    };
  }, []);

  return (
    <div
      ref={fieldRef}
      className="float-field"
      role="list"
      aria-label="Creative apps"
    >
      {SKILL_BADGES.map((badge) => (
        <div
          key={badge.label}
          role="listitem"
          aria-label={badge.label}
          title={badge.label}
          className={`float-skill tone-${badge.tone}`}
          style={
            {
              left: `${badge.x}%`,
              top: `${badge.y}%`,
              '--s': badge.size,
            } as React.CSSProperties
          }
        >
          <span className="float-icon" aria-hidden="true">
            <span className="float-icon-name">{badge.name}</span>
          </span>
        </div>
      ))}
    </div>
  );
}
