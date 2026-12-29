export interface CursorLightConfig {
  colorHex: string;
  colorRgb: string;
  spotlightRadius: number;
  spotlightOpacityLight: number;
  spotlightOpacityDark: number;
  spotlightSmoothness: number;
  dotSize: number;
  dotSmoothness: number;
  scrollScaleMultiplier: number;
  scrollTransitionMs: number;
  scrollIdleDelayMs: number;
  fadeDurationMs: number;
  lightRevealRadius: number;
  buttonLightRadius: number;
  buttonLightOpacity: number;
  mobileStaticOpacityLight: number;
  mobileStaticOpacityDark: number;
  excludedSectionSelector: string;
  lightRevealSelector: string;
  lightShapeSelector: string;
  buttonLightSelector: string;
}

export const CURSOR_LIGHT_CONFIG: CursorLightConfig = {
  // Brand Electric Blue (#245BFF)
  colorHex: '#245BFF',
  colorRgb: '36, 91, 255',

  // Soft diffused ambient spotlight disabled so no glow/shadow trails under the cursor
  spotlightRadius: 280,
  spotlightOpacityLight: 0,
  spotlightOpacityDark: 0,
  spotlightSmoothness: 0.11,   // delayed, fluid interpolation behind dot

  // Small electric-blue cursor dot
  dotSize: 9,
  dotSmoothness: 0.55, // more direct than spotlight for subtle separation

  // Dynamic cursor dot scaling during vertical scroll
  scrollScaleMultiplier: 1.5,
  scrollTransitionMs: 180,
  scrollIdleDelayMs: 150,

  // Spotlight fade duration when entering/leaving excluded sections
  fadeDurationMs: 260,

  // Proximity-based illumination radii
  lightRevealRadius: 240,
  buttonLightRadius: 150,
  buttonLightOpacity: 0.2,

  // Static glow disabled for touch-only mobile/tablet devices
  mobileStaticOpacityLight: 0,
  mobileStaticOpacityDark: 0,

  // Reusable DOM selectors
  excludedSectionSelector: '[data-cursor-spotlight="off"]',
  lightRevealSelector: '[data-light-reveal]',
  lightShapeSelector: '[data-light-shape]',
  buttonLightSelector: '[data-light-button], header nav a, button[type="submit"]',
};
