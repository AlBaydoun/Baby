/**
 * YouTube URL handling.
 *
 * Editors paste whatever the share button gave them. Rather than demanding a
 * bare video id on the form and having half the entries come back wrong, every
 * common URL shape is accepted and normalised here.
 */

/** Matches the id in watch, youtu.be, /embed, /shorts and /live URLs. */
const PATTERNS = [
  /[?&]v=([A-Za-z0-9_-]{11})/, // youtube.com/watch?v=ID
  /youtu\.be\/([A-Za-z0-9_-]{11})/, // youtu.be/ID
  /\/embed\/([A-Za-z0-9_-]{11})/, // youtube.com/embed/ID
  /\/shorts\/([A-Za-z0-9_-]{11})/, // youtube.com/shorts/ID
  /\/live\/([A-Za-z0-9_-]{11})/, // youtube.com/live/ID
  /\/v\/([A-Za-z0-9_-]{11})/, // legacy /v/ID
]

/** Extracts the 11-character video id, or null if the input is not a video URL. */
export function youtubeId(input: string | null | undefined): string | null {
  if (!input) return null
  const value = input.trim()

  // A bare id, already normalised.
  if (/^[A-Za-z0-9_-]{11}$/.test(value)) return value

  for (const pattern of PATTERNS) {
    const match = value.match(pattern)
    if (match?.[1]) return match[1]
  }

  return null
}

/**
 * Embed URL.
 *
 * `youtube-nocookie.com` is YouTube's privacy-enhanced host: it does not set
 * tracking cookies until playback begins. Combined with the click-to-load
 * facade in the player component, nothing reaches Google until a visitor
 * deliberately presses play — which is what the site's own privacy policy
 * promises.
 */
export function youtubeEmbedUrl(id: string, options: { autoplay?: boolean } = {}): string {
  const params = new URLSearchParams({
    rel: '0', // related videos from this channel only
    modestbranding: '1',
    playsinline: '1',
  })
  if (options.autoplay) params.set('autoplay', '1')

  return `https://www.youtube-nocookie.com/embed/${id}?${params.toString()}`
}

/** Public watch URL, for a "watch on YouTube" link. */
export function youtubeWatchUrl(id: string): string {
  return `https://www.youtube.com/watch?v=${id}`
}

/**
 * Poster image served by YouTube.
 *
 * `maxresdefault` does not exist for every video, so `hqdefault` is the safe
 * default — it is present for all of them. Prefer an uploaded poster where one
 * exists; this is the fallback that makes a video presentable without anyone
 * having to export a still frame.
 */
export function youtubeThumbnail(id: string, quality: 'hq' | 'max' = 'hq'): string {
  const file = quality === 'max' ? 'maxresdefault' : 'hqdefault'
  return `https://i.ytimg.com/vi/${id}/${file}.jpg`
}

/** JSON-LD for a video, so it can appear in video search results. */
export function videoObjectJsonLd(input: {
  name: string
  description: string
  id: string
  uploadDate?: Date | string | null
  thumbnailUrl?: string
}): Record<string, unknown> {
  return {
    '@context': 'https://schema.org',
    '@type': 'VideoObject',
    name: input.name,
    description: input.description,
    thumbnailUrl: input.thumbnailUrl ?? youtubeThumbnail(input.id, 'max'),
    embedUrl: youtubeEmbedUrl(input.id),
    contentUrl: youtubeWatchUrl(input.id),
    ...(input.uploadDate
      ? { uploadDate: new Date(input.uploadDate).toISOString() }
      : {}),
  }
}
