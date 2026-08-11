import type { MetadataRoute } from 'next'

/** Web app manifest — makes the site installable and controls the splash screen. */
export default function manifest(): MetadataRoute.Manifest {
  return {
    name: "Human's Duty Association",
    short_name: 'HDA',
    description:
      'Lebanese NGO delivering emergency relief, food security, education, healthcare, shelter and livelihoods across all eight governorates.',
    start_url: '/',
    display: 'standalone',
    background_color: '#FBF9F5',
    theme_color: '#0E2C22',
    lang: 'en',
    dir: 'auto',
    categories: ['charity', 'nonprofit', 'education', 'social'],
    icons: [
      { src: '/icon.svg', sizes: 'any', type: 'image/svg+xml', purpose: 'any' },
    ],
  }
}
