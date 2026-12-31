export type CarouselDirection = 'left' | 'right';

export interface CylindricalBreakpointConfig {
  minWidth: number;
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
  /** Responsive geometry presets ordered from widest to narrowest. */
  breakpoints: readonly CylindricalBreakpointConfig[];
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
  breakpoints: [
    {
      minWidth: 1600,
      cardWidth: 204,
      cardHeight: 363, // 9:16
      gap: 22,
      cylinderRadius: 840,
      perspective: 780,
      maxAngleDeg: 62,
      stageHeight: 510,
      minVisibleSlots: 13,
    },
    {
      minWidth: 1024,
      cardWidth: 186,
      cardHeight: 331, // 9:16
      gap: 20,
      cylinderRadius: 760,
      perspective: 720,
      maxAngleDeg: 60,
      stageHeight: 470,
      minVisibleSlots: 12,
    },
    {
      minWidth: 640,
      cardWidth: 158,
      cardHeight: 281, // 9:16
      gap: 16,
      cylinderRadius: 560,
      perspective: 560,
      maxAngleDeg: 58,
      stageHeight: 400,
      minVisibleSlots: 10,
    },
    {
      minWidth: 0,
      cardWidth: 126,
      cardHeight: 224, // 9:16
      gap: 12,
      cylinderRadius: 390,
      perspective: 440,
      maxAngleDeg: 54,
      stageHeight: 310,
      minVisibleSlots: 9,
    },
  ],
};

export function resolveCarouselBreakpoint(
  viewportWidth: number,
  config: CylindricalCarouselConfig = CYLINDRICAL_CAROUSEL_CONFIG,
): CylindricalBreakpointConfig {
  for (const bp of config.breakpoints) {
    if (viewportWidth >= bp.minWidth) return bp;
  }
  return config.breakpoints[config.breakpoints.length - 1];
}
