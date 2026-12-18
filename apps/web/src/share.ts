import { pdsHost, sessionDid, xrpc } from './dm.ts'
import { MOOD_SHARE, validVideo, validThumb, validTile } from '../../../packages/core/moodshare.ts'
import type { MoodId } from '../../../packages/core/moods.ts'

export type Dest = 'mu' | 'bsky'
export type ShareCode = 'noconn' | 'unavailable' | 'asset' | 'network' | 'rejected'
export class ShareError extends Error { constructor(public code: ShareCode) { super(code) } }

const MAX_VIDEO = 5_000_000
const VIDEO_HOST = 'https://video.bsky.app'
const POLL_MS = 1000
const POLL_MAX = 60
const MAX_THUMB = 1_000_000

async function call(path: string, init: { method?: string; headers?: Record<string, string>; body?: string | Blob }): Promise<Response> {
  let r: Response
  try { r = await xrpc(path, init) } catch (e) { throw new ShareError((e as Error)?.message === 'noconn' ? 'noconn' : 'network') }
  if (r.status === 401) throw new ShareError('noconn')
  if (!r.ok) throw new ShareError('rejected')
  return r
}

async function asset(path: string, max: number, types: string[]): Promise<Blob> {
  let r: Response
  try { r = await fetch(path, { credentials: 'omit' }) } catch { throw new ShareError('asset') }
  if (!r.ok) throw new ShareError('asset')
  const b = await r.blob()
  const type = b.type.split(';')[0].trim().toLowerCase()
  if (!types.includes(type) || b.size < 16 || b.size > max) throw new ShareError('asset')
  if (type === 'video/mp4') {
    const h = new Uint8Array(await b.slice(4, 8).arrayBuffer())
    if (String.fromCharCode(...h) !== 'ftyp') throw new ShareError('asset')
  }
  return new Blob([b], { type })
}

async function upload(b: Blob): Promise<unknown> {
  const r = await call('/xrpc/com.atproto.repo.uploadBlob', { method: 'POST', headers: { 'content-type': b.type }, body: b })
  const j: any = await r.json().catch(() => null)
  if (!j?.blob) throw new ShareError('rejected')
  return j.blob
}

async function uploadVideo(b: Blob, did: string, name: string): Promise<unknown> {
  let host: string
  try { host = await pdsHost() } catch { throw new ShareError('noconn') }
  const exp = Math.floor(Date.now() / 1000) + 1800
  const auth = await call(`/xrpc/com.atproto.server.getServiceAuth?aud=${encodeURIComponent('did:web:' + host)}&lxm=com.atproto.repo.uploadBlob&exp=${exp}`, {})
  const aj: any = await auth.json().catch(() => null)
  if (typeof aj?.token !== 'string') throw new ShareError('rejected')
  let job: any
  try {
    const r = await fetch(`${VIDEO_HOST}/xrpc/app.bsky.video.uploadVideo?did=${encodeURIComponent(did)}&name=${encodeURIComponent(name)}`, { method: 'POST', headers: { authorization: `Bearer ${aj.token}`, 'content-type': 'video/mp4' }, body: b })
    job = await r.json().catch(() => null)
    if (!r.ok && job?.error !== 'already_exists') throw new ShareError('rejected')
  } catch (e) { throw e instanceof ShareError ? e : new ShareError('network') }
  const id = job?.jobId
  if (typeof id !== 'string') throw new ShareError('rejected')
  for (let i = 0; i < POLL_MAX; i++) {
    let st: any
    try { st = await (await fetch(`${VIDEO_HOST}/xrpc/app.bsky.video.getJobStatus?jobId=${encodeURIComponent(id)}`)).json() } catch { throw new ShareError('network') }
    const js = st?.jobStatus ?? st
    if (js?.blob) return js.blob
    if (js?.state === 'JOB_STATE_FAILED') throw new ShareError('rejected')
    await new Promise(res => setTimeout(res, POLL_MS))
  }
  throw new ShareError('network')
}

export interface PublishText { title: string; description: string; locale: string; cta?: string }

const TAG = 'mutual'
const SITE = 'https://mutual.allbut.art/'
export function postText(title: string, cta?: string): { text: string; facets: unknown[] } {
  const enc = new TextEncoder()
  const head = `${title.trim()} `
  const start = enc.encode(head).length
  const tag = `#${TAG}`
  const facets: unknown[] = [{ index: { byteStart: start, byteEnd: start + enc.encode(tag).length }, features: [{ $type: 'app.bsky.richtext.facet#tag', tag: TAG }] }]
  let text = `${head}${tag}`
  const line = (cta ?? '').trim()
  if (line) {
    const pre = `${text}\n${line} 🔗 `
    const a = enc.encode(pre).length
    facets.push({ index: { byteStart: a, byteEnd: a + enc.encode(SITE).length }, features: [{ $type: 'app.bsky.richtext.facet#link', uri: SITE }] })
    text = `${pre}${SITE}`
  }
  return { text, facets }
}

export async function publish(dest: Dest, id: MoodId, o: PublishText): Promise<string> {
  const did = sessionDid()
  if (!did) throw new ShareError('noconn')
  const e = MOOD_SHARE[id]
  let embed: Record<string, unknown>
  const tileOk = !!e && validTile(e.tile) && (e.thumb === undefined || validThumb(e.thumb))
  if (dest === 'mu' && tileOk && e && e.tile) {
    const external: Record<string, unknown> = { uri: e.tile.href, title: o.title, description: o.description, tile: { uri: e.tile.uri, cid: e.tile.cid } }
    if (e.thumb) external.thumb = await upload(await asset(e.thumb, MAX_THUMB, ['image/jpeg', 'image/png']))
    embed = { $type: 'app.bsky.embed.external', external }
  } else {
    if (!e || !validVideo(e.video)) throw new ShareError('unavailable')
    const video = await uploadVideo(await asset(e.video, MAX_VIDEO, ['video/mp4']), did, e.video.split('/').pop() || 'mood.mp4')
    embed = { $type: 'app.bsky.embed.video', video, alt: `${o.title}. ${o.description}`, aspectRatio: { width: 512, height: 512 } }
  }
  const { text, facets } = postText(o.title, o.cta)
  const record = { $type: 'app.bsky.feed.post', text, facets, langs: [o.locale], createdAt: new Date().toISOString(), embed }
  const r = await call('/xrpc/com.atproto.repo.createRecord', { method: 'POST', headers: { 'content-type': 'application/json' }, body: JSON.stringify({ repo: did, collection: 'app.bsky.feed.post', record }) })
  const j: any = await r.json().catch(() => null)
  if (typeof j?.uri !== 'string') throw new ShareError('rejected')
  return j.uri
}
