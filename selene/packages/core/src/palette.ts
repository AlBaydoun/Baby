import type { Phase } from './types';

/**
 * Shared design tokens.
 *
 * Colour carries meaning in this app rather than decorating it, so the palette
 * lives beside the model that produces the states it encodes — one source of
 * truth for the web app, the iOS/Android app, and anything else that renders a
 * phase. Only platform-neutral values belong here; DOM-specific helpers stay
 * in the web app.
 */

/**
 * The phase spine.
 *
 * Colour is the primary carrier of state in this app — the orb, the wheel, the
 * calendar and the charts all read from these five duos, so a phase is
 * recognisable before any label is read.
 */
export interface PhaseColor {
  /** Bright end, used for text, strokes and the lit side of the orb. */
  bright: string;
  /** Deep end, used for fills, gradients and the shadowed side. */
  deep: string;
  label: string;
}

export const PHASE_COLORS: Record<Phase, PhaseColor> = {
  menstrual: { bright: '#FF4D6D', deep: '#7E1734', label: 'Менструация' },
  follicular: { bright: '#37E0B0', deep: '#0B6E68', label: 'Фолликулярная' },
  fertile: { bright: '#B07BFF', deep: '#4A22B0', label: 'Фертильная' },
  ovulation: { bright: '#FFC94D', deep: '#C25A16', label: 'Овуляция' },
  luteal: { bright: '#7B9BFF', deep: '#2C39A8', label: 'Лютеиновая' },
};

export type ThemeName = 'aurora' | 'ember' | 'moss' | 'noir';

/**
 * Themes shift the ground and the "neutral" accent; the phase spine stays put
 * so the meaning of a colour never changes between themes.
 */
export const THEMES: Record<ThemeName, { ground: string; surface: string; accent: string; label: string }> = {
  aurora: { ground: '#07080F', surface: '#0E1019', accent: '#8B7BFF', label: 'Аврора' },
  ember: { ground: '#0D0806', surface: '#171010', accent: '#FF8A5C', label: 'Угли' },
  moss: { ground: '#050B09', surface: '#0D1614', accent: '#4FD8A8', label: 'Мох' },
  noir: { ground: '#08090A', surface: '#131416', accent: '#C9CCD6', label: 'Нуар' },
};

export function hexToRgb01(hex: string): [number, number, number] {
  const h = hex.replace('#', '');
  const n = parseInt(h.length === 3 ? h.split('').map((c) => c + c).join('') : h, 16);
  return [((n >> 16) & 255) / 255, ((n >> 8) & 255) / 255, (n & 255) / 255];
}

export function rgba(hex: string, alpha: number): string {
  const [r, g, b] = hexToRgb01(hex);
  return `rgba(${Math.round(r * 255)}, ${Math.round(g * 255)}, ${Math.round(b * 255)}, ${alpha})`;
}

/** Blend two hex colours in sRGB. Good enough at these small deltas. */
export function mixHex(a: string, b: string, t: number): string {
  const [r1, g1, b1] = hexToRgb01(a);
  const [r2, g2, b2] = hexToRgb01(b);
  const to255 = (x: number) => Math.round(Math.max(0, Math.min(1, x)) * 255);
  return `rgb(${to255(r1 + (r2 - r1) * t)}, ${to255(g1 + (g2 - g1) * t)}, ${to255(b1 + (b2 - b1) * t)})`;
}

/** One colour per symptom category, used wherever symptoms are grouped. */
export const CATEGORY_COLORS: Record<string, string> = {
  pain: '#FF4D6D',
  mood: '#B07BFF',
  energy: '#FFC94D',
  digestive: '#37E0B0',
  skin: '#FF8A6B',
  fluid: '#7B9BFF',
  other: '#C9CCD6',
};

export const FLOW_COLORS = ['#3A3F52', '#F7A8B8', '#FF7590', '#FF4D6D', '#C31E44'];
export const FLOW_LABELS = ['Нет', 'Мажущие', 'Скудные', 'Умеренные', 'Обильные'];

export const MUCUS_LABELS: Record<string, string> = {
  dry: 'Сухо',
  sticky: 'Липкая',
  creamy: 'Кремообразная',
  watery: 'Водянистая',
  eggwhite: 'Как белок',
};

export const INTENSITY_LABELS = ['', 'Слабо', 'Умеренно', 'Сильно'];
