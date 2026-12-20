import { describe, expect, it, vi } from 'vitest'

const calls: { path: string; body: unknown }[] = []
vi.mock('../apps/web/src/dm.ts', () => ({
  sessionDid: () => 'did:plc:abc',
  pdsHost: async () => 'pds.test',
  xrpc: async (path: string, init: { body?: string | Blob }) => {
    calls.push({ path, body: typeof init.body === 'string' ? JSON.parse(init.body) : init.body })
    if (path.includes('uploadBlob')) return new Response(JSON.stringify({ blob: { $type: 'blob', ref: { $link: 'x' }, mimeType: 'image/jpeg', size: 100 } }), { status: 200 })
    return new Response(JSON.stringify({ uri: 'at://did:plc:abc/app.bsky.feed.post/1', cid: 'c' }), { status: 200 })
  },
}))

describe('sharing a Tapiz score', () => {
  it('posts the text with a link card and thumbnail', async () => {
    globalThis.fetch = vi.fn(async () => new Response(new Blob([new Uint8Array(200)], { type: 'image/jpeg' }), { status: 200 })) as typeof fetch
    const { publishLink } = await import('../apps/web/src/share.ts')
    const uri = await publishLink('Mi récord en el Tapiz de Mutual: 2210 puntos.', 'https://mutual.allbut.art/', 'es', { title: 'Tapiz · Mutual', description: 'Juego', thumb: '/og-tapiz.jpg' })
    expect(uri).toContain('app.bsky.feed.post')
    const post = calls.find(c => c.path.includes('createRecord'))!.body as any
    expect(post.repo).toBe('did:plc:abc')
    expect(post.record.text).toBe('Mi récord en el Tapiz de Mutual: 2210 puntos.\nhttps://mutual.allbut.art/')
    const f = post.record.facets[0]
    expect(new TextEncoder().encode(post.record.text).slice(f.index.byteStart, f.index.byteEnd)).toEqual(new TextEncoder().encode('https://mutual.allbut.art/'))
    expect(post.record.embed.external.uri).toBe('https://mutual.allbut.art/')
    expect(post.record.embed.external.thumb).toBeTruthy()
    expect(post.record.langs).toEqual(['es'])
  })
  it('posts the final parchís board as an image with alt text', async () => {
    calls.length = 0
    const { publishImage, ShareError } = await import('../apps/web/src/share.ts')
    const img = new Blob([new Uint8Array(500)], { type: 'image/png' })
    await publishImage('He ganado al parchís en Mutual contra Lola y Pipo.', 'https://mutual.allbut.art/', 'es', img, 'Tablero de parchís', { width: 1080, height: 1080 })
    expect(calls[0]!.path).toContain('uploadBlob')
    const post = calls.find(c => c.path.includes('createRecord'))!.body as any
    expect(post.record.embed.$type).toBe('app.bsky.embed.images')
    expect(post.record.embed.images[0].alt).toBe('Tablero de parchís')
    expect(post.record.embed.images[0].aspectRatio).toEqual({ width: 1080, height: 1080 })
    expect(post.record.text.endsWith('\nhttps://mutual.allbut.art/')).toBe(true)
    await expect(publishImage('x', 'https://mutual.allbut.art/', 'es', new Blob([new Uint8Array(2_000_000)], { type: 'image/png' }), 'a', { width: 1, height: 1 })).rejects.toBeInstanceOf(ShareError)
  })
})
