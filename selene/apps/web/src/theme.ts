/**
 * Web-side theme surface.
 *
 * The palette itself lives in `@selene/core` so the mobile app renders exactly
 * the same colours from the same source; this module just re-exports it.
 */
export {
  PHASE_COLORS,
  THEMES,
  CATEGORY_COLORS,
  FLOW_COLORS,
  FLOW_LABELS,
  MUCUS_LABELS,
  INTENSITY_LABELS,
  hexToRgb01,
  rgba,
  mixHex,
  type PhaseColor,
  type ThemeName,
} from '@selene/core';
