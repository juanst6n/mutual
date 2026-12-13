import { describe, expect, it, vi, afterEach } from 'vitest'
import { readFileSync } from 'node:fs'
import { DatabaseSync } from 'node:sqlite'
import { syncVerifiers, verifiedBy, maybeSync, addVerifier, removeVerifier } from '../apps/worker/src/verif.ts'

const sql = ['0001_init.sql', '0002_verificaciones.sql'].map(f => readFileSync(new URL('../migrations/' + f, import.meta.url), 'utf8')).join('\n')
function fakeDb() {
  const db = new DatabaseSync(':memory:')
  db.exec(sql)
  const mk = (q: string, args: unknown[] = []) => ({
    bind: (...a: unknown[]) => mk(q, a),
    all: async () => ({ results: db.prepare(q).all(...(args as any[])) }),
    first: async () => db.prepare(q).get(...(args as any[])) ?? null,
    run: async () => { const r = db.prepare(q).run(...(args as any[])); return { meta: { changes: Number(r.changes) } } }
  })
  return { prepare: (q: string) => mk(q), batch: async (list: any[]) => { const out = []; for (const s of list) out.push(await s.run()); return out } } as any
}
const rec = (issuer: string, n: number) => ({ uri: `at://${issuer}/app.bsky.graph.verification/${n}`, value: { $type: 'app.bsky.graph.verification', subject: `did:plc:s${n}`, handle: 'x.y' } })

function network(total: number, issuer = 'did:plc:eurosky') {
  const all = Array.from({ length: total }, (_, i) => rec(issuer, total - i))
  let calls = 0
  vi.stubGlobal('fetch', async (url: string) => {
    calls++
    const u = new URL(url)
    if (u.pathname.endsWith('getProfile')) return Response.json(u.searchParams.get('actor') === 'eurosky.social' ? { did: issuer, handle: 'eurosky.social', displayName: 'Eurosky Social' } : {}, { status: u.searchParams.get('actor') === 'eurosky.social' ? 200 : 404 })
    if (u.hostname === 'plc.directory') return Response.json({ service: [{ id: '#atproto_pds', serviceEndpoint: 'https://pds.example.org' }] })
    if (u.pathname.endsWith('listRecords')) {
      const at = Number(u.searchParams.get('cursor') ?? 0)
      const part = all.slice(at, at + 100)
      return Response.json({ records: part, cursor: at + 100 < all.length ? String(at + 100) : undefined })
    }
    return new Response('no', { status: 404 })
  })
  return { all, calls: () => calls, push: (n: number) => { for (let i = 0; i < n; i++) all.unshift(rec(issuer, all.length + 1)) } }
}
afterEach(() => vi.unstubAllGlobals())
const env = (db: any) => ({ DB: db, HOST: 'mutual.example', ASSETS: {} as any, SESSION_ENCRYPTION_KEY: '', HMAC_SECRET: '' }) as any

describe('copia de verificaciones', () => {
  it('copia todo, marca completo y consulta por sujeto', async () => {
    const db = fakeDb(); const net = network(250)
    await syncVerifiers(env(db), 1000)
    const v = await db.prepare("SELECT complete,label,error FROM verifiers WHERE handle='eurosky.social'").first()
    expect(v.complete).toBe(1); expect(v.label).toBe('Eurosky Social')
    expect((await db.prepare('SELECT COUNT(*) n FROM verifications').first()).n).toBe(250)
    const m = await verifiedBy(env(db), ['did:plc:s7', 'did:plc:nadie'])
    expect(m.get('did:plc:s7')).toEqual({ label: 'Eurosky Social', handle: 'eurosky.social' })
    expect(m.has('did:plc:nadie')).toBe(false)
    expect(net.calls()).toBeLessThan(50)
  })
  it('un verificador que falla no bloquea a los demás y deja el error anotado', async () => {
    const db = fakeDb(); network(5)
    await syncVerifiers(env(db), 1000)
    const bad = await db.prepare("SELECT error,complete FROM verifiers WHERE handle='france-atmosphe.re'").first()
    expect(bad.error).toBeTruthy(); expect(bad.complete).toBe(0)
    expect((await db.prepare("SELECT complete FROM verifiers WHERE handle='eurosky.social'").first()).complete).toBe(1)
  })
  it('la copia incremental solo trae lo nuevo', async () => {
    const db = fakeDb(); const net = network(150)
    await syncVerifiers(env(db), 1000)
    net.push(3)
    await syncVerifiers(env(db), 2000)
    expect((await db.prepare('SELECT COUNT(*) n FROM verifications').first()).n).toBe(153)
  })
  it('una verificación retirada desaparece tras la copia completa semanal', async () => {
    const db = fakeDb(); const net = network(120)
    await syncVerifiers(env(db), 1000)
    net.all.splice(0, 5)
    await syncVerifiers(env(db), 1000 + 8 * 86_400_000)
    await syncVerifiers(env(db), 1000 + 8 * 86_400_000 + 1)
    expect((await db.prepare('SELECT COUNT(*) n FROM verifications').first()).n).toBe(115)
  })
  it('un verificador quitado deja de contar y se puede restaurar', async () => {
    const db = fakeDb(); network(10)
    await syncVerifiers(env(db), 1000)
    await removeVerifier(env(db), 'eurosky.social')
    expect((await verifiedBy(env(db), ['did:plc:s3'])).size).toBe(0)
    await addVerifier(env(db), 'eurosky.social')
    expect((await verifiedBy(env(db), ['did:plc:s3'])).size).toBe(1)
  })
  it('no lanza copias seguidas', async () => {
    const db = fakeDb(); network(10)
    const waits: Promise<unknown>[] = []
    await maybeSync(env(db), 10_000_000, p => waits.push(p))
    await maybeSync(env(db), 10_000_000 + 60_000, p => waits.push(p))
    expect(waits.length).toBe(1)
    await Promise.all(waits)
  })
})
