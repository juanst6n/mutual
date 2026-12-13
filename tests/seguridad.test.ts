import { describe, expect, it } from 'vitest'
import { body, HttpError } from '../apps/worker/src/lib.ts'
import { relatedDids } from '../apps/worker/src/graph.ts'

const req = (text: string, headers: Record<string, string> = {}) => new Request('https://x.test/api', { method: 'POST', body: text, headers })

describe('límites de cuerpo', () => {
  it('rechaza por content-length antes de leer', async () => {
    await expect(body(req('{}', { 'content-length': '999999' }), 1000)).rejects.toMatchObject({ status: 413 })
  })
  it('rechaza por tamaño real y acepta uno pequeño', async () => {
    await expect(body(req('x'.repeat(1001)), 1000)).rejects.toBeInstanceOf(HttpError)
    expect(await body(req('{"a":1}'), 1000)).toEqual({ a: 1 })
  })
  it('rechaza JSON que no sea objeto', async () => {
    await expect(body(req('[1]'))).rejects.toMatchObject({ status: 400 })
  })
})

describe('me-gusta solo a seguidos', () => {
  const fake = (rel: Record<string, { following?: string; followedBy?: string }>): typeof fetch =>
    (async (url: string) => new Response(JSON.stringify({ relationships: new URL(url).searchParams.getAll('others').map(d => ({ did: d, ...(rel[d] ?? {}) })) }))) as any
  it('el modo following ignora a quien solo te sigue y a desconocidos', async () => {
    const r = await relatedDids('did:plc:me', ['did:plc:a', 'did:plc:b', 'did:plc:c'], fake({ 'did:plc:a': { following: 'x' }, 'did:plc:b': { followedBy: 'y' } }), 'https://public.api.bsky.app', 'following')
    expect([...r]).toEqual(['did:plc:a'])
  })
})
