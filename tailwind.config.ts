import type { Config } from 'tailwindcss'
import typography from '@tailwindcss/typography'

/**
 * Human's Duty Association design system.
 *
 * Every colour is declared as a CSS custom property in `globals.css` so that
 * light/dark themes swap tokens rather than class names. Tailwind consumes the
 * variables through `rgb(var(--token) / <alpha-value>)`, which keeps opacity
 * utilities (`bg-cedar-600/40`) working.
 */
const token = (name: string) => `rgb(var(${name}) / <alpha-value>)`

const config: Config = {
  darkMode: 'class',
  content: [
    './src/app/**/*.{ts,tsx,mdx}',
    './src/components/**/*.{ts,tsx}',
    './src/lib/**/*.{ts,tsx}',
  ],
  theme: {
    container: {
      center: true,
      padding: { DEFAULT: '1.25rem', sm: '1.5rem', lg: '2rem', '2xl': '2.5rem' },
      screens: { '2xl': '1440px' },
    },
    extend: {
      colors: {
        // Brand — the cedar of Lebanon, rendered as a deep evergreen.
        cedar: {
          50: token('--cedar-50'),
          100: token('--cedar-100'),
          200: token('--cedar-200'),
          300: token('--cedar-300'),
          400: token('--cedar-400'),
          500: token('--cedar-500'),
          600: token('--cedar-600'),
          700: token('--cedar-700'),
          800: token('--cedar-800'),
          900: token('--cedar-900'),
          950: token('--cedar-950'),
        },
        // Accent — terracotta, the colour of Lebanese soil and rooftop tile.
        ember: {
          50: token('--ember-50'),
          100: token('--ember-100'),
          200: token('--ember-200'),
          300: token('--ember-300'),
          400: token('--ember-400'),
          500: token('--ember-500'),
          600: token('--ember-600'),
          700: token('--ember-700'),
          800: token('--ember-800'),
          900: token('--ember-900'),
        },
        // Neutrals — warm limestone rather than grey.
        sand: {
          50: token('--sand-50'),
          100: token('--sand-100'),
          200: token('--sand-200'),
          300: token('--sand-300'),
          400: token('--sand-400'),
          500: token('--sand-500'),
          600: token('--sand-600'),
          700: token('--sand-700'),
          800: token('--sand-800'),
          900: token('--sand-900'),
          950: token('--sand-950'),
        },
        // Semantic surface tokens — these flip between light and dark themes.
        surface: {
          DEFAULT: token('--surface'),
          raised: token('--surface-raised'),
          sunken: token('--surface-sunken'),
          inverse: token('--surface-inverse'),
        },
        content: {
          DEFAULT: token('--content'),
          muted: token('--content-muted'),
          subtle: token('--content-subtle'),
          inverse: token('--content-inverse'),
        },
        line: {
          DEFAULT: token('--line'),
          strong: token('--line-strong'),
        },
        success: token('--success'),
        warning: token('--warning'),
        danger: token('--danger'),
        info: token('--info'),
      },
      fontFamily: {
        display: ['var(--font-display)', 'Georgia', 'serif'],
        sans: ['var(--font-sans)', 'system-ui', 'sans-serif'],
        arabic: ['var(--font-arabic)', 'var(--font-sans)', 'sans-serif'],
        mono: ['ui-monospace', 'SFMono-Regular', 'Menlo', 'monospace'],
      },
      fontSize: {
        '2xs': ['0.6875rem', { lineHeight: '1rem', letterSpacing: '0.06em' }],
        display: ['clamp(2.75rem, 7vw, 5.75rem)', { lineHeight: '0.98', letterSpacing: '-0.03em' }],
        hero: ['clamp(3.25rem, 9vw, 7.5rem)', { lineHeight: '0.94', letterSpacing: '-0.04em' }],
        headline: ['clamp(2rem, 4.2vw, 3.5rem)', { lineHeight: '1.06', letterSpacing: '-0.025em' }],
        title: ['clamp(1.5rem, 2.4vw, 2.125rem)', { lineHeight: '1.15', letterSpacing: '-0.02em' }],
      },
      borderRadius: {
        '4xl': '2rem',
        '5xl': '2.75rem',
      },
      boxShadow: {
        soft: '0 1px 2px rgb(20 16 13 / 0.04), 0 8px 24px -12px rgb(20 16 13 / 0.12)',
        lift: '0 2px 4px rgb(20 16 13 / 0.04), 0 24px 48px -24px rgb(20 16 13 / 0.24)',
        ring: '0 0 0 1px rgb(var(--line) / 1)',
      },
      transitionTimingFunction: {
        entrance: 'cubic-bezier(0.16, 1, 0.3, 1)',
        exit: 'cubic-bezier(0.7, 0, 0.84, 0)',
      },
      keyframes: {
        'fade-up': {
          from: { opacity: '0', transform: 'translate3d(0, 1.5rem, 0)' },
          to: { opacity: '1', transform: 'none' },
        },
        'fade-in': { from: { opacity: '0' }, to: { opacity: '1' } },
        'slide-down': {
          from: { opacity: '0', transform: 'translate3d(0, -0.5rem, 0)' },
          to: { opacity: '1', transform: 'none' },
        },
        marquee: {
          from: { transform: 'translateX(0)' },
          to: { transform: 'translateX(-50%)' },
        },
        shimmer: {
          '100%': { transform: 'translateX(100%)' },
        },
      },
      animation: {
        'fade-up': 'fade-up 0.7s cubic-bezier(0.16, 1, 0.3, 1) both',
        'fade-in': 'fade-in 0.5s ease both',
        'slide-down': 'slide-down 0.24s cubic-bezier(0.16, 1, 0.3, 1) both',
        marquee: 'marquee 42s linear infinite',
      },
      typography: () => ({
        hda: {
          css: {
            '--tw-prose-body': 'rgb(var(--content-muted))',
            '--tw-prose-headings': 'rgb(var(--content))',
            '--tw-prose-lead': 'rgb(var(--content-muted))',
            '--tw-prose-links': 'rgb(var(--cedar-700))',
            '--tw-prose-bold': 'rgb(var(--content))',
            '--tw-prose-counters': 'rgb(var(--content-subtle))',
            '--tw-prose-bullets': 'rgb(var(--ember-500))',
            '--tw-prose-hr': 'rgb(var(--line))',
            '--tw-prose-quotes': 'rgb(var(--content))',
            '--tw-prose-quote-borders': 'rgb(var(--ember-500))',
            '--tw-prose-captions': 'rgb(var(--content-subtle))',
            '--tw-prose-code': 'rgb(var(--content))',
            '--tw-prose-pre-bg': 'rgb(var(--surface-sunken))',
            '--tw-prose-pre-code': 'rgb(var(--content))',
            '--tw-prose-th-borders': 'rgb(var(--line-strong))',
            '--tw-prose-td-borders': 'rgb(var(--line))',
          },
        },
      }),
    },
  },
  plugins: [typography],
}

export default config
