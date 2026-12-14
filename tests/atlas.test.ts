import { describe, expect, it } from 'vitest'
import { atlasCity, parseAtlas } from '../apps/worker/src/atlas.ts'
import { rank } from '../packages/core/deck.ts'

const good = { located: true, primary: { location_key: 'ES-AN-Mlaga', location_name: 'M\u00e1laga', location_type: 'city', region_key: 'ES-AN', source: 'atlas', is_primary: true } }

describe('ATlas', () => {
  it('acepta solo la ciudad declarada y la normaliza', () => {
    expect(parseAtlas(good)).toEqual({ key: 'es-an-mlaga', region: 'es-an', name: 'M\u00e1laga' })
  })
  it('rechaza inferencias, ausencias y formatos raros', () => {
    expect(parseAtlas({ ...good, primary: { ...good.primary, source: 'bio' } })).toBeNull()
    expect(parseAtlas({ ...good, located: false })).toBeNull()
    expect(parseAtlas({ ...good, primary: { ...good.primary, location_type: 'state' } })).toBeNull()
    expect(parseAtlas({ ...good, primary: { ...good.primary, location_key: '../x' } })).toBeNull()
    expect(parseAtlas({ ...good, primary: { ...good.primary, location_name: '  ' } })).toBeNull()
    expect(parseAtlas(null)).toBeNull()
    expect(parseAtlas({ located: true })).toBeNull()
  })
  it('descarta una region que no encaja con la clave', () => {
    expect(parseAtlas({ ...good, primary: { ...good.primary, region_key: 'FR-IDF' } })?.region).toBeNull()
  })
  it('consulta por DID, trata 404 como sin ciudad y falla con otros errores', async () => {
    const ok = (async (u: any) => { expect(String(u)).toContain('did%3Aplc%3Aabc'); return new Response(JSON.stringify(good)) }) as typeof fetch
    expect((await atlasCity('did:plc:abc', ok))?.key).toBe('es-an-mlaga')
    expect(await atlasCity('did:plc:abc', (async () => new Response('', { status: 404 })) as typeof fetch)).toBeNull()
    await expect(atlasCity('did:plc:abc', (async () => new Response('', { status: 503 })) as typeof fetch)).rejects.toThrow()
    expect(await atlasCity('did:dev:x', ok)).toBeNull()
  })
  it('la ciudad suma mas que la region y esta no penaliza a quien no tiene dato', () => {
    const me = { did: 'me', hobbies: [] as string[], city: 'es-an-mlaga', region: 'es-an' }
    const cs = [
      { did: 'sin', hobbies: [] as string[], city: null, region: null },
      { did: 'region', hobbies: [], city: 'es-an-sevilla', region: 'es-an' },
      { did: 'ciudad', hobbies: [], city: 'es-an-mlaga', region: 'es-an' },
      { did: 'otra', hobbies: [], city: 'fr-idf-paris', region: 'fr-idf' }
    ]
    const r = rank(me, cs, 's').map(x => x.did)
    expect(r.slice(0, 2)).toEqual(['ciudad', 'region'])
    expect(rank({ did: 'me', hobbies: [] }, cs, 's').map(x => x.did).sort()).toEqual(['ciudad', 'otra', 'region', 'sin'])
  })
})
