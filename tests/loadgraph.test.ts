import { describe, expect, it, vi, afterEach } from 'vitest'

function net(follows: number, followers: number, mutualAt: number[]) {
  const fo = Array.from({ length: follows }, (_, i) => `did:plc:f${i}`)
  const fr = Array.from({ length: followers }, (_, i) => mutualAt.includes(i) ? `did:plc:f${mutualAt.indexOf(i)}` : `did:plc:r${i}`)
  vi.stubGlobal('fetch', async (url: string) => {
    const u = new URL(url)
    const kind = u.pathname.split('.').pop()
    if (kind === 'getFollows' || kind === 'getFollowers') {
      const list = kind === 'getFollows' ? fo : fr
      const at = Number(u.searchParams.get('cursor') ?? 0)
      const page = list.slice(at, at + 100).map(did => ({ did }))
      return Response.json({ [kind === 'getFollows' ? 'follows' : 'followers']: page, cursor: at + 100 < list.length ? String(at + 100) : undefined })
    }
    return Response.json({ follows: [], followers: [] })
  })
}
afterEach(() => { vi.unstubAllGlobals(); vi.resetModules() })

describe('lectura del grafo', () => {
  it('encuentra mutuals antiguos en cuentas con muchos seguidores', async () => {
    net(383, 2781, [2500, 2780])
    const { loadGraph } = await import('../apps/web/src/app.tsx')
    const g = await loadGraph('did:plc:yo1')
    expect(g.mutuals).toContain('did:plc:f0')
    expect(g.mutuals).toContain('did:plc:f1')
    expect(g.mutualCands).toEqual(g.mutuals)
    expect(g.dids.length).toBe(383 + 2781 - 2)
  }, 30000)
  it('si no se pueden leer todos los seguidores, delega la comprobación al servidor con todos los seguidos', async () => {
    net(383, 3500, [3400])
    const { loadGraph } = await import('../apps/web/src/app.tsx')
    const g = await loadGraph('did:plc:yo2')
    expect(g.mutuals).not.toContain('did:plc:f0')
    expect(g.mutualCands.length).toBe(383)
    expect(g.mutualCands).toContain('did:plc:f0')
  }, 30000)
})
