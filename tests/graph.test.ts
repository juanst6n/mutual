import { describe, expect, it } from 'vitest'
import { blockedOnBluesky, relatedDids, verifyCandidates } from '../apps/worker/src/graph.ts'

const fake = (rel: Record<string, { following?: string; followedBy?: string }>, status = 200): typeof fetch =>
  (async (url: string) => {
    const others = new URL(url).searchParams.getAll('others')
    return new Response(JSON.stringify({ relationships: others.map(d => ({ did: d, ...(rel[d] ?? {}) })) }), { status })
  }) as any

describe('verificación de relación con Bluesky', () => {
  it('acepta seguidos y seguidores y descarta desconocidos', async () => {
    const r = await relatedDids('did:plc:me', ['did:plc:a', 'did:plc:b', 'did:plc:c'], fake({ 'did:plc:a': { following: 'at://x' }, 'did:plc:b': { followedBy: 'at://y' } }))
    expect([...r].sort()).toEqual(['did:plc:a', 'did:plc:b'])
  })
  it('trocea en lotes de 25', async () => {
    let calls = 0
    const f = (async (url: string) => { calls++; const o = new URL(url).searchParams.getAll('others'); expect(o.length).toBeLessThanOrEqual(25); return new Response(JSON.stringify({ relationships: [] })) }) as any
    await relatedDids('did:plc:me', Array.from({ length: 60 }, (_, i) => 'did:plc:' + i), f)
    expect(calls).toBe(3)
  })
  it('ignora DIDs que no se pidieron', async () => {
    const f = (async () => new Response(JSON.stringify({ relationships: [{ did: 'did:plc:intruso', following: 'at://x' }] }))) as any
    expect((await relatedDids('did:plc:me', ['did:plc:a'], f)).size).toBe(0)
  })
  it('usa el AppView configurado', async () => {
    let seen = ''
    const f = (async (url: string) => { seen = url; return new Response(JSON.stringify({ relationships: [] })) }) as any
    await relatedDids('did:plc:me', ['did:plc:a'], f, 'https://appview.example.org')
    expect(seen.startsWith('https://appview.example.org/xrpc/app.bsky.graph.getRelationships?')).toBe(true)
  })
  it('falla cerrado si Bluesky responde error', async () => {
    await expect(relatedDids('did:plc:me', ['did:plc:a'], fake({}, 500))).rejects.toThrow()
  })
  it('modo following ignora a quien solo te sigue', async () => {
    const r = await relatedDids('did:plc:me', ['did:plc:a', 'did:plc:b'], fake({ 'did:plc:a': { following: 'at://x' }, 'did:plc:b': { followedBy: 'at://y' } }), undefined, 'following')
    expect([...r]).toEqual(['did:plc:a'])
  })
})

const byActor = (rel: Record<string, Record<string, { following?: string; followedBy?: string }>>, status = 200): typeof fetch =>
  (async (url: string) => {
    const u = new URL(url); const actor = u.searchParams.get('actor')!
    return new Response(JSON.stringify({ relationships: u.searchParams.getAll('others').map(d => ({ did: d, ...(rel[actor]?.[d] ?? {}) })) }), { status })
  }) as any

describe('verificación de segundo grado', () => {
  it('acepta candidatos relacionados con una persona intermedia que sigues', async () => {
    const f = byActor({ 'did:plc:me': { 'did:plc:via': { following: 'at://x' } }, 'did:plc:via': { 'did:plc:c1': { followedBy: 'at://y' } } })
    const r = await verifyCandidates('did:plc:me', [], new Map([['did:plc:c1', 'did:plc:via'], ['did:plc:c2', 'did:plc:via']]), f)
    expect([...r]).toEqual(['did:plc:c1'])
  })
  it('descarta todo si la persona intermedia no la sigues tú', async () => {
    const f = byActor({ 'did:plc:me': { 'did:plc:via': { followedBy: 'at://x' } }, 'did:plc:via': { 'did:plc:c1': { following: 'at://y' } } })
    expect((await verifyCandidates('did:plc:me', [], new Map([['did:plc:c1', 'did:plc:via']]), f)).size).toBe(0)
  })
  it('una intermedia inventada no abre la puerta a ningún DID', async () => {
    const f = byActor({ 'did:plc:via': { 'did:plc:c1': { following: 'at://y' } } })
    expect((await verifyCandidates('did:plc:me', [], new Map([['did:plc:c1', 'did:plc:via']]), f)).size).toBe(0)
  })
  it('combina primer y segundo grado', async () => {
    const f = byActor({ 'did:plc:me': { 'did:plc:d1': { following: 'at://x' }, 'did:plc:via': { following: 'at://x' } }, 'did:plc:via': { 'did:plc:c1': { following: 'at://y' } } })
    expect([...(await verifyCandidates('did:plc:me', ['did:plc:d1'], new Map([['did:plc:c1', 'did:plc:via']]), f))].sort()).toEqual(['did:plc:c1', 'did:plc:d1'])
  })
  it('falla cerrado si Bluesky responde error', async () => {
    await expect(verifyCandidates('did:plc:me', [], new Map([['did:plc:c1', 'did:plc:via']]), byActor({}, 500))).rejects.toThrow()
  })
})

describe('filtro de mutuals', () => {
  it('modo both exige que os sigáis en los dos sentidos', async () => {
    const r = await relatedDids('did:plc:me', ['did:plc:a', 'did:plc:b', 'did:plc:c'], fake({ 'did:plc:a': { following: 'at://x', followedBy: 'at://y' }, 'did:plc:b': { followedBy: 'at://y' }, 'did:plc:c': { following: 'at://x' } }), undefined, 'both')
    expect([...r]).toEqual(['did:plc:a'])
  })
  it('verifyCandidates con mutualOnly ignora el segundo grado', async () => {
    let calls = 0
    const f = (async (url: string) => { calls++; return new Response(JSON.stringify({ relationships: new URL(url).searchParams.getAll('others').map(d => ({ did: d, following: 'at://x', followedBy: 'at://y' })) })) }) as any
    const v = await verifyCandidates('did:plc:me', ['did:plc:a'], new Map([['did:plc:z', 'did:plc:a']]), f, undefined, true)
    expect([...v]).toEqual(['did:plc:a'])
    expect(calls).toBe(1)
  })
})

describe('bloqueos en Bluesky', () => {
  const rel = (m: Record<string, object>): typeof fetch => (async (url: string) => new Response(JSON.stringify({ relationships: new URL(url).searchParams.getAll('others').map(d => ({ did: d, ...(m[d] ?? {}) })) }))) as any
  it('blockedOnBluesky detecta bloqueo en ambos sentidos y por lista', async () => {
    const r = await blockedOnBluesky('did:plc:me', ['did:plc:a', 'did:plc:b', 'did:plc:c', 'did:plc:d', 'did:plc:e'], rel({ 'did:plc:a': { blocking: 'at://x' }, 'did:plc:b': { blockedBy: true }, 'did:plc:c': { blockingByList: 'at://l' }, 'did:plc:d': { following: 'at://f' } }))
    expect([...r].sort()).toEqual(['did:plc:a', 'did:plc:b', 'did:plc:c'])
  })
  it('relatedDids descarta bloqueados solo cuando se pide', async () => {
    const f = rel({ 'did:plc:a': { following: 'at://x', blocking: 'at://b' }, 'did:plc:b': { following: 'at://y' } })
    expect([...await relatedDids('did:plc:me', ['did:plc:a', 'did:plc:b'], f)].sort()).toEqual(['did:plc:a', 'did:plc:b'])
    expect([...await relatedDids('did:plc:me', ['did:plc:a', 'did:plc:b'], f, undefined, 'any', true)]).toEqual(['did:plc:b'])
  })
  it('verifyCandidates no muestra a quien el usuario bloqueó aunque lo siga', async () => {
    const f = rel({ 'did:plc:a': { following: 'at://x', blocking: 'at://b' }, 'did:plc:b': { followedBy: 'at://y' } })
    expect([...await verifyCandidates('did:plc:me', ['did:plc:a', 'did:plc:b'], new Map(), f)]).toEqual(['did:plc:b'])
  })
  it('falla cerrado si Bluesky responde error', async () => {
    await expect(blockedOnBluesky('did:plc:me', ['did:plc:a'], (async () => new Response('', { status: 500 })) as any)).rejects.toThrow()
  })
})
