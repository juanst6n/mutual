import { isMood, type MoodId } from './moods.ts'

export interface MoodTile { uri: string; cid: string; href: string }
export interface MoodShare { v: number; video?: string; thumb?: string; tile?: MoodTile }
export type MoodCatalog = Partial<Record<MoodId, MoodShare>>

// One entry per status id, added only when its final files exist.
// video and thumb are same-origin paths under /moods/ with the version in the file name (for example /moods/sol-v1.mp4, a muted-loop MP4 with its sound).
// tile is the ing.dasl.masl record published once and its record CID, plus the page used as the fallback link.
export const MOOD_SHARE: MoodCatalog = {
  sol: { v: 2, video: '/moods/sol-v2.mp4' },
  tarta: { v: 2, video: '/moods/tarta-v2.mp4' },
  corazon: { v: 2, video: '/moods/corazon-v2.mp4' },
  llama: { v: 2, video: '/moods/llama-v2.mp4' },
  nube: { v: 2, video: '/moods/nube-v2.mp4' },
  fantasma: { v: 2, video: '/moods/fantasma-v2.mp4' },
  taza: { v: 2, video: '/moods/taza-v2.mp4' },
  arcoiris: { v: 2, video: '/moods/arcoiris-v2.mp4' },
  trebol: { v: 2, video: '/moods/trebol-v2.mp4' },
  gato: { v: 2, video: '/moods/gato-v2.mp4' },
  bizum: { v: 2, video: '/moods/bizum-v2.mp4' },
  osito: { v: 2, video: '/moods/osito-v2.mp4' },
  fatal: { v: 2, video: '/moods/fatal-v2.mp4' },
  bola: { v: 2, video: '/moods/bola-v2.mp4' },
  tiritando: { v: 2, video: '/moods/tiritando-v2.mp4' },
  tono: { v: 2, video: '/moods/tono-v2.mp4' },
  zombie: { v: 2, video: '/moods/zombie-v2.mp4' },
  remojo: { v: 2, video: '/moods/remojo-v2.mp4' },
  tostada: { v: 2, video: '/moods/tostada-v2.mp4' },
  sueno: { v: 2, video: '/moods/sueno-v2.mp4' },
  baile: { v: 2, video: '/moods/baile-v2.mp4' },
}

const TILE_URI = /^at:\/\/did:(?:plc:[a-z2-7]{24}|web:[a-z0-9.-]{1,253})\/ing\.dasl\.masl\/[A-Za-z0-9._~-]{1,512}$/
const CID = /^baf[a-z2-7]{40,100}$/
const HREF = /^https:\/\/[^\s]{4,2000}$/
const VIDEO = /^\/moods\/[a-z0-9-]{1,60}\.mp4$/
const THUMB = /^\/moods\/[a-z0-9-]{1,60}\.(?:jpg|png)$/

export const validTile = (x: unknown): x is MoodTile => {
  const o = x as Partial<MoodTile> | null
  return !!o && typeof o.uri === 'string' && TILE_URI.test(o.uri) && typeof o.cid === 'string' && CID.test(o.cid) && typeof o.href === 'string' && HREF.test(o.href)
}
export const validVideo = (x: unknown): x is string => typeof x === 'string' && VIDEO.test(x)
export const validThumb = (x: unknown): x is string => typeof x === 'string' && THUMB.test(x)

export const shareOptions = (id: unknown, catalog: MoodCatalog = MOOD_SHARE): { mu: boolean; bsky: boolean } => {
  const e = isMood(id) ? catalog[id] : undefined
  const vid = !!e && validVideo(e.video)
  return { mu: vid || (!!e && validTile(e.tile) && (e.thumb === undefined || validThumb(e.thumb))), bsky: vid }
}
