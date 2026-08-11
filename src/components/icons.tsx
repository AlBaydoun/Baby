import type { SVGProps } from 'react'

/**
 * Icon set.
 *
 * Hand-rolled rather than pulled from a package: the site needs about forty
 * glyphs, and inlining them as paths keeps the bundle free of an icon library
 * and its tree-shaking caveats. Every icon is drawn on a 24×24 grid with a
 * 1.6px stroke so they sit together consistently at any size.
 */

const PATHS = {
  // --- Navigation & UI ---
  menu: 'M4 7h16M4 12h16M4 17h16',
  close: 'M6 6l12 12M18 6L6 18',
  chevronDown: 'M6 9l6 6 6-6',
  chevronRight: 'M9 6l6 6-6 6',
  chevronLeft: 'M15 6l-6 6 6 6',
  arrowRight: 'M4 12h16M13 5l7 7-7 7',
  arrowLeft: 'M20 12H4M11 19l-7-7 7-7',
  arrowUpRight: 'M7 17L17 7M8 7h9v9',
  arrowUp: 'M12 20V4M5 11l7-7 7 7',
  search: 'M11 19a8 8 0 100-16 8 8 0 000 16zM21 21l-4.35-4.35',
  filter: 'M4 6h16M7 12h10M10 18h4',
  external: 'M14 4h6v6M20 4l-9 9M18 14v5a1 1 0 01-1 1H5a1 1 0 01-1-1V7a1 1 0 011-1h5',
  check: 'M5 13l4 4L19 7',
  plus: 'M12 5v14M5 12h14',
  minus: 'M5 12h14',
  more: 'M12 6h.01M12 12h.01M12 18h.01',

  // --- Theme & language ---
  sun: 'M12 17a5 5 0 100-10 5 5 0 000 10zM12 1v2M12 21v2M4.2 4.2l1.4 1.4M18.4 18.4l1.4 1.4M1 12h2M21 12h2M4.2 19.8l1.4-1.4M18.4 5.6l1.4-1.4',
  moon: 'M21 12.8A9 9 0 1111.2 3a7 7 0 009.8 9.8z',
  globe: 'M12 21a9 9 0 100-18 9 9 0 000 18zM3.6 9h16.8M3.6 15h16.8M12 3a15 15 0 010 18 15 15 0 010-18z',

  // --- Contact ---
  mail: 'M3 7a2 2 0 012-2h14a2 2 0 012 2v10a2 2 0 01-2 2H5a2 2 0 01-2-2V7zM3 7l9 6 9-6',
  phone:
    'M22 16.9v3a2 2 0 01-2.2 2 19.8 19.8 0 01-8.6-3.1 19.5 19.5 0 01-6-6A19.8 19.8 0 012.1 4.2 2 2 0 014.1 2h3a2 2 0 012 1.7c.1 1 .4 1.9.7 2.8a2 2 0 01-.5 2.1L8.1 9.9a16 16 0 006 6l1.3-1.2a2 2 0 012.1-.5c.9.3 1.8.6 2.8.7a2 2 0 011.7 2z',
  pin: 'M20 10c0 6-8 12-8 12s-8-6-8-12a8 8 0 1116 0zM12 12a2.5 2.5 0 100-5 2.5 2.5 0 000 5z',
  clock: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 7v5l3 2',
  send: 'M22 2L11 13M22 2l-7 20-4-9-9-4 20-7z',

  // --- Content ---
  newspaper:
    'M4 5a1 1 0 011-1h11a1 1 0 011 1v14H5a1 1 0 01-1-1V5zM17 8h2a1 1 0 011 1v9a1 1 0 01-1 1h-2M8 8h5M8 12h5M8 16h5',
  calendar: 'M4 7a1 1 0 011-1h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V7zM4 10h16M8 3v4M16 3v4',
  image: 'M4 6a1 1 0 011-1h14a1 1 0 011 1v12a1 1 0 01-1 1H5a1 1 0 01-1-1V6zM4 16l4.5-4.5 3 3L15 11l5 5M9 9.5a1 1 0 100-2 1 1 0 000 2z',
  fileText: 'M6 3h7l5 5v13a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM13 3v5h5M9 13h6M9 17h6',
  download: 'M12 3v12M7 11l5 5 5-5M4 20h16',
  folder: 'M3 7a1 1 0 011-1h5l2 2h9a1 1 0 011 1v9a1 1 0 01-1 1H4a1 1 0 01-1-1V7z',
  layers: 'M12 3l9 5-9 5-9-5 9-5zM3 13l9 5 9-5M3 17l9 5 9-5',
  quote: 'M9 7H5a2 2 0 00-2 2v3a2 2 0 002 2h2v2a2 2 0 01-2 2M19 7h-4a2 2 0 00-2 2v3a2 2 0 002 2h2v2a2 2 0 01-2 2',
  flag: 'M5 21V4M5 4h10l-1.5 3L15 10H5',
  megaphone: 'M3 11v2a1 1 0 001 1h2l6 4V6L6 10H4a1 1 0 00-1 1zM17 8a5 5 0 010 8M20 5a9 9 0 010 14',
  shuffle: 'M16 3h5v5M4 20L21 3M21 16v5h-5M15 15l6 6M4 4l5 5',

  // --- Engagement ---
  users: 'M16 20v-2a4 4 0 00-4-4H6a4 4 0 00-4 4v2M9 10a4 4 0 100-8 4 4 0 000 8M22 20v-2a4 4 0 00-3-3.9M16 2.1a4 4 0 010 7.8',
  user: 'M19 21v-2a4 4 0 00-4-4H9a4 4 0 00-4 4v2M12 11a4 4 0 100-8 4 4 0 000 8z',
  heart: 'M20.8 5.6a5 5 0 00-7.1 0L12 7.3l-1.7-1.7a5 5 0 10-7.1 7.1l8.8 8.8 8.8-8.8a5 5 0 000-7.1z',
  handshake: 'M11 17l2 2 4-4M3 10l4-4 5 3 5-3 4 4v5l-4 4-5-3-5 3-4-4v-5z',
  gift: 'M20 12v8a1 1 0 01-1 1H5a1 1 0 01-1-1v-8M3 8h18v4H3V8zM12 8v13M12 8S9.5 8 8.5 7A2.1 2.1 0 0112 4a2.1 2.1 0 013.5 3C14.5 8 12 8 12 8z',
  briefcase: 'M4 8a1 1 0 011-1h14a1 1 0 011 1v11a1 1 0 01-1 1H5a1 1 0 01-1-1V8zM9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M4 12h16',
  inbox: 'M4 13h4l2 3h4l2-3h4M4 13l2-8h12l2 8v6a1 1 0 01-1 1H5a1 1 0 01-1-1v-6z',
  ticket: 'M4 9a2 2 0 010-4h16a2 2 0 010 4 2 2 0 000 6 2 2 0 010 4H4a2 2 0 010-4 2 2 0 000-6zM10 5v14',
  fileCheck: 'M6 3h7l5 5v13a1 1 0 01-1 1H6a1 1 0 01-1-1V4a1 1 0 011-1zM13 3v5h5M9 15l2 2 4-4',
  helpCircle: 'M12 21a9 9 0 100-18 9 9 0 000 18zM9.2 9a3 3 0 015.8 1c0 2-3 3-3 3M12 17h.01',
  trendingUp: 'M3 17l6-6 4 4 8-8M15 7h6v6',
  shield: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10z',
  settings:
    'M12 15a3 3 0 100-6 3 3 0 000 6zM19.4 15a1.6 1.6 0 00.3 1.8l.1.1a2 2 0 11-2.8 2.8l-.1-.1a1.6 1.6 0 00-1.8-.3 1.6 1.6 0 00-1 1.5V21a2 2 0 11-4 0v-.1A1.6 1.6 0 008 19.4a1.6 1.6 0 00-1.8.3l-.1.1a2 2 0 11-2.8-2.8l.1-.1a1.6 1.6 0 00.3-1.8 1.6 1.6 0 00-1.5-1H2a2 2 0 110-4h.1A1.6 1.6 0 003.6 8a1.6 1.6 0 00-.3-1.8l-.1-.1a2 2 0 112.8-2.8l.1.1a1.6 1.6 0 001.8.3H8a1.6 1.6 0 001-1.5V2a2 2 0 114 0v.1a1.6 1.6 0 001 1.5 1.6 1.6 0 001.8-.3l.1-.1a2 2 0 112.8 2.8l-.1.1a1.6 1.6 0 00-.3 1.8V8a1.6 1.6 0 001.5 1H22a2 2 0 110 4h-.1a1.6 1.6 0 00-1.5 1z',
  logout: 'M9 21H5a1 1 0 01-1-1V4a1 1 0 011-1h4M16 17l5-5-5-5M21 12H9',
  dashboard: 'M4 4h7v7H4V4zM13 4h7v4h-7V4zM13 10h7v10h-7V10zM4 13h7v7H4v-7z',
  history: 'M3 12a9 9 0 109-9 9 9 0 00-7.4 3.9M3 4v4h4M12 7v5l3 2',
  eye: 'M2 12s3.6-7 10-7 10 7 10 7-3.6 7-10 7-10-7-10-7zM12 15a3 3 0 100-6 3 3 0 000 6z',
  trash: 'M4 7h16M9 7V5a1 1 0 011-1h4a1 1 0 011 1v2M6 7l1 13a1 1 0 001 1h8a1 1 0 001-1l1-13M10 11v6M14 11v6',
  edit: 'M4 20h4l10-10a2.8 2.8 0 10-4-4L4 16v4zM13.5 6.5l4 4',
  save: 'M5 3h11l3 3v15H5V3zM8 3v6h8V3M8 21v-6h8v6',
  alert: 'M12 9v4M12 17h.01M10.3 3.9L1.8 18a2 2 0 001.7 3h17a2 2 0 001.7-3L13.7 3.9a2 2 0 00-3.4 0z',
  info: 'M12 21a9 9 0 100-18 9 9 0 000 18zM12 16v-4M12 8h.01',
  link: 'M10 13a5 5 0 007.5.5l3-3a5 5 0 00-7-7l-1.7 1.7M14 11a5 5 0 00-7.5-.5l-3 3a5 5 0 007 7l1.7-1.7',
  printer: 'M6 9V3h12v6M6 18H4a1 1 0 01-1-1v-5a1 1 0 011-1h16a1 1 0 011 1v5a1 1 0 01-1 1h-2M6 14h12v7H6v-7z',

  // --- Programme icons ---
  hands: 'M7 11V6a1.5 1.5 0 013 0v5M10 11V4.5a1.5 1.5 0 013 0V11M13 11V6a1.5 1.5 0 013 0v6M16 9a1.5 1.5 0 013 0v5a7 7 0 01-7 7h-1a7 7 0 01-7-7v-3a1.5 1.5 0 013 0',
  relief: 'M12 2l2.4 4.9 5.4.8-3.9 3.8.9 5.4-4.8-2.6-4.8 2.6.9-5.4L4.2 7.7l5.4-.8L12 2zM7 21h10',
  food: 'M4 4v7a4 4 0 004 4v6M4 4v3M8 4v3M20 4v6a3 3 0 01-3 3v8M8 4v7',
  education: 'M2 9l10-5 10 5-10 5L2 9zM6 11v5c0 1.7 2.7 3 6 3s6-1.3 6-3v-5M22 9v6',
  health: 'M12 21s-8-4.6-8-10a4.5 4.5 0 018-2.8A4.5 4.5 0 0120 11c0 5.4-8 10-8 10zM12 9v5M9.5 11.5h5',
  shelter: 'M3 11l9-7 9 7M5 10v10h14V10M10 20v-6h4v6',
  water: 'M12 3s6 6.5 6 10.5a6 6 0 01-12 0C6 9.5 12 3 12 3z',
  livelihood: 'M4 20h16M6 20V9l6-5 6 5v11M10 20v-5h4v5M9 12h.01M15 12h.01',
  protection: 'M12 22s8-4 8-10V5l-8-3-8 3v7c0 6 8 10 8 10zM9.5 12l1.8 1.8 3.7-3.8',
} as const

export type IconName = keyof typeof PATHS

type IconProps = SVGProps<SVGSVGElement> & {
  name: IconName
  size?: number | string
  /** Decorative by default; pass a label when the icon carries meaning. */
  label?: string
}

export function Icon({ name, size = 20, label, className, ...props }: IconProps) {
  const path = PATHS[name]
  if (!path) return null

  return (
    <svg
      width={size}
      height={size}
      viewBox="0 0 24 24"
      fill="none"
      stroke="currentColor"
      strokeWidth={1.6}
      strokeLinecap="round"
      strokeLinejoin="round"
      className={className}
      aria-hidden={label ? undefined : true}
      role={label ? 'img' : undefined}
      aria-label={label}
      {...props}
    >
      {label ? <title>{label}</title> : null}
      <path d={path} />
    </svg>
  )
}

/** Programme icon names, keyed by the value stored on `Program.icon`. */
export const PROGRAM_ICONS: Record<string, IconName> = {
  hands: 'hands',
  relief: 'relief',
  food: 'food',
  education: 'education',
  health: 'health',
  shelter: 'shelter',
  water: 'water',
  livelihood: 'livelihood',
  protection: 'protection',
}

/** Social platform glyphs — filled marks rather than strokes. */
export function SocialIcon({ platform, className }: { platform: string; className?: string }) {
  const common = {
    viewBox: '0 0 24 24',
    fill: 'currentColor',
    className,
    'aria-hidden': true as const,
    width: 20,
    height: 20,
  }

  switch (platform) {
    case 'facebook':
      return (
        <svg {...common}>
          <path d="M22 12a10 10 0 10-11.6 9.9v-7H7.9V12h2.5V9.8c0-2.5 1.5-3.9 3.8-3.9 1.1 0 2.2.2 2.2.2v2.5h-1.3c-1.2 0-1.6.8-1.6 1.6V12h2.8l-.4 2.9h-2.4v7A10 10 0 0022 12z" />
        </svg>
      )
    case 'instagram':
      return (
        <svg {...common}>
          <path d="M12 2.2c3.2 0 3.6 0 4.9.1 1.2.1 1.8.3 2.2.4.6.2 1 .5 1.4.9.4.4.7.8.9 1.4.2.4.4 1 .4 2.2.1 1.3.1 1.7.1 4.9s0 3.6-.1 4.9c-.1 1.2-.3 1.8-.4 2.2-.2.6-.5 1-.9 1.4-.4.4-.8.7-1.4.9-.4.2-1 .4-2.2.4-1.3.1-1.7.1-4.9.1s-3.6 0-4.9-.1c-1.2-.1-1.8-.3-2.2-.4-.6-.2-1-.5-1.4-.9a3.7 3.7 0 01-.9-1.4c-.2-.4-.4-1-.4-2.2C2.2 15.6 2.2 15.2 2.2 12s0-3.6.1-4.9c.1-1.2.3-1.8.4-2.2.2-.6.5-1 .9-1.4.4-.4.8-.7 1.4-.9.4-.2 1-.4 2.2-.4C8.4 2.2 8.8 2.2 12 2.2zm0 3.1a6.7 6.7 0 100 13.4 6.7 6.7 0 000-13.4zm0 11a4.3 4.3 0 110-8.6 4.3 4.3 0 010 8.6zm8.5-11.3a1.6 1.6 0 11-3.1 0 1.6 1.6 0 013.1 0z" />
        </svg>
      )
    case 'x':
      return (
        <svg {...common}>
          <path d="M18.2 2.3h3.4l-7.5 8.5 8.8 11.6h-6.9l-5.4-7-6.2 7H1l8-9.1L.6 2.3h7l4.9 6.4 5.7-6.4zm-1.2 17.9h1.9L7.1 4.2H5l12 16z" />
        </svg>
      )
    case 'linkedin':
      return (
        <svg {...common}>
          <path d="M4.98 3.5a2.5 2.5 0 11-.02 5 2.5 2.5 0 01.02-5zM3 9h4v12H3zM9 9h3.8v1.7h.05c.53-1 1.83-2.05 3.77-2.05C20.4 8.65 21 11.1 21 14.3V21h-4v-6c0-1.4 0-3.3-2-3.3s-2.3 1.6-2.3 3.2V21H9z" />
        </svg>
      )
    case 'youtube':
      return (
        <svg {...common}>
          <path d="M23 12s0-3.4-.4-5a2.7 2.7 0 00-1.9-1.9C19 4.7 12 4.7 12 4.7s-7 0-8.7.4A2.7 2.7 0 001.4 7C1 8.6 1 12 1 12s0 3.4.4 5a2.7 2.7 0 001.9 1.9c1.7.4 8.7.4 8.7.4s7 0 8.7-.4a2.7 2.7 0 001.9-1.9c.4-1.6.4-5 .4-5zM9.8 15.3V8.7l5.8 3.3-5.8 3.3z" />
        </svg>
      )
    case 'tiktok':
      return (
        <svg {...common}>
          <path d="M16.6 5.8a4.8 4.8 0 01-1-2.8h-3.4v13.1a2.9 2.9 0 11-2-2.8V9.8a6.2 6.2 0 105.3 6.1V9.4a8.2 8.2 0 004.8 1.5V7.5a4.8 4.8 0 01-3.7-1.7z" />
        </svg>
      )
    default:
      return null
  }
}
