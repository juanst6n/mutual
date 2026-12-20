import { beforeEach, describe, expect, it, vi } from 'vitest'

const calls: { path: string; init: any }[] = []
let reply: (path: string, init: any) => Response | Promise<Response> = () => new Response('{}')
let did: string | null = 'did:plc:abcdefghijklmnopqrstuvwx'

vi.mock('../apps/web/src/dm.ts', () => ({
  sessionDid: () => did,
  pdsHost: async () => 'pds.example.org',
  xrpc: async (path: string, init: any) => { calls.push({ path, init }); return reply(path, init) }
}))

import { MOOD_SHARE } from '../packages/core/moodshare.ts'
import { ShareError, linkPost, postText, publish, publishLink } from '../apps/web/src/share.ts'

const tile = { uri: 'at://did:plc:q75sfnprgu2fqckhm74w5qhr/ing.dasl.masl/eco', cid: 'bafyreigf2k2nwvlh6qiyaavxngtgwz36qcrg43afnaphdews3bmigur3jq', href: 'https://appmosphe.re/@juanesteban.art/eco' }
const text = { title: 'Estoy en mi era feliz', description: 'Mi estado en Mutual', locale: 'es' }
const mp4Bytes = () => { const b = new Uint8Array(64); b.set([0, 0, 0, 0x18, 0x66, 0x74, 0x79, 0x70]); return b }
const vcalls: { url: string; init?: any }[] = []
let jobs: any[] = []
const files: Record<string, { type: string; bytes: Uint8Array }> = {}

const ok = (o: unknown) => new Response(JSON.stringify(o), { headers: { 'content-type': 'application/json' } })
const fine = (path: string) => path.includes('getServiceAuth') ? ok({ token: 'svc-token' }) : path.endsWith('uploadBlob') ? ok({ blob: { $type: 'blob', ref: { $link: 'bafkreiblob' }, mimeType: 'image/gif', size: 64 } }) : ok({ uri: 'at://did:plc:abcdefghijklmnopqrstuvwx/app.bsky.feed.post/3abc', cid: 'bafyx' })
const errors = async (p: Promise<unknown>) => { try { await p } catch (e) { return e as ShareError } return null }

beforeEach(() => {
  calls.length = 0
  vcalls.length = 0
  jobs = [{ jobStatus: { jobId: 'j1', state: 'JOB_STATE_COMPLETED', blob: { $type: 'blob', ref: { $link: 'bafkreivideo' }, mimeType: 'video/mp4', size: 64 } } }]
  did = 'did:plc:abcdefghijklmnopqrstuvwx'
  reply = fine
  for (const k of Object.keys(MOOD_SHARE)) delete (MOOD_SHARE as any)[k]
  for (const k of Object.keys(files)) delete files[k]
  vi.stubGlobal('fetch', async (path: string, init?: any) => {
    if (path.startsWith('https://video.bsky.app/')) {
      vcalls.push({ url: path, init })
      if (path.includes('uploadVideo')) return ok({ jobId: 'j1', state: 'JOB_STATE_CREATED' })
      return ok(jobs.length > 1 ? jobs.shift() : jobs[0])
    }
    const f = files[path]
    return f ? { ok: true, blob: async () => new Blob([f.bytes as BlobPart], { type: f.type }) } : { ok: false, blob: async () => new Blob() }
  })
})

describe('publish', () => {
  it('mu: one post whose external embed carries the tile reference, thumbnail uploaded first', async () => {
    MOOD_SHARE.sol = { v: 1, tile, thumb: '/moods/sol-v1.jpg' }
    files['/moods/sol-v1.jpg'] = { type: 'image/jpeg', bytes: new Uint8Array(200) }
    const uri = await publish('mu', 'sol', text)
    expect(uri).toContain('app.bsky.feed.post')
    expect(calls.map(c => c.path)).toEqual(['/xrpc/com.atproto.repo.uploadBlob', '/xrpc/com.atproto.repo.createRecord'])
    const body = JSON.parse(calls[1].init.body)
    expect(body.repo).toBe(did)
    expect(body.collection).toBe('app.bsky.feed.post')
    expect(body.record.text).toBe('Estoy en mi era feliz #mutual')
    expect(body.record.facets).toEqual([{ index: { byteStart: 22, byteEnd: 29 }, features: [{ $type: 'app.bsky.richtext.facet#tag', tag: 'mutual' }] }])
    expect(body.record.langs).toEqual(['es'])
    expect(body.record.embed.$type).toBe('app.bsky.embed.external')
    expect(body.record.embed.external).toMatchObject({ uri: tile.href, title: text.title, description: text.description, tile: { uri: tile.uri, cid: tile.cid } })
    expect(body.record.embed.external.thumb.$type).toBe('blob')
  })
  it('the text is the status label plus the hashtag, with byte offsets in UTF-8', () => {
    const a = postText('Celebro sin motivo')
    expect(a.text).toBe('Celebro sin motivo #mutual')
    expect(a.facets).toEqual([{ index: { byteStart: 19, byteEnd: 26 }, features: [{ $type: 'app.bsky.richtext.facet#tag', tag: 'mutual' }] }])
    const b = postText('Estoy en modo avión')
    expect(b.facets[0]).toMatchObject({ index: { byteStart: 21, byteEnd: 28 } })
    expect(b.text.length).toBe(27)
    const c = postText('Ich bin in meiner glücklichen Ära')
    expect(c.facets[0]).toMatchObject({ index: { byteStart: 36, byteEnd: 43 } })
  })
  it('adds a call-to-action line with a link facet at the right UTF-8 offsets', () => {
    const a = postText('Estoy a mi bola', 'Comparte el tuyo en')
    expect(a.text).toBe('Estoy a mi bola #mutual\nComparte el tuyo en 🔗 https://mutual.allbut.art/')
    const enc = new TextEncoder()
    const f: any = a.facets[1]
    expect(f.features[0]).toEqual({ $type: 'app.bsky.richtext.facet#link', uri: 'https://mutual.allbut.art/' })
    expect(new TextDecoder().decode(enc.encode(a.text).slice(f.index.byteStart, f.index.byteEnd))).toBe('https://mutual.allbut.art/')
    const t: any = a.facets[0]
    expect(new TextDecoder().decode(enc.encode(a.text).slice(t.index.byteStart, t.index.byteEnd))).toBe('#mutual')
  })
  it('mu without thumbnail uploads nothing but the record', async () => {
    MOOD_SHARE.sol = { v: 1, tile }
    await publish('mu', 'sol', text)
    expect(calls.map(c => c.path)).toEqual(['/xrpc/com.atproto.repo.createRecord'])
  })
  it('bluesky: the video goes through the video service and the post embeds the returned blob', async () => {
    MOOD_SHARE.sol = { v: 1, video: '/moods/sol-v1.mp4' }
    files['/moods/sol-v1.mp4'] = { type: 'video/mp4', bytes: mp4Bytes() }
    await publish('bsky', 'sol', text)
    expect(calls[0].path).toContain('com.atproto.server.getServiceAuth')
    expect(calls[0].path).toContain('aud=did%3Aweb%3Apds.example.org')
    expect(calls[0].path).toContain('lxm=com.atproto.repo.uploadBlob')
    expect(vcalls[0].url).toContain('https://video.bsky.app/xrpc/app.bsky.video.uploadVideo?did=')
    expect(vcalls[0].init.headers.authorization).toBe('Bearer svc-token')
    expect(vcalls[0].init.headers['content-type']).toBe('video/mp4')
    expect(vcalls[1].url).toContain('app.bsky.video.getJobStatus?jobId=j1')
    const r = JSON.parse(calls[1].init.body).record
    expect(r.embed.$type).toBe('app.bsky.embed.video')
    expect(r.embed.video.ref.$link).toBe('bafkreivideo')
    expect(r.embed.aspectRatio).toEqual({ width: 512, height: 512 })
    expect(r.embed.alt).toContain(text.title)
    expect(r.text).toBe('Estoy en mi era feliz #mutual')
  })
  it('waits while the job is processing', async () => {
    MOOD_SHARE.sol = { v: 1, video: '/moods/sol-v1.mp4' }
    files['/moods/sol-v1.mp4'] = { type: 'video/mp4', bytes: mp4Bytes() }
    jobs = [{ jobStatus: { jobId: 'j1', state: 'JOB_STATE_PROCESSING' } }, jobs[0]]
    vi.useFakeTimers()
    const p = publish('bsky', 'sol', text)
    await vi.advanceTimersByTimeAsync(1500)
    await p
    vi.useRealTimers()
    expect(vcalls.filter(c => c.url.includes('getJobStatus')).length).toBe(2)
  })
  it('a failed job creates no post', async () => {
    MOOD_SHARE.sol = { v: 1, video: '/moods/sol-v1.mp4' }
    files['/moods/sol-v1.mp4'] = { type: 'video/mp4', bytes: mp4Bytes() }
    jobs = [{ jobStatus: { jobId: 'j1', state: 'JOB_STATE_FAILED', error: 'x' } }]
    expect((await errors(publish('bsky', 'sol', text)))?.code).toBe('rejected')
    expect(calls.some(c => c.path.includes('createRecord'))).toBe(false)
  })
  it('mu without a tile record posts the same video', async () => {
    MOOD_SHARE.sol = { v: 1, video: '/moods/sol-v1.mp4' }
    files['/moods/sol-v1.mp4'] = { type: 'video/mp4', bytes: mp4Bytes() }
    await publish('mu', 'sol', text)
    expect(JSON.parse(calls[1].init.body).record.embed.$type).toBe('app.bsky.embed.video')
  })
  it('refuses a destination with no final files, without touching the network', async () => {
    const e = await errors(publish('mu', 'sol', text))
    expect(e).toBeInstanceOf(ShareError)
    expect(e?.code).toBe('unavailable')
    MOOD_SHARE.gato = { v: 1, tile }
    expect((await errors(publish('bsky', 'gato', text)))?.code).toBe('unavailable')
    expect(calls).toHaveLength(0)
  })
  it('creates no post when the file is missing, has the wrong type or is not really an mp4', async () => {
    MOOD_SHARE.sol = { v: 1, video: '/moods/sol-v1.mp4' }
    expect((await errors(publish('bsky', 'sol', text)))?.code).toBe('asset')
    files['/moods/sol-v1.mp4'] = { type: 'text/html', bytes: mp4Bytes() }
    expect((await errors(publish('bsky', 'sol', text)))?.code).toBe('asset')
    files['/moods/sol-v1.mp4'] = { type: 'video/mp4', bytes: new Uint8Array(64) }
    expect((await errors(publish('bsky', 'sol', text)))?.code).toBe('asset')
    files['/moods/sol-v1.mp4'] = { type: 'video/mp4', bytes: new Uint8Array(5_000_001).fill(0x47) }
    expect((await errors(publish('bsky', 'sol', text)))?.code).toBe('asset')
    expect(calls).toHaveLength(0)
  })
  it('asks for the connection when there is no session or it has expired', async () => {
    MOOD_SHARE.sol = { v: 1, tile }
    did = null
    expect((await errors(publish('mu', 'sol', text)))?.code).toBe('noconn')
    did = 'did:plc:abcdefghijklmnopqrstuvwx'
    reply = () => new Response('{}', { status: 401 })
    expect((await errors(publish('mu', 'sol', text)))?.code).toBe('noconn')
  })
  it('reports a rejection and never retries on its own', async () => {
    MOOD_SHARE.sol = { v: 1, tile }
    reply = () => new Response('{}', { status: 400 })
    expect((await errors(publish('mu', 'sol', text)))?.code).toBe('rejected')
    expect(calls).toHaveLength(1)
    reply = () => ok({})
    calls.length = 0
    expect((await errors(publish('mu', 'sol', text)))?.code).toBe('rejected')
    expect(calls).toHaveLength(1)
  })
  it('maps a network failure to its own code', async () => {
    MOOD_SHARE.sol = { v: 1, tile }
    reply = () => { throw new TypeError('offline') }
    expect((await errors(publish('mu', 'sol', text)))?.code).toBe('network')
  })
})

describe('invitación a un club en Bluesky', () => {
  beforeEach(() => { calls.length = 0; did = 'did:plc:abcdefghijklmnopqrstuvwx'; reply = () => new Response(JSON.stringify({ uri: 'at://x/app.bsky.feed.post/1' })) })
  it('marca el enlace con sus bytes exactos aunque el texto lleve tildes y comillas', () => {
    const url = 'https://mutual.allbut.art/#/c/abc123'
    const { text, facets } = linkPost('Te invito a «Club de música», un club privado en Mutual', url)
    const f: any = facets[0]
    const bytes = new TextEncoder().encode(text)
    expect(new TextDecoder().decode(bytes.slice(f.index.byteStart, f.index.byteEnd))).toBe(url)
    expect(f.features[0]).toEqual({ $type: 'app.bsky.richtext.facet#link', uri: url })
  })
  it('publica un post sin adjuntos con el idioma y el repo de la sesión', async () => {
    const uri = await publishLink('Te invito', 'https://mutual.allbut.art/#/c/x', 'es')
    expect(uri).toBe('at://x/app.bsky.feed.post/1')
    const body = JSON.parse(calls[0].init.body)
    expect(body.repo).toBe(did)
    expect(body.record.langs).toEqual(['es'])
    expect(body.record.embed).toBeUndefined()
  })
  it('con tarjeta añade el embed externo aunque la miniatura no se pueda cargar', async () => {
    await publishLink('Te invito', 'https://mutual.allbut.art/c/x', 'es', { title: 'CLUBS · Mutual', description: 'Club', thumb: '/og-clubs.png' })
    const rec = JSON.parse(calls[calls.length - 1].init.body).record
    expect(rec.embed.$type).toBe('app.bsky.embed.external')
    expect(rec.embed.external).toMatchObject({ uri: 'https://mutual.allbut.art/c/x', title: 'CLUBS · Mutual', description: 'Club' })
  })
  it('sin conexión de mensajes falla con noconn y no llama a la red', async () => {
    did = null
    await expect(publishLink('a', 'https://b.c', 'es')).rejects.toMatchObject({ code: 'noconn' })
    expect(calls.length).toBe(0)
  })
})
