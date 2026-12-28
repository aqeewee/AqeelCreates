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

    const state = nodes.map(() => ({ x: 0, y: 0, vx: 0, vy: 0 }));
    let pointer: { x: number; y: number } | null = null;
    let rafId = 0;

    const onPointerMove = (e: PointerEvent) => {
      const rect = field.getBoundingClientRect();
      pointer = { x: e.clientX - rect.left, y: e.clientY - rect.top };
    };

    const onPointerLeave = () => {
      pointer = null;
    };

    const tick = (now: number) => {
      const rect = field.getBoundingClientRect();
      nodes.forEach((node, idx) => {
        const s = state[idx];
        const cfg = SKILL_BADGES[idx];
        if (!s || !cfg) return;

        const driftY = reducedMotion ? 0 : Math.sin(now / 1400 + idx * 1.7) * 9;
        const driftX = reducedMotion ? 0 : Math.cos(now / 1900 + idx) * 6;

        if (pointer) {
          const cx = (cfg.x / 100) * rect.width + s.x;
          const cy = (cfg.y / 100) * rect.height + s.y;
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

        node.style.transform = `translate(-50%, -50%) translate(${
          s.x + driftX
        }px, ${s.y + driftY}px) rotate(${s.vx * 1.4}deg)`;
      });
      rafId = requestAnimationFrame(tick);
    };

    field.addEventListener('pointermove', onPointerMove);
    field.addEventListener('pointerleave', onPointerLeave);
    rafId = requestAnimationFrame(tick);

    return () => {
      cancelAnimationFrame(rafId);
      field.removeEventListener('pointermove', onPointerMove);
      field.removeEventListener('pointerleave', onPointerLeave);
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
