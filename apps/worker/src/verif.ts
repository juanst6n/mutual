import { MU_ROOT_DID, SEED_VERIFIERS, normHandle, parseListSubject, parseVerification, safePds } from '../../../packages/core/verifiers.ts'
import { all, appview, devMode, first, run, stmt, DAY, type Env } from './lib.ts'

const PAGE = 100
const BUDGET = 38
const RUN_GAP = 20 * 60_000
const FULL_GAP = 6 * 3_600_000
const RESYNC = 7 * DAY
const T = 8000

type V = { handle: string; did: string | null; label: string; pds: string | null; gen: number; cursor: string | null; complete: number; synced_at: number; disabled: number }

async function getJson(url: string) {
  const r = await fetch(url, { signal: AbortSignal.timeout(T) })
  if (!r.ok) throw new Error('http_' + r.status)
  return r.json() as Promise<any>
}

async function resolve(env: Env, v: V) {
  if (v.did && v.pds) return
  const p = await getJson(`${appview(env)}/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(v.handle)}`)
  const did = String(p.did ?? '')
  if (!/^did:(plc|web):[a-zA-Z0-9._:%-]+$/.test(did)) throw new Error('no_did')
  const doc = await getJson(did.startsWith('did:plc:') ? `https://plc.directory/${did}` : `https://${did.slice(8).replace(/%3A/gi, ':')}/.well-known/did.json`)
  const svc = (doc.service ?? []).find((s: any) => typeof s?.id === 'string' && s.id.endsWith('#atproto_pds'))
  const pds = safePds(svc?.serviceEndpoint)
  if (!pds) throw new Error('no_pds')
  const label = String(p.displayName || v.handle).slice(0, 60)
  await run(env.DB, 'UPDATE verifiers SET did=?,pds=?,label=?,error=NULL WHERE handle=?', did, pds, label, v.handle)
  v.did = did; v.pds = pds; v.label = label
}

async function page(v: V, cursor: string | null) {
  const q = new URLSearchParams({ repo: v.did!, collection: 'app.bsky.graph.verification', limit: String(PAGE) })
  if (cursor) q.set('cursor', cursor)
  const j = await getJson(`${v.pds}/xrpc/com.atproto.repo.listRecords?${q}`)
  const recs = (Array.isArray(j.records) ? j.records : []).map(parseVerification).filter(Boolean) as { subject: string; uri: string }[]
  return { recs, cursor: typeof j.cursor === 'string' ? j.cursor : null }
}

export async function seedVerifiers(env: Env) {
  await env.DB.batch(SEED_VERIFIERS.map(h => stmt(env.DB, 'INSERT OR IGNORE INTO verifiers(handle,label) VALUES(?,?)', h, h)))
}

async function syncOne(env: Env, v: V, now: number, budget: { n: number }) {
  if (budget.n < 3) return
  if (v.complete && now - v.synced_at > RESYNC) { v.gen++; v.cursor = null; v.complete = 0 }
  budget.n -= 2
  await resolve(env, v)
  const incremental = !!v.complete
  let cursor = incremental ? null : v.cursor
  for (let i = 0; i < (incremental ? 4 : 99) && budget.n >= 2; i++) {
    budget.n -= 2
    const pg = await page(v, cursor)
    let added = 0
    if (pg.recs.length) {
      const res = await env.DB.batch(pg.recs.map(r => incremental
        ? stmt(env.DB, 'INSERT OR IGNORE INTO verifications(uri,issuer,subject,gen) VALUES(?,?,?,?)', r.uri, v.did, r.subject, v.gen)
        : stmt(env.DB, 'INSERT INTO verifications(uri,issuer,subject,gen) VALUES(?,?,?,?) ON CONFLICT(uri) DO UPDATE SET gen=excluded.gen', r.uri, v.did, r.subject, v.gen)))
      added = res.reduce((s, x) => s + ((x as any).meta?.changes ?? 0), 0)
    }
    cursor = pg.cursor
    if (!cursor || (incremental && added === 0)) {
      if (!incremental) await run(env.DB, 'DELETE FROM verifications WHERE issuer=? AND gen<?', v.did, v.gen)
      await run(env.DB, 'UPDATE verifiers SET complete=1,cursor=NULL,gen=?,synced_at=?,error=NULL WHERE handle=?', v.gen, now, v.handle)
      return
    }
    if (!incremental) await run(env.DB, 'UPDATE verifiers SET cursor=?,gen=?,complete=0,synced_at=? WHERE handle=?', cursor, v.gen, now, v.handle)
  }
  if (incremental) await run(env.DB, 'UPDATE verifiers SET synced_at=? WHERE handle=?', now, v.handle)
}

export async function syncVerifiers(env: Env, now: number) {
  await seedVerifiers(env)
  const rows = await all<V>(env.DB, 'SELECT * FROM verifiers WHERE disabled=0 ORDER BY (error IS NOT NULL) ASC, complete ASC, synced_at ASC')
  const budget = { n: BUDGET }
  for (const v of rows) {
    if (budget.n < 3) break
    try { await syncOne(env, v, now, budget) } catch (e) {
      await run(env.DB, 'UPDATE verifiers SET error=?,synced_at=? WHERE handle=?', String((e as Error).message).slice(0, 40), now, v.handle)
    }
  }
}

export async function maybeSync(env: Env, now: number, wait: (p: Promise<unknown>) => void) {
  if (devMode(env)) return
  const last = Number((await first<{ value: string }>(env.DB, "SELECT value FROM meta WHERE key='verif_run'"))?.value ?? 0)
  if (now - last < RUN_GAP) return
  const st = await first<{ total: number; pending: number | null }>(env.DB, 'SELECT COUNT(*) total, SUM(disabled=0 AND complete=0) pending FROM verifiers')
  if (st!.total > 0 && !st!.pending && now - last < FULL_GAP) return
  await run(env.DB, "INSERT OR REPLACE INTO meta VALUES('verif_run',?)", String(now))
  wait(syncVerifiers(env, now).catch(e => console.log('verif_failed', String((e as Error).message).slice(0, 40))))
}

export type Verified = { label: string; handle: string }
export async function verifiedBy(env: Env, dids: string[]): Promise<Map<string, Verified>> {
  const out = new Map<string, Verified>()
  const uniq = [...new Set(dids)]
  for (let i = 0; i < uniq.length; i += 90) {
    const chunk = uniq.slice(i, i + 90)
    const rows = await all<{ subject: string; label: string; handle: string }>(env.DB,
      `SELECT v.subject, r.label, r.handle FROM verifications v JOIN verifiers r ON r.did=v.issuer WHERE r.disabled=0 AND v.subject IN (${chunk.map(() => '?').join(',')}) ORDER BY CASE r.handle WHEN 'eurosky.social' THEN 0 ELSE 1 END, r.handle`, ...chunk)
    for (const r of rows) if (!out.has(r.subject)) out.set(r.subject, { label: r.label, handle: r.handle })
  }
  return out
}

export async function addVerifier(env: Env, raw: unknown) {
  const h = normHandle(raw)
  if (!h) return null
  await run(env.DB, 'INSERT INTO verifiers(handle,label) VALUES(?,?) ON CONFLICT(handle) DO UPDATE SET disabled=0', h, h)
  await run(env.DB, "DELETE FROM meta WHERE key='verif_run'")
  return h
}
export async function removeVerifier(env: Env, raw: unknown) {
  const h = normHandle(raw)
  if (!h) return null
  await run(env.DB, 'UPDATE verifiers SET disabled=1 WHERE handle=?', h)
  return h
}
export const listVerifiers = async (env: Env) => {
  await seedVerifiers(env)
  const counts = new Map((await all<{ issuer: string; n: number }>(env.DB, 'SELECT issuer, COUNT(*) n FROM verifications GROUP BY issuer')).map(r => [r.issuer, r.n]))
  const rows = await all<{ handle: string; did: string | null; label: string; disabled: number; complete: number; synced_at: number | null; error: string | null }>(env.DB, 'SELECT handle,did,label,disabled,complete,synced_at,error FROM verifiers ORDER BY handle')
  return rows.map(({ did, ...r }) => ({ ...r, n: (did && counts.get(did)) || 0 }))
}

export async function watchRoot(env: Env, now: number): Promise<number> {
  if (devMode(env)) return 0
  const doc = await getJson(`https://plc.directory/${MU_ROOT_DID}`)
  const svc = (doc.service ?? []).find((x: any) => typeof x?.id === 'string' && x.id.endsWith('#atproto_pds'))
  const pds = safePds(svc?.serviceEndpoint)
  if (!pds) throw new Error('no_pds')
  const subjects: string[] = []
  let cursor: string | null = null
  for (let i = 0; i < 4; i++) {
    const q = new URLSearchParams({ repo: MU_ROOT_DID, collection: 'app.bsky.graph.listitem', limit: '100' })
    if (cursor) q.set('cursor', cursor)
    const j = await getJson(`${pds}/xrpc/com.atproto.repo.listRecords?${q}`)
    for (const r of Array.isArray(j.records) ? j.records : []) { const d = parseListSubject(r); if (d) subjects.push(d) }
    cursor = typeof j.cursor === 'string' ? j.cursor : null
    if (!cursor) break
  }
  const known = new Set((await all<{ did: string }>(env.DB, 'SELECT did FROM verifiers WHERE did IS NOT NULL')).map(r => r.did))
  const seen = new Set((await all<{ did: string }>(env.DB, 'SELECT did FROM verifier_candidates')).map(r => r.did))
  let added = 0
  for (const did of [...new Set(subjects)]) {
    if (known.has(did) || seen.has(did) || added >= 20) continue
    try {
      const p = await getJson(`${appview(env)}/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`)
      const handle = normHandle(p.handle)
      if (!handle || p.did !== did) continue
      if ((await first<{ handle: string }>(env.DB, 'SELECT handle FROM verifiers WHERE handle=?', handle))) continue
      await run(env.DB, 'INSERT OR IGNORE INTO verifier_candidates(did,handle,found_at) VALUES(?,?,?)', did, handle, now)
      added++
    } catch { console.log('watch_profile_failed') }
  }
  return added
}

export const listCandidates = (env: Env) => all<{ did: string; handle: string; found_at: number }>(env.DB, "SELECT did,handle,found_at FROM verifier_candidates WHERE status='new' ORDER BY found_at DESC, handle LIMIT 50")

export async function decideCandidate(env: Env, did: unknown, approve: unknown, now: number) {
  if (typeof did !== 'string') return false
  const c = await first<{ handle: string }>(env.DB, "SELECT handle FROM verifier_candidates WHERE did=? AND status='new'", did)
  if (!c) return false
  if (approve === true) await addVerifier(env, c.handle)
  await run(env.DB, 'UPDATE verifier_candidates SET status=?,decided_at=? WHERE did=?', approve === true ? 'approved' : 'rejected', now, did)
  return true
}
