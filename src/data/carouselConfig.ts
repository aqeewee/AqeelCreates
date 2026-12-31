export type CarouselDirection = 'left' | 'right';

export interface CylindricalBreakpointConfig {
  id: string;
  cardWidth: number;
  cardHeight: number;
  gap: number;
  cylinderRadius: number;
  perspective: number;
  maxAngleDeg: number;
  stageHeight: number;
  minVisibleSlots: number;
}

export interface CylindricalCarouselConfig {
  /** Horizontal drift speed in pixels per second (slow, cinematic). */
  speedPxPerSec: number;
  /** Initial scroll direction ('left' glides right-to-left). */
  direction: CarouselDirection;
  /** Subtle rounded corners for each vertical 9:16 display. */
  borderRadiusPx: number;
  /** Extra cards beyond each viewport edge kept preloaded and ready to play. */
  preloadBufferCards: number;
  /** Extra cards beyond each edge kept in the active mount window when collections are large. */
  mountBufferCards: number;
  /** Ambient electric-blue glow intensity behind the cylinder (0 disables). */
  ambientGlowOpacityLight: number;
  ambientGlowOpacityDark: number;
  /** Optional subtle interactive pause; disabled so movement stays independent. */
  pauseOnHover: boolean;
}

export const CYLINDRICAL_CAROUSEL_CONFIG: CylindricalCarouselConfig = {
  speedPxPerSec: 34,
  direction: 'left',
  borderRadiusPx: 14,
  preloadBufferCards: 1.5,
  mountBufferCards: 2.5,
  ambientGlowOpacityLight: 0.08,
  ambientGlowOpacityDark: 0.16,
  pauseOnHover: false,
};

/**
 * Fluidly computes 9:16 card size and cylindrical geometry from both viewport
 * width and height so the hero carousel shows its top half consistently across
 * phones, portrait tablets, landscape tablets, laptops, desktops, and ultrawides.
 */
export function resolveCarouselBreakpoint(
  viewportWidth: number,
  viewportHeight: number = 900,
): CylindricalBreakpointConfig {
  const w = Math.max(320, viewportWidth);
  const h = Math.max(420, viewportHeight);

  const isMobile = w < 640;
  const isTablet = w >= 640 && w < 1024;
  const isCompactWidth = w < 1200;

  // Target center card height ~44% of viewport height so half the card (~22% of
  // viewport height) rises cleanly above the bottom edge at scroll y = 0.
  const targetHeightByH = h * (isMobile ? 0.41 : isTablet ? 0.44 : 0.44);
  const maxWidthByH = targetHeightByH * (9 / 16);

  // Also keep width balanced so the curved cylindrical arc frames multiple cards.
  const maxWidthByW = isMobile
    ? w * 0.41
    : isTablet
      ? w * 0.28
      : isCompactWidth
        ? w * 0.19
        : w * 0.168;

  const minWidth = isMobile ? 124 : isTablet ? 156 : 164;
  const maxWidth = isMobile ? 185 : isTablet ? 260 : 256;

  const cardWidth = Math.round(
    Math.max(minWidth, Math.min(maxWidth, Math.min(maxWidthByW, maxWidthByH))),
  );
  const cardHeight = Math.round(cardWidth * (16 / 9));
  const gap = Math.round(cardWidth * 0.11);

  // Tighter cylinder radius on smaller screens preserves unmistakable curvature.
  const radiusFactor = isMobile ? 2.9 : isTablet ? 3.35 : 4.05;
  const cylinderRadius = Math.round(cardWidth * radiusFactor);
  const perspective = Math.round(cylinderRadius * 0.94);
  const maxAngleDeg = isMobile ? 54 : isTablet ? 58 : 60;
  const stageHeight = Math.round(cardHeight * 1.2);
  const minVisibleSlots = isMobile ? 9 : isTablet ? 10 : 12;

  return {
    id: `${cardWidth}x${cardHeight}-${cylinderRadius}`,
    cardWidth,
    cardHeight,
    gap,
    cylinderRadius,
    perspective,
    maxAngleDeg,
    stageHeight,
    minVisibleSlots,
  };
}
