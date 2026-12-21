import { DAY, HttpError, adminDids, appview, all, baseUrl, body, clock, count, devMode, fail, first, hmac, isLocal, json, limit, num, randomId, run, sha256, stmt, type Env } from './lib.ts'
import { offensive } from '../../../packages/core/filter.ts'
import { createSession, currentUser, oauthClient, type Me } from './auth.ts'
import { apnsReady, pushReady, sendApns, sendPushDetailed, validApnsToken, validEndpoint, webPushReady, type ApnsEnv, type PushResult, type PushUrgency } from './push.ts'
import { pushLang, pushMessage, type PeekInfo } from './pushtext.ts'
import { blockedOnBluesky, relatedDids, verifyCandidates } from './graph.ts'
import { atlasCity } from './atlas.ts'
import { pchBlock, pchErase, pchPass, pchPeek, pchPurge, pchRoutes, type PchDeps } from './parchis.ts'
import { tpBlock, tpErase, tpPass, tpPeek, tpPurge, tpRoutes } from './topo.ts'
import { HOBBY_IDS } from '../../../packages/core/hobbies.ts'
import { isMood, moodActive, MOOD_DAYS } from '../../../packages/core/moods.ts'
import { CLUB_INVITE_MS, CLUB_MAX_MEMBERS, CLUB_MAX_OWN, CLUB_OFFER_MS, clubCity, clubHobby, clubMascot, clubMode, clubName, nextCandidate, parseTried, propDay, propTitle } from '../../../packages/core/clubs.ts'
import { readCodes, sharedLangs } from '../../../packages/core/geo.ts'
import { compatible, profileError, rank, sharedHobbies } from '../../../packages/core/deck.ts'
import { daysLeft, firstOfMonth, inRenewalWindow, madridParts, monthlyDecision, pushDue, renewPush, renewValidUntil, signupValidUntil, ymKey } from '../../../packages/core/time.ts'

const CONSENT_VERSION = '2026-12-1.0'
const BAN_DAYS = 365
const REASONS = ['acoso', 'amenazas', 'sexual', 'suplantacion', 'spam', 'menor', 'datos_personales', 'discriminacion', 'fraude', 'otro']
const DECK_PAGE = 100
const POKE_GAP = DAY
const POKE_TTL = 7 * DAY
const POKES_PER_DAY = 30
const SCAN_LIMIT = 1500
const SWIPES_BY_PAIR = "SELECT s.huella FROM json_each(?) j JOIN swipes s ON s.owner_did=json_extract(j.value,'$[0]') AND s.huella=json_extract(j.value,'$[1]')"

interface Ctx { env: Env; req: Request; url: URL; me: Me; p: string[]; now: number; wait: (p: Promise<unknown>) => void }
type Handler = (c: Ctx) => Promise<Response>
const routes: [string, RegExp, Handler, 'public' | 'user' | 'member'][] = []
const route = (method: string, path: string, h: Handler, who: 'public' | 'user' | 'member' = 'member') =>
  routes.push([method, new RegExp('^' + path.replace(/:\w+/g, '([^/]+)') + '$'), h, who])
const ok = () => json({ ok: true })

interface Row { did: string; presencial: number; virtual: number; hobbies: string; valid_until: number; suspended: number; wide: number; wide_asked: number; show_clubs: number; country: string | null; pref_countries: string; langs: string; push_endpoint: string | null; susp_reason?: string | null; susp_at?: number | null; consent_version?: string | null; push_estado: string; push_modo: string; city: string | null; city_name: string | null; region: string | null; mood: string | null; mood_at: number | null }
const parse = (r: Row) => ({ ...r, presencial: !!r.presencial, virtual: !!r.virtual, hobbies: JSON.parse(r.hobbies) as string[], langs: readCodes(r.langs, 'lang'), prefCountries: readCodes(r.pref_countries, 'country') })

async function activeProfile(env: Env, did: string, now: number) {
  const r = await first<Row>(env.DB, 'SELECT * FROM profiles WHERE did=? AND valid_until>?', did, now)
  return r ? parse(r) : null
}

async function addAlert(env: Env, did: string, kind: string, now: number, ref: string | null = null, n: number | null = null) {
  try { await run(env.DB, 'INSERT INTO alerts(did,kind,ref,n,created_at) VALUES(?,?,?,?,?)', did, kind, ref, n, now) } catch { console.log('alert_failed') }
}

async function notifyMatch(env: Env, did: string, now: number) {
  try {
    if (!pushReady(env)) return
    const p = await first<{ push_estado: string; push_modo: string }>(env.DB, "SELECT push_estado,push_modo FROM profiles WHERE did=? AND valid_until>?", did, now)
    if (p?.push_estado !== 'on') return
    if (p.push_modo === 'grouped') { await run(env.DB, 'UPDATE profiles SET push_pend=push_pend+1 WHERE did=?', did); return }
    await deliverPush(env, did, 'high', now)
  } catch { console.log('notify_failed') }
}

export async function deliverPushDetailed(env: Env, did: string, urgency: PushUrgency, now: number, hint?: PeekInfo): Promise<PushResult[]> {
  const p = await first<{ push_endpoint: string | null }>(env.DB, 'SELECT push_endpoint FROM profiles WHERE did=?', did)
  const devs = await all<{ token: string; env: ApnsEnv; lang: string }>(env.DB, 'SELECT token,env,lang FROM push_apns WHERE did=?', did)
  const out: PushResult[] = []
  if (p?.push_endpoint) {
    const r = await sendPushDetailed(env, p.push_endpoint, urgency)
    out.push(r)
    if (r.result === 'gone') await run(env.DB, 'UPDATE profiles SET push_endpoint=NULL WHERE did=?', did)
  }
  if (devs.length) {
    const info = hint ?? await peekFor(env, did, now)
    for (const d of devs) {
      const r = await sendApns(env, d.token, d.env === 'sandbox' ? 'sandbox' : 'production', pushMessage(info, d.lang), urgency)
      out.push(r)
      if (r.result === 'gone') await run(env.DB, 'DELETE FROM push_apns WHERE did=? AND token=?', did, d.token)
      else if (r.result === 'ok' && r.env && r.env !== d.env) await run(env.DB, 'UPDATE push_apns SET env=? WHERE did=? AND token=?', r.env, did, d.token)
    }
  }
  const left = await first<{ n: number }>(env.DB, "SELECT (SELECT COUNT(*) FROM push_apns WHERE did=?1)+(SELECT COUNT(*) FROM profiles WHERE did=?1 AND push_endpoint IS NOT NULL) n", did)
  if (!left?.n) await run(env.DB, "UPDATE profiles SET push_estado='off',push_pend=0 WHERE did=?", did)
  return out
}

export async function deliverPush(env: Env, did: string, urgency: PushUrgency, now: number, hint?: PeekInfo): Promise<'ok' | 'gone' | 'error' | 'none'> {
  const rs = await deliverPushDetailed(env, did, urgency, now, hint)
  if (!rs.length) return 'none'
  if (rs.some(r => r.result === 'ok')) return 'ok'
  return rs.every(r => r.result === 'gone') ? 'gone' : 'error'
}

export async function digestPass(env: Env, now: number) {
  if (!pushReady(env)) return 0
  let sent = 0
  for (const r of await all<{ did: string }>(env.DB, "SELECT did FROM profiles WHERE push_estado='on' AND push_modo='grouped' AND push_pend>0 AND valid_until>? LIMIT 40", now)) {
    const res = await deliverPush(env, r.did, 'high', now)
    if (res === 'ok') { sent++; await run(env.DB, 'UPDATE profiles SET push_pend=0 WHERE did=?', r.did) }
    else if (res === 'gone' || res === 'none') await run(env.DB, 'UPDATE profiles SET push_pend=0 WHERE did=?', r.did)
  }
  return sent
}

const pair = (a: string, b: string) => (a < b ? [a, b] : [b, a]) as [string, string]

route('GET', '/api/health', async ({ env }) => json({ ok: !!(await first(env.DB, 'SELECT 1 x')) }), 'public')
route('GET', '/api/config', async ({ env }) => json({ contact: env.CONTACT_EMAIL ?? '', vapid: webPushReady(env) ? env.VAPID_PUBLIC : '', apns: apnsReady(env), dev: devMode(env), maxSwipes: num(env.MAX_SWIPES_PER_DAY, 50), consentVersion: CONSENT_VERSION, appview: appview(env) }), 'public')

route('POST', '/api/auth/start', async ({ env, req }) => {
  await limit(env, 'login:' + (await sha256(req.headers.get('cf-connecting-ip') ?? 'local')), 200, 900_000)
  const handle = String((await body(req)).handle ?? '').trim().slice(0, 253).replace(/^@/, '').toLowerCase()
  if (!/^(did:(plc|web):[a-z0-9.:%-]+|([a-z0-9-]+\.)+[a-z][a-z0-9-]*)$/.test(handle)) fail(400, 'bad_handle')
  await limit(env, 'loginh:' + (await sha256(handle)), 10, 900_000)
  try {
    const { url, stateId } = await oauthClient(env).authorize({ target: { type: 'account', identifier: handle as `${string}.${string}` } })
    const secure = isLocal(env) ? '' : ' Secure;'
    return json({ url: url.toString() }, 200, { 'set-cookie': `mutual_state=${await sha256(stateId)}; HttpOnly;${secure} SameSite=Lax; Path=/api/auth; Max-Age=600` })
  } catch (e) {
    console.log('oauth_start_failed', (e as Error).name)
    return fail(502, 'oauth_failed')
  }
}, 'public')

route('GET', '/api/auth/callback', async ({ env, req, url }) => {
  const home = baseUrl(env)
  try {
    const bound = /(?:^|;\s*)mutual_state=([\w-]+)/.exec(req.headers.get('cookie') ?? '')?.[1]
    if (!isLocal(env) && bound !== (await sha256(url.searchParams.get('state') ?? ''))) throw new Error('state')
    const { session } = await oauthClient(env).callback(url.searchParams)
    const did = session.did
    await session.signOut().catch(() => console.log('oauth_revoke_failed'))
    return new Response(null, { status: 302, headers: { location: home + '/', 'set-cookie': await createSession(env, did) } })
  } catch (e) {
    console.log('oauth_callback_failed', (e as Error).name)
    return new Response(null, { status: 302, headers: { location: home + '/?error=oauth_failed' } })
  }
}, 'public')

route('POST', '/api/dev/login', async ({ env, req }) => {
  if (!devMode(env)) fail(404, 'not_found')
  const did = String((await body(req)).did ?? '')
  if (!/^did:dev:[a-z0-9-]{1,30}$/.test(did)) fail(400, 'bad_request')
  return json({ ok: true }, 200, { 'set-cookie': await createSession(env, did) })
}, 'public')

route('POST', '/api/auth/logout', async ({ env, me }) => {
  await run(env.DB, 'DELETE FROM sessions WHERE token_hash=?', me.token_hash)
  return json({ ok: true }, 200, { 'set-cookie': 'mutual_session=; Path=/; Max-Age=0' })
}, 'user')

route('GET', '/api/me', async ({ env, req, now }) => {
  const me = await currentUser(env, req)
  if (!me) return json(null)
  const p = await activeProfile(env, me.did, now)
  return json({
    did: me.did, admin: me.admin, now,
    window: { open: inRenewalWindow(now), daysLeft: daysLeft(now), renewed: !!p && p.valid_until > firstOfMonth(madridParts(now).y, madridParts(now).m, 1) },
    profile: p && { presencial: p.presencial, virtual: p.virtual, hobbies: p.hobbies, country: p.country, prefCountries: p.prefCountries, langs: p.langs, validUntil: p.valid_until, push: p.push_estado === 'on', pushMode: p.push_modo === 'grouped' ? 'grouped' : 'instant', suspended: !!p.suspended, wide: !!p.wide, wideAsked: !!p.wide_asked, showClubs: !!p.show_clubs, mood: moodActive(p.mood, p.mood_at, now) ? p.mood : null, moodAt: moodActive(p.mood, p.mood_at, now) ? p.mood_at : null, city: p.city_name, cityOn: !!p.city, consentVersion: p.consent_version ?? '', suspension: p.suspended ? { reason: p.susp_reason ?? null, at: p.susp_at ?? null } : null }
  })
}, 'public')

route('PUT', '/api/profile', async ({ env, req, me, now }) => {
  const b = await body(req)
  const err = profileError(b)
  if (err) fail(400, err)
  const existing = await activeProfile(env, me.did, now)
  const hobbies = JSON.stringify(b.hobbies)
  const geo = async () => {
    const sets: string[] = []
    const vals: unknown[] = []
    if (b.country !== undefined) { sets.push('country=?'); vals.push(b.country) }
    if (b.prefCountries !== undefined) { sets.push('pref_countries=?'); vals.push(JSON.stringify(b.prefCountries)) }
    if (b.langs !== undefined) { sets.push('langs=?'); vals.push(JSON.stringify(b.langs)) }
    if (sets.length) await run(env.DB, `UPDATE profiles SET ${sets.join(',')} WHERE did=?`, ...vals, me.did)
  }
  if (existing) {
    await run(env.DB, 'UPDATE profiles SET presencial=?,virtual=?,hobbies=? WHERE did=?', +!!b.presencial, +!!b.virtual, hobbies, me.did)
    await geo()
    return ok()
  }
  if (b.adult !== true) fail(400, 'adult_required')
  if (b.consent !== true || b.monthly !== true || b.privacy !== true) fail(400, 'consent_required')
  const banned = await first<{ reason: string }>(env.DB, 'SELECT reason FROM bans WHERE huella=? AND at>?', await hmac(env.HMAC_SECRET, 'ban', me.did, ''), now - BAN_DAYS * DAY)
  if (banned) fail(403, 'suspended')
  await run(env.DB, `INSERT INTO profiles(did,presencial,virtual,hobbies,consent_at,consent_version,adult_at,valid_until,created_at) VALUES(?,?,?,?,?,?,?,?,?)
    ON CONFLICT(did) DO UPDATE SET presencial=excluded.presencial,virtual=excluded.virtual,hobbies=excluded.hobbies,consent_at=excluded.consent_at,consent_version=excluded.consent_version,adult_at=excluded.adult_at,valid_until=excluded.valid_until,created_at=excluded.created_at,country=NULL,pref_countries='[]',langs='[]',city=NULL,city_name=NULL,region=NULL,push_endpoint=NULL,push_estado='off',push_pend=0,push_open_ym=NULL,push_last_ym=NULL`,
    me.did, +!!b.presencial, +!!b.virtual, hobbies, now, CONSENT_VERSION, now, signupValidUntil(now), now)
  await run(env.DB, 'DELETE FROM push_apns WHERE did=?', me.did)
  await geo()
  return ok()
}, 'user')

route('POST', '/api/consent', async ({ env, req, me, now }) => {
  const b = await body(req)
  if (b.accept !== true || b.privacy !== true || b.version !== CONSENT_VERSION) fail(400, 'consent_required')
  const r = await run(env.DB, 'UPDATE profiles SET consent_at=?,consent_version=? WHERE did=?', now, CONSENT_VERSION, me.did)
  if (!(r as any)?.meta?.changes) fail(404, 'not_found')
  return ok()
}, 'user')

route('PUT', '/api/mood', async ({ env, req, me, now }) => {
  const m = (await body(req)).mood
  if (m !== null && !isMood(m)) fail(400, 'bad_request')
  const p = await activeProfile(env, me.did, now)
  if (!p) fail(404, 'not_found')
  await run(env.DB, 'UPDATE profiles SET mood=?,mood_at=? WHERE did=?', m, m === null ? null : now, me.did)
  return ok()
}, 'user')

route('PUT', '/api/wide', async ({ env, req, me, now }) => {
  const on = (await body(req)).on
  if (typeof on !== 'boolean') fail(400, 'bad_request')
  const r = await run(env.DB, 'UPDATE profiles SET wide=?,wide_asked=1,wide_at=? WHERE did=? AND valid_until>?', +on, on ? now : null, me.did, now)
  if (!(r as any)?.meta?.changes) fail(404, 'not_found')
  return ok()
}, 'user')

route('PUT', '/api/show-clubs', async ({ env, req, me, now }) => {
  const on = (await body(req)).on
  if (typeof on !== 'boolean') fail(400, 'bad_request')
  const r = await run(env.DB, 'UPDATE profiles SET show_clubs=? WHERE did=? AND valid_until>?', +on, me.did, now)
  if (!(r as any)?.meta?.changes) fail(404, 'not_found')
  return ok()
}, 'user')

route('POST', '/api/atlas/lookup', async ({ env, me, now }) => {
  const prof = await activeProfile(env, me.did, now)
  if (!prof || prof.suspended) fail(403, 'no_profile')
  await limit(env, 'atlasl:' + me.did, 12, DAY)
  let c
  try { c = await atlasCity(me.did) } catch { return fail(502, 'atlas_unavailable') }
  return json(c ? { found: true, key: c.key, name: c.name } : { found: false })
}, 'user')

route('PUT', '/api/atlas', async ({ env, req, me, now }) => {
  const prof = await activeProfile(env, me.did, now)
  if (!prof || prof.suspended) fail(403, 'no_profile')
  const b = await body(req)
  if (b.on === false) { await run(env.DB, 'UPDATE profiles SET city=NULL,city_name=NULL,region=NULL WHERE did=?', me.did); return ok() }
  if (b.on !== true || typeof b.key !== 'string') fail(400, 'bad_request')
  await limit(env, 'atlasp:' + me.did, 12, DAY)
  let c
  try { c = await atlasCity(me.did) } catch { return fail(502, 'atlas_unavailable') }
  if (!c || c.key !== b.key) fail(409, 'atlas_changed')
  await run(env.DB, 'UPDATE profiles SET city=?,city_name=?,region=? WHERE did=?', c!.key, c!.name, c!.region, me.did)
  return ok()
}, 'user')

route('POST', '/api/renew', async ({ env, me, now }) => {
  const p = await activeProfile(env, me.did, now)
  if (!p) fail(404, 'not_found')
  if (p!.city) {
    try {
      const c = await atlasCity(me.did)
      if (!c) await run(env.DB, 'UPDATE profiles SET city=NULL,city_name=NULL,region=NULL WHERE did=?', me.did)
      else if (c.key !== p!.city) await run(env.DB, 'UPDATE profiles SET city=?,city_name=?,region=? WHERE did=?', c.key, c.name, c.region, me.did)
    } catch { console.log('atlas_recheck_failed') }
  }
  const next = renewValidUntil(now, p!.valid_until)
  if (next !== p!.valid_until) await run(env.DB, 'UPDATE profiles SET valid_until=? WHERE did=?', next, me.did)
  return json({ validUntil: next })
}, 'user')

async function eligible(env: Env, me: Awaited<ReturnType<typeof activeProfile>> & {}, did: string, now: number) {
  const rows = await all<Row>(env.DB,
    `SELECT * FROM profiles WHERE did<>?1 AND suspended=0 AND valid_until>?2 AND ((?3=1 AND presencial=1) OR (?4=1 AND virtual=1)) LIMIT ${SCAN_LIMIT}`,
    did, now, +me.presencial, +me.virtual)
  return rank({ did, hobbies: me.hobbies, langs: me.langs, prefCountries: me.prefCountries, city: me.city, region: me.region }, rows.map(parse), ymKey(madridParts(now)))
}

async function cidTarget(env: Env, prof: NonNullable<Awaited<ReturnType<typeof activeProfile>>>, did: string, now: number, cid: string) {
  for (const c of await eligible(env, prof, did, now)) if ((await hmac(env.HMAC_SECRET, 'cid', did, c.did)).slice(0, 24) === cid) return c.did
  return null
}

async function blockedSets(env: Env, did: string, cands: string[], secret: string) {
  const mine = new Map<string, string>()
  const theirs = new Map<string, string>()
  for (const c of cands) { mine.set(await hmac(secret, 'blk', did, c), c); theirs.set(await hmac(secret, 'blk', c, did), c) }
  const hs = JSON.stringify([...mine.keys(), ...theirs.keys()])
  const found = await all<{ huella: string }>(env.DB, 'SELECT huella FROM blocks WHERE huella IN (SELECT value FROM json_each(?))', hs)
  const out = new Set<string>()
  for (const f of found) { const d = mine.get(f.huella) ?? theirs.get(f.huella); if (d) out.add(d) }
  return out
}

const MAX_GRAPH = 6000
const DECK_MAX = 90
const MAX_VIAS = 20
const MAX_SECOND = 1800
const SECOND_POOL = 30
const SECOND_VIAS = 12
const REST_POOL = 40
function isDid(d: unknown): d is string { return typeof d === 'string' && d.length <= 80 && d.startsWith('did:') }
route('POST', '/api/deck', async ({ env, req, me, now, wait }) => {
  const prof = await activeProfile(env, me.did, now)
  if (!prof || prof.suspended) fail(403, 'no_profile')
  const b = await body(req, 400_000)
  const raw = b.dids
  if (!Array.isArray(raw) || raw.length > MAX_GRAPH) fail(400, 'bad_request')
  const claimed = new Set<string>(raw.filter(isDid))
  const mutualOnly = b.mutual === true
  const nearOnly = b.near === true
  const second = new Map<string, string>()
  if (b.second !== undefined && !mutualOnly) {
    if (!b.second || typeof b.second !== 'object' || Array.isArray(b.second) || Object.keys(b.second).length > MAX_VIAS) fail(400, 'bad_request')
    for (const [via, list] of Object.entries(b.second as Record<string, unknown>)) {
      if (!isDid(via) || !Array.isArray(list)) fail(400, 'bad_request')
      for (const d of list as unknown[]) if (isDid(d) && !second.has(d)) { second.set(d, via); if (second.size > MAX_SECOND) fail(400, 'bad_request') }
    }
  }
  const nf = Number.isInteger(b.nf) && b.nf >= 0 ? b.nf as number : 0
  const followTier = new Set<string>(raw.slice(0, nf).filter(isDid))
  const everyone = await eligible(env, prof!, me.did, now)
  const tier = (d: string) => followTier.has(d) ? 0 : claimed.has(d) ? 1 : 2
  const ranked = everyone.filter(c => claimed.has(c.did) || second.has(c.did)).sort((x, y) => tier(x.did) - tier(y.did))
  const outside = mutualOnly || nearOnly ? [] : everyone.filter(c => !claimed.has(c.did) && !second.has(c.did))
  const likers = new Set<string>()
  if (outside.length) {
    const back = new Map<string, string>()
    for (const c of outside) back.set(await hmac(env.HMAC_SECRET, 'sw', c.did, me.did), c.did)
    const keys = [...back.keys()]
    for (let i = 0; i < keys.length; i += 400) for (const f of await all<{ huella: string }>(env.DB, SWIPES_BY_PAIR, JSON.stringify(keys.slice(i, i + 400).map(k => [back.get(k), k])))) { const d = back.get(f.huella); if (d) likers.add(d) }
  }
  const restCands = outside.filter(c => likers.has(c.did) || (prof!.wide && c.wide))
  const swiped = new Set((await all<{ huella: string }>(env.DB, 'SELECT huella FROM swipes WHERE owner_did=?', me.did)).map(r => r.huella))
  const matched = new Set((await all<{ o: string }>(env.DB, 'SELECT CASE WHEN did_a=?1 THEN did_b ELSE did_a END o FROM matches WHERE did_a=?1 OR did_b=?1', me.did)).map(r => r.o))
  const pool: typeof ranked = []
  const usedVias = new Set<string>()
  let secondN = 0
  for (let i = 0; i < ranked.length && pool.length < DECK_MAX; i += 50) {
    const chunk = ranked.slice(i, i + 50)
    const blocked = await blockedSets(env, me.did, chunk.map(c => c.did), env.HMAC_SECRET)
    for (const c of chunk) {
      if (pool.length >= DECK_MAX) break
      if (matched.has(c.did) || blocked.has(c.did) || swiped.has(await hmac(env.HMAC_SECRET, 'sw', me.did, c.did))) continue
      if (!claimed.has(c.did)) {
        const via = second.get(c.did)!
        if (secondN >= SECOND_POOL || (!usedVias.has(via) && usedVias.size >= SECOND_VIAS)) continue
        usedVias.add(via); secondN++
      }
      pool.push(c)
    }
  }
  const rest: typeof ranked = []
  for (let i = 0; i < restCands.length; i += 50) {
    const chunk = restCands.slice(i, i + 50)
    const blocked = await blockedSets(env, me.did, chunk.map(c => c.did), env.HMAC_SECRET)
    for (const c of chunk) {
      if (matched.has(c.did) || blocked.has(c.did) || swiped.has(await hmac(env.HMAC_SECRET, 'sw', me.did, c.did))) continue
      if (!likers.has(c.did) && rest.filter(r => !likers.has(r.did)).length >= REST_POOL) continue
      rest.push(c)
    }
  }
  if (pool.length + rest.length > DECK_MAX) pool.length = Math.max(0, DECK_MAX - rest.length)
  let verified: Set<string>
  if (devMode(env) || !pool.length) verified = new Set(pool.map(c => c.did))
  else {
    try {
      const direct = pool.filter(c => claimed.has(c.did)).map(c => c.did)
      const viaOf = new Map(pool.filter(c => !claimed.has(c.did)).map(c => [c.did, second.get(c.did)!] as [string, string]))
      verified = await verifyCandidates(me.did, direct, viaOf, fetch, appview(env), mutualOnly)
    } catch (e) { console.log('graph_failed', (e as Error).message.slice(0, 40)); return fail(502, 'graph_unavailable') }
  }
  const out: any[] = []
  for (const c of rest) verified.add(c.did)
  pool.push(...rest)
  if (!devMode(env) && pool.length) {
    try { for (const d of await blockedOnBluesky(me.did, pool.map(c => c.did).filter(d => verified.has(d)), fetch, appview(env))) verified.delete(d) } catch (e) { console.log('graph_failed', (e as Error).message.slice(0, 40)); return fail(502, 'graph_unavailable') }
  }
  for (const c of pool) {
    if (!verified.has(c.did)) continue
    out.push({ cid: (await hmac(env.HMAC_SECRET, 'cid', me.did, c.did)).slice(0, 24), did: c.did, presencial: c.presencial && prof!.presencial, virtual: c.virtual && prof!.virtual, hobbies: c.hobbies, common: sharedHobbies(prof!.hobbies, c.hobbies), langs: c.langs, langCommon: sharedLangs(prof!.langs, c.langs) })
  }
  return json({ cards: out })
})
const MAX_PICKS_MONTH = 300
const cleanDids = (raw: unknown, self: string, max: number) => {
  if (!Array.isArray(raw) || raw.length > max) fail(400, 'bad_request')
  return [...new Set((raw as unknown[]).filter((d): d is string => typeof d === 'string' && d.length <= 80 && d.startsWith('did:') && d !== self))]
}
route('POST', '/api/like', async ({ env, req, me, now, wait }) => {
  const prof = await activeProfile(env, me.did, now)
  if (!prof || prof.suspended) fail(403, 'no_profile')
  const dids = cleanDids((await body(req, 20_000)).dids, me.did, 100)
  if (!dids.length) return json({ matches: [], saved: 0 })
  const live = new Set((await all<{ did: string }>(env.DB, 'SELECT did FROM profiles WHERE suspended=0 AND valid_until>? AND did IN (SELECT value FROM json_each(?))', now, JSON.stringify(dids))).map(r => r.did))
  const blocked = await blockedSets(env, me.did, dids, env.HMAC_SECRET)
  let cands = dids.filter(x => live.has(x) && !blocked.has(x))
  if (cands.length && !devMode(env)) {
    try { const ok = await relatedDids(me.did, cands, fetch, appview(env), 'following', true); cands = cands.filter(d => ok.has(d)) } catch (e) { console.log('graph_failed', (e as Error).message.slice(0, 40)); return fail(502, 'graph_unavailable') }
  }
  const mine = new Map<string, string>()
  const back = new Map<string, string>()
  for (const d of cands) { mine.set(d, await hmac(env.HMAC_SECRET, 'sw', me.did, d)); back.set(await hmac(env.HMAC_SECRET, 'sw', d, me.did), d) }
  const have = new Set((await all<{ huella: string }>(env.DB, 'SELECT huella FROM swipes WHERE owner_did=? AND huella IN (SELECT value FROM json_each(?))', me.did, JSON.stringify([...mine.values()]))).map(r => r.huella))
  const fresh = [...mine.entries()].filter(([, h]) => !have.has(h))
  const key = `pk:${me.did}:${ymKey(madridParts(now))}`
  const used = await first<{ count: number }>(env.DB, 'SELECT count FROM rate_limits WHERE key=?', key)
  if ((used?.count ?? 0) + fresh.length > MAX_PICKS_MONTH) fail(429, 'pick_limit')
  if (fresh.length) {
    await env.DB.batch([...fresh.map(([, h]) => stmt(env.DB, 'INSERT OR IGNORE INTO swipes VALUES(?,?)', me.did, h)), stmt(env.DB, 'INSERT INTO rate_limits(key,count,expires_at) VALUES(?,?,?) ON CONFLICT(key) DO UPDATE SET count=count+excluded.count', key, fresh.length, now + 40 * DAY)])
  }
  const found = await all<{ huella: string }>(env.DB, SWIPES_BY_PAIR, JSON.stringify([...back.entries()].map(([k, d]) => [d, k])))
  const matches: string[] = []
  for (const f of found) {
    const target = back.get(f.huella)
    if (!target) continue
    const t = await activeProfile(env, target, now)
    if (!t || t.suspended || !compatible(prof!, t)) continue
    const [a, c] = pair(me.did, target)
    const r = await run(env.DB, 'INSERT OR IGNORE INTO matches VALUES(?,?,?)', a, c, now)
    if ((r as any)?.meta?.changes === 0) continue
    matches.push(target)
    wait(Promise.all([addAlert(env, target, 'match', now, me.did), addAlert(env, me.did, 'match', now, target)]))
    wait(notifyMatch(env, target, now))
  }
  return json({ matches, saved: fresh.length })
})
route('DELETE', '/api/like', async ({ env, req, me }) => {
  const did = cleanDids([(await body(req)).did], me.did, 1)[0]
  if (!did) fail(400, 'bad_request')
  await run(env.DB, 'DELETE FROM swipes WHERE owner_did=? AND huella=?', me.did, await hmac(env.HMAC_SECRET, 'sw', me.did, did!))
  return ok()
})

route('POST', '/api/swipe', async ({ env, req, me, now, wait }) => {
  const b = await body(req)
  const cid = String(b.cid ?? '')
  if (!/^[\w-]{24}$/.test(cid)) fail(400, 'bad_request')
  const prof = await activeProfile(env, me.did, now)
  if (!prof || prof.suspended) fail(403, 'no_profile')
  const target = await cidTarget(env, prof!, me.did, now, cid)
  if (!target) fail(404, 'not_found')
  if ((await blockedSets(env, me.did, [target!], env.HMAC_SECRET)).size) fail(404, 'not_found')
  const mine = await hmac(env.HMAC_SECRET, 'sw', me.did, target!)
  if (await first(env.DB, 'SELECT 1 x FROM swipes WHERE owner_did=? AND huella=?', me.did, mine)) return json({ match: false })
  const [a, c] = pair(me.did, target!)
  if (await first(env.DB, 'SELECT 1 x FROM matches WHERE did_a=? AND did_b=?', a, c)) return json({ match: false })
  const day = madridParts(now)
  const cap = num(env.MAX_SWIPES_PER_DAY, 50)
  if ((await count(env, `sw:${me.did}:${ymKey(day)}-${day.d}`, now + 2 * DAY)) > cap) fail(429, 'daily_limit')
  await run(env.DB, 'INSERT OR IGNORE INTO swipes VALUES(?,?)', me.did, mine)
  const back = await first(env.DB, 'SELECT 1 x FROM swipes WHERE owner_did=? AND huella=?', target, await hmac(env.HMAC_SECRET, 'sw', target!, me.did))
  if (!back) return json({ match: false })
  await run(env.DB, 'INSERT OR IGNORE INTO matches VALUES(?,?,?)', a, c, now)
  wait(Promise.all([addAlert(env, target!, 'match', now, me.did), addAlert(env, me.did, 'match', now, target!)]))
  wait(notifyMatch(env, target!, now))
  return json({ match: true, did: target })
})

route('GET', '/api/alerts', async ({ env, me }) => {
  const rows = await all<any>(env.DB, 'SELECT id,kind,ref,n,created_at at,read_at FROM alerts WHERE did=? ORDER BY created_at DESC,id DESC LIMIT 50', me.did)
  if (rows.some(r => r.kind === 'report')) {
    const open = new Set((await all<{ id: string }>(env.DB, "SELECT id FROM reports WHERE status='open'")).map(x => x.id))
    for (const r of rows) if (r.kind === 'report' && (r.ref ? !open.has(r.ref) : !open.size)) { r.kind = 'reportdone'; r.ref = null }
  }
  return json(rows.map(r => ({ id: r.id, kind: r.kind, ref: r.ref, n: r.n, at: r.at, read: r.read_at !== null })))
}, 'user')
route('GET', '/api/alerts/count', async ({ env, me }) => json({ unread: (await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM alerts WHERE did=? AND read_at IS NULL', me.did))?.n ?? 0 }), 'user')
route('POST', '/api/alerts/read', async ({ env, me, now }) => { await run(env.DB, 'UPDATE alerts SET read_at=? WHERE did=? AND read_at IS NULL', now, me.did); return ok() }, 'user')

route('GET', '/api/matches', async ({ env, me, now, wait }) => {
  const rows = await all<{ o: string; created_at: number }>(env.DB, 'SELECT CASE WHEN did_a=?1 THEN did_b ELSE did_a END o, created_at FROM matches WHERE did_a=?1 OR did_b=?1 ORDER BY created_at DESC', me.did)
  const mine = await first<{ presencial: number; virtual: number; hobbies: string; langs: string }>(env.DB, 'SELECT presencial,virtual,hobbies,langs FROM profiles WHERE did=?', me.did)
  const modes = new Map<string, { presencial: number; virtual: number; hobbies: string; langs: string; mood: string | null; mood_at: number | null }>()
  if (rows.length) for (const r of await all<{ did: string; presencial: number; virtual: number; hobbies: string; langs: string; mood: string | null; mood_at: number | null }>(env.DB, 'SELECT did,presencial,virtual,hobbies,langs,mood,mood_at FROM profiles WHERE did IN (SELECT value FROM json_each(?))', JSON.stringify(rows.map(r => r.o)))) modes.set(r.did, r)
  const myH: string[] = mine ? JSON.parse(mine.hobbies) : []
  const myL = readCodes(mine?.langs, 'lang')
  const cr = await all<{ did: string; other: string }>(env.DB, 'SELECT did,other FROM crush WHERE did=?1 OR other=?1', me.did)
  const myCrush = cr.find(x => x.did === me.did)?.other ?? null
  const crushedBy = new Set(cr.filter(x => x.other === me.did).map(x => x.did))
  const pk = new Map<string, { out: number; in: number; fresh: boolean }>()
  for (const r of await all<{ did: string; other: string; at: number; seen_at: number | null }>(env.DB, 'SELECT did,other,at,seen_at FROM pokes WHERE (did=?1 OR other=?1) AND at>?2', me.did, now - POKE_TTL)) {
    const o = r.did === me.did ? r.other : r.did
    const e = pk.get(o) ?? { out: 0, in: 0, fresh: false }
    if (r.did === me.did) e.out = r.at; else { e.in = r.at; e.fresh = r.seen_at === null }
    pk.set(o, e)
  }
  const acts = new Map<string, string[]>()
  for (const r of await all<{ did: string; other: string; acts: string }>(env.DB, 'SELECT did,other,acts FROM match_acts WHERE did=?1 OR other=?1', me.did)) acts.set(r.did + '>' + r.other, JSON.parse(r.acts))
  const memberOf = new Map<string, { id: string; name: string }[]>()
  if (rows.length) for (const r of await all<{ did: string; id: string; name: string }>(env.DB, "SELECT m.did did, c.id id, c.name name FROM club_members m JOIN clubs c ON c.id=m.club_id JOIN profiles p ON p.did=m.did WHERE c.status='active' AND p.show_clubs=1 AND m.did IN (SELECT value FROM json_each(?1)) AND (c.open=1 OR EXISTS (SELECT 1 FROM club_members x WHERE x.club_id=c.id AND x.did=?2)) ORDER BY c.name", JSON.stringify(rows.map(r => r.o)), me.did)) memberOf.set(r.did, [...(memberOf.get(r.did) ?? []), { id: r.id, name: r.name }].slice(0, 6))
  return json(rows.map(r => { const o = modes.get(r.o); const oh: string[] = o ? JSON.parse(o.hobbies) : []; const q = pk.get(r.o); return { pokeOut: q?.out ?? 0, pokeIn: q?.in ?? 0, pokeFresh: !!q?.fresh, pokeCan: !q || q.out <= now - POKE_GAP || q.in > q.out, crush: myCrush === r.o, crushMutual: myCrush === r.o && crushedBy.has(r.o), acts: acts.get(r.o + '>' + me.did) ?? [], myActs: acts.get(me.did + '>' + r.o) ?? [], hobbies: oh, mood: o && moodActive(o.mood, o.mood_at, now) ? o.mood : null, moodAt: o && moodActive(o.mood, o.mood_at, now) ? o.mood_at : 0, common: sharedHobbies(myH, oh), langs: readCodes(o?.langs, 'lang'), langCommon: sharedLangs(myL, readCodes(o?.langs, 'lang')), clubs: memberOf.get(r.o) ?? [], did: r.o, at: r.created_at, presencial: !!(o?.presencial && mine?.presencial), virtual: !!(o?.virtual && mine?.virtual) } }).sort((x, y) => +y.crushMutual - +x.crushMutual))
})

async function requireMatch(env: Env, me: string, other: unknown) {
  if (typeof other !== 'string') fail(400, 'bad_request')
  const [a, c] = pair(me, other as string)
  if (!(await first(env.DB, 'SELECT 1 x FROM matches WHERE did_a=? AND did_b=?', a, c))) fail(404, 'not_found')
  return other as string
}

const pchDeps: PchDeps = { addAlert: (env, did, kind, now, ref = null) => addAlert(env, did, kind, now, ref), notify: notifyMatch, isMatch: async (env, a, b) => { const [x, y] = pair(a, b); return !!(await first(env.DB, 'SELECT 1 x FROM matches WHERE did_a=? AND did_b=?', x, y)) } }
pchRoutes(route, pchDeps)
tpRoutes(route, pchDeps)

route('DELETE', '/api/match', async ({ env, req, me }) => {
  const other = await requireMatch(env, me.did, (await body(req)).did)
  const [a, c] = pair(me.did, other)
  await env.DB.batch([stmt(env.DB, 'DELETE FROM matches WHERE did_a=? AND did_b=?', a, c), stmt(env.DB, 'DELETE FROM crush WHERE (did=?1 AND other=?2) OR (did=?2 AND other=?1)', me.did, other), stmt(env.DB, 'DELETE FROM match_acts WHERE (did=?1 AND other=?2) OR (did=?2 AND other=?1)', me.did, other),
    stmt(env.DB, 'DELETE FROM pokes WHERE (did=?1 AND other=?2) OR (did=?2 AND other=?1)', me.did, other)])
  return ok()
})

route('POST', '/api/poke', async ({ env, req, me, now, wait }) => {
  const other = await requireMatch(env, me.did, (await body(req)).did)
  const prev = await first<{ at: number }>(env.DB, 'SELECT at FROM pokes WHERE did=? AND other=?', me.did, other)
  const back = await first<{ at: number }>(env.DB, 'SELECT at FROM pokes WHERE did=? AND other=? AND at>?', other, me.did, now - POKE_TTL)
  if (prev && prev.at > now - POKE_GAP && !(back && back.at > prev.at)) fail(429, 'poke_limit')
  await limit(env, 'poke:' + me.did, POKES_PER_DAY, DAY)
  await run(env.DB, 'INSERT INTO pokes(did,other,at,seen_at) VALUES(?,?,?,NULL) ON CONFLICT(did,other) DO UPDATE SET at=excluded.at,seen_at=NULL', me.did, other, now)
  await addAlert(env, other, 'poke', now, me.did)
  wait(notifyMatch(env, other, now))
  return ok()
})

route('POST', '/api/poke/seen', async ({ env, me, now }) => { await run(env.DB, 'UPDATE pokes SET seen_at=? WHERE other=? AND seen_at IS NULL', now, me.did); return ok() })

route('PUT', '/api/crush', async ({ env, req, me, now }) => {
  const other = await requireMatch(env, me.did, (await body(req)).did)
  await limit(env, 'crush:' + me.did, 40, DAY)
  const prev = await first<{ other: string }>(env.DB, 'SELECT other FROM crush WHERE did=?', me.did)
  if (prev && prev.other !== other) fail(409, 'crush_exists')
  await run(env.DB, 'INSERT INTO crush(did,other,updated_at) VALUES(?,?,?) ON CONFLICT(did) DO UPDATE SET other=excluded.other,updated_at=excluded.updated_at', me.did, other, now)
  const mutual = !!(await first(env.DB, 'SELECT 1 x FROM crush WHERE did=? AND other=?', other, me.did))
  if (mutual && prev?.other !== other) await Promise.all([addAlert(env, other, 'crush', now, me.did), addAlert(env, me.did, 'crush', now, other)])
  return json({ mutual })
})

route('DELETE', '/api/crush', async ({ env, me }) => { await run(env.DB, 'DELETE FROM crush WHERE did=?', me.did); return ok() })

route('PUT', '/api/match/acts', async ({ env, req, me, now }) => {
  const b = await body(req)
  const other = await requireMatch(env, me.did, b.did)
  if (!Array.isArray(b.acts) || b.acts.length > 2 || new Set(b.acts).size !== b.acts.length || !b.acts.every((x: unknown) => typeof x === 'string' && HOBBY_IDS.includes(x))) fail(400, 'bad_request')
  await limit(env, 'acts:' + me.did, 40, DAY)
  if (!b.acts.length) { await run(env.DB, 'DELETE FROM match_acts WHERE did=? AND other=?', me.did, other); return ok() }
  const prev = await first<{ acts: string }>(env.DB, 'SELECT acts FROM match_acts WHERE did=? AND other=?', me.did, other)
  const next = JSON.stringify(b.acts)
  await run(env.DB, 'INSERT INTO match_acts(did,other,acts,updated_at) VALUES(?,?,?,?) ON CONFLICT(did,other) DO UPDATE SET acts=excluded.acts,updated_at=excluded.updated_at', me.did, other, next, now)
  if (prev?.acts !== next) await addAlert(env, other, 'acts', now, me.did)
  return ok()
})

route('POST', '/api/block', async ({ env, req, me, now }) => {
  const b = await body(req)
  let other: string
  if (b.cid !== undefined) {
    if (typeof b.cid !== 'string' || !/^[\w-]{24}$/.test(b.cid)) fail(400, 'bad_request')
    const prof = await activeProfile(env, me.did, now)
    if (!prof || prof.suspended) fail(403, 'no_profile')
    await limit(env, 'blockc:' + me.did, 60, DAY)
    const t = await cidTarget(env, prof!, me.did, now, b.cid)
    if (!t) fail(404, 'not_found')
    other = t!
  } else {
    if (!isDid(b.did) || b.did === me.did) fail(400, 'bad_request')
    const prof = await activeProfile(env, me.did, now)
    if (!prof || prof.suspended) fail(403, 'no_profile')
    await limit(env, 'blockd:' + me.did, 60, DAY)
    other = b.did
  }
  const [a, c] = pair(me.did, other)
  await env.DB.batch([
    stmt(env.DB, 'INSERT OR IGNORE INTO blocks VALUES(?,?)', me.did, await hmac(env.HMAC_SECRET, 'blk', me.did, other)),
    stmt(env.DB, 'DELETE FROM matches WHERE did_a=? AND did_b=?', a, c),
    ...pchBlock(env, me.did, other),
    ...tpBlock(env, me.did, other),
    stmt(env.DB, 'DELETE FROM match_acts WHERE (did=?1 AND other=?2) OR (did=?2 AND other=?1)', me.did, other),
    stmt(env.DB, 'DELETE FROM pokes WHERE (did=?1 AND other=?2) OR (did=?2 AND other=?1)', me.did, other),
    stmt(env.DB, 'DELETE FROM crush WHERE (did=?1 AND other=?2) OR (did=?2 AND other=?1)', me.did, other),
    stmt(env.DB, 'DELETE FROM swipes WHERE (owner_did=? AND huella=?) OR (owner_did=? AND huella=?)', me.did, await hmac(env.HMAC_SECRET, 'sw', me.did, other), other, await hmac(env.HMAC_SECRET, 'sw', other, me.did))
  ])
  return ok()
})

route('POST', '/api/report', async ({ env, req, me, now }) => {
  const b = await body(req)
  if (!isDid(b.did) || b.did === me.did) fail(400, 'bad_request')
  const other: string = b.did
  if (!REASONS.includes(b.reason)) fail(400, 'bad_request')
  let detail: string | null = null
  if (b.reason === 'otro') {
    detail = typeof b.detail === 'string' ? b.detail.replace(/\s+/g, ' ').trim() : ''
    if (detail.length < 3 || detail.length > 500) fail(400, 'bad_detail')
  }
  await limit(env, 'report:' + me.did, 20, DAY)
  const rid = randomId(8)
  await run(env.DB, 'INSERT INTO reports(id,reported_did,reason,detail,created_at,reporter_did) VALUES(?,?,?,?,?,?)', rid, other, b.reason, detail, now, me.did)
  await notifyAdmins(env, now, 'report', rid)
  return ok()
})

const rejectOffensive = (text: unknown) => { if (offensive(text)) fail(400, 'offensive') }

async function notifyAdmins(env: Env, now: number, kind: 'report' = 'report', ref: string | null = null) {
  const adm = await adminDids(env)
  for (const did of adm) await addAlert(env, did, kind, now, ref)
  try {
    if (!pushReady(env)) return
    for (const did of adm) {
      const p = await first<{ push_estado: string }>(env.DB, 'SELECT push_estado FROM profiles WHERE did=?', did)
      if (p?.push_estado === 'on') await deliverPush(env, did, 'high', now)
    }
  } catch { console.log('notify_admins_failed') }
}

async function peekFor(env: Env, did: string, now: number): Promise<PeekInfo> {
  const rp = await first<{ push_renew_at: number | null; valid_until: number }>(env.DB, 'SELECT push_renew_at,valid_until FROM profiles WHERE did=?', did)
  const rk = rp ? renewPush(now, rp.push_renew_at, rp.valid_until) : null
  if (rk) return { kind: 'renew', last: rk === 'last' }
  const pn = await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM pokes WHERE other=? AND seen_at IS NULL AND at>?', did, now - POKE_TTL)
  if ((pn?.n ?? 0) > 0) return { kind: 'poke' }
  const acc = await first<{ kind: string; ref: string | null }>(env.DB, "SELECT kind,ref FROM alerts WHERE did=? AND kind IN ('pchyes','tpyes') AND read_at IS NULL AND ref IS NOT NULL AND created_at>? ORDER BY created_at DESC LIMIT 1", did, now - 10 * 60_000)
  if (acc?.ref && /^[A-Za-z0-9_-]{1,64}$/.test(acc.ref)) return { kind: 'acc', url: (acc.kind === 'tpyes' ? '/#/topo/' : '/#/parchis/') + acc.ref }
  if (await pchPeek(env, did)) return { kind: 'pch' }
  if (await tpPeek(env, did)) return { kind: 'tp' }
  if (!(await adminDids(env)).includes(did)) return {}
  const r = await first<{ n: number }>(env.DB, "SELECT COUNT(*) n FROM reports WHERE status='open' AND created_at>?", now - 30 * 60_000)
  if ((r?.n ?? 0) > 0) return { kind: 'report' }
  return {}
}

route('GET', '/api/push/peek', async ({ env, me, now }) => json(await peekFor(env, me.did, now)), 'user')

route('PUT', '/api/push', async ({ env, req, me, now }) => {
  if (!webPushReady(env)) fail(409, 'push_unavailable')
  const endpoint = (await body(req)).endpoint
  if (!validEndpoint(endpoint)) fail(400, 'bad_request')
  if (!(await activeProfile(env, me.did, now))) fail(404, 'not_found')
  await run(env.DB, "UPDATE profiles SET push_endpoint=?,push_estado='on' WHERE did=?", endpoint, me.did)
  return ok()
})
route('PUT', '/api/push/mode', async ({ env, req, me, now }) => {
  const mode = (await body(req)).mode
  if (mode !== 'instant' && mode !== 'grouped') fail(400, 'bad_request')
  if (!(await activeProfile(env, me.did, now))) fail(404, 'not_found')
  await run(env.DB, 'UPDATE profiles SET push_modo=?,push_pend=0 WHERE did=?', mode, me.did)
  return ok()
})
route('PUT', '/api/push/apns', async ({ env, req, me, now }) => {
  if (!apnsReady(env)) fail(409, 'push_unavailable')
  const b = await body(req)
  if (!validApnsToken(b.token)) fail(400, 'bad_request')
  const apnsEnv: ApnsEnv = b.env === 'sandbox' ? 'sandbox' : 'production'
  if (!(await activeProfile(env, me.did, now))) fail(404, 'not_found')
  const token = b.token.toLowerCase()
  await env.DB.batch([
    stmt(env.DB, 'DELETE FROM push_apns WHERE token=? AND did<>?', token, me.did),
    stmt(env.DB, 'INSERT INTO push_apns(did,token,env,lang,updated) VALUES(?,?,?,?,?) ON CONFLICT(did,token) DO UPDATE SET env=excluded.env,lang=excluded.lang,updated=excluded.updated', me.did, token, apnsEnv, pushLang(b.lang), now),
    stmt(env.DB, 'DELETE FROM push_apns WHERE did=?1 AND token NOT IN (SELECT token FROM push_apns WHERE did=?1 ORDER BY updated DESC LIMIT 5)', me.did),
    stmt(env.DB, "UPDATE profiles SET push_estado='on' WHERE did=?", me.did)
  ])
  return ok()
})
route('DELETE', '/api/push/apns', async ({ env, req, me }) => {
  const t = (await body(req)).token
  if (validApnsToken(t)) await run(env.DB, 'DELETE FROM push_apns WHERE did=? AND token=?', me.did, t.toLowerCase())
  await run(env.DB, "UPDATE profiles SET push_estado='off',push_pend=0 WHERE did=? AND push_endpoint IS NULL AND NOT EXISTS (SELECT 1 FROM push_apns WHERE did=?1)", me.did)
  return ok()
}, 'user')
route('POST', '/api/push/test', async ({ env, me, now }) => {
  if (!pushReady(env)) fail(409, 'push_unavailable')
  await limit(env, 'pt:' + me.did, 5, DAY)
  const p = await first<{ push_estado: string }>(env.DB, 'SELECT push_estado FROM profiles WHERE did=? AND valid_until>?', me.did, now)
  if (p?.push_estado !== 'on') return fail(404, 'not_found')
  const rs = await deliverPushDetailed(env, me.did, 'high', now)
  if (!rs.length) return fail(404, 'not_found')
  const r = rs.find(x => x.result === 'ok') ?? rs[0]!
  return json({ result: r.result, status: r.status, service: r.service })
})
route('DELETE', '/api/push', async ({ env, me }) => {
  await env.DB.batch([
    stmt(env.DB, "UPDATE profiles SET push_endpoint=NULL,push_estado='off',push_pend=0 WHERE did=?", me.did),
    stmt(env.DB, 'DELETE FROM push_apns WHERE did=?', me.did)
  ])
  return ok()
}, 'user')

route('GET', '/api/export', async ({ env, me, now }) => {
  const p = await first<any>(env.DB, 'SELECT presencial,virtual,hobbies,mood,mood_at,country,pref_countries,langs,city,city_name,region,wide,show_clubs,consent_at,consent_version,adult_at,valid_until,push_estado,push_modo,suspended,susp_reason,susp_at,created_at FROM profiles WHERE did=?', me.did)
  const m = await all(env.DB, 'SELECT CASE WHEN did_a=?1 THEN did_b ELSE did_a END did, created_at FROM matches WHERE did_a=?1 OR did_b=?1', me.did)
  const pk = await all(env.DB, 'SELECT CASE WHEN did=?1 THEN \'sent\' ELSE \'received\' END direction, CASE WHEN did=?1 THEN other ELSE did END with_did, at FROM pokes WHERE did=?1 OR other=?1', me.did)
  const [s, bl] = [await first<any>(env.DB, 'SELECT COUNT(*) n FROM swipes WHERE owner_did=?', me.did), await first<any>(env.DB, 'SELECT COUNT(*) n FROM blocks WHERE owner_did=?', me.did)]
  const ex = {
    crush: await first(env.DB, 'SELECT other with_did, updated_at FROM crush WHERE did=?', me.did),
    activities: await all(env.DB, 'SELECT other with_did, acts, updated_at FROM match_acts WHERE did=?', me.did),
    alerts: await all(env.DB, 'SELECT kind, ref, n, created_at, read_at FROM alerts WHERE did=?', me.did),
    clubs: await all(env.DB, 'SELECT c.id, c.name, m.role, m.joined_at, m.invited_by FROM club_members m JOIN clubs c ON c.id=m.club_id WHERE m.did=?', me.did),
    clubRequests: await all(env.DB, 'SELECT club_id, invited_by, created_at FROM club_requests WHERE did=?', me.did),
    clubInvitations: await all(env.DB, 'SELECT club_id, invited_by, created_at FROM club_invitations WHERE did=?', me.did),
    clubProposals: await all(env.DB, 'SELECT club_id, title, day, created_at FROM club_props WHERE did=?', me.did),
    reportsMade: await all(env.DB, 'SELECT reason, created_at, status, outcome FROM reports WHERE reporter_did=?', me.did),
    pushDevices: await all(env.DB, 'SELECT env, lang, updated FROM push_apns WHERE did=?', me.did)
  }
  return json({ ...ex, exportedAt: now, did: me.did, profile: p && { ...p, hobbies: JSON.parse(p.hobbies), pref_countries: readCodes(p.pref_countries, 'country'), langs: readCodes(p.langs, 'lang') }, matches: m, pokes: pk, rightSwipes: s.n, blocks: bl.n, note: 'Swipes y bloqueos se guardan como huellas HMAC y no se pueden listar en claro.' })
}, 'user')

interface ClubRow { susp_reason?: string | null; susp_at?: number | null; id: string; name: string; hobby: string; mode: string; city: string | null; mascot: string; mod_did: string; convo_id: string | null; status: string; created_at: number; open: number; pin?: string | null }
const clubView = (c: ClubRow) => ({ id: c.id, name: c.name, hobby: c.hobby, mode: c.mode, city: c.city, mascot: c.mascot, mod: c.mod_did, convoId: c.convo_id, status: c.status, createdAt: c.created_at, open: !!c.open, pin: c.pin ?? '', suspension: c.status === 'suspended' ? { reason: c.susp_reason ?? null, at: c.susp_at ?? null } : null })

async function clubOf(env: Env, id: string) {
  const c = await first<ClubRow>(env.DB, "SELECT * FROM clubs WHERE id=? AND status!='closed'", id)
  if (!c) fail(404, 'not_found')
  return c!
}
async function clubRole(env: Env, id: string, did: string) {
  return (await first<{ role: string }>(env.DB, 'SELECT role FROM club_members WHERE club_id=? AND did=?', id, did))?.role ?? null
}
async function clubMember(env: Env, id: string, did: string) {
  const c = await clubOf(env, id)
  const role = await clubRole(env, id, did)
  if (!role) fail(404, 'not_found')
  return { c, role: role!, mod: c.mod_did === did }
}
async function clubMod(env: Env, id: string, did: string) {
  const m = await clubMember(env, id, did)
  if (!m.mod) fail(403, 'not_moderator')
  return m
}
async function clubAlertAll(env: Env, id: string, kind: string, now: number, ref: string, skip: string | null = null) {
  for (const r of await all<{ did: string }>(env.DB, 'SELECT did FROM club_members WHERE club_id=?', id)) if (r.did !== skip) { await addAlert(env, r.did, kind, now, ref); await notifyMatch(env, r.did, now) }
}
async function clubClose(env: Env, id: string, now: number, name: string, skip: string | null = null) {
  await clubAlertAll(env, id, 'clubclosed', now, name, skip)
  await env.DB.batch([
    stmt(env.DB, 'DELETE FROM club_rsvps WHERE prop_id IN (SELECT id FROM club_props WHERE club_id=?)', id),
    stmt(env.DB, 'DELETE FROM club_props WHERE club_id=?', id), stmt(env.DB, 'DELETE FROM club_members WHERE club_id=?', id),
    stmt(env.DB, 'DELETE FROM club_requests WHERE club_id=?', id), stmt(env.DB, 'DELETE FROM club_invites WHERE club_id=?', id),
    stmt(env.DB, 'DELETE FROM club_kicks WHERE club_id=?', id), stmt(env.DB, 'DELETE FROM club_succession WHERE club_id=?', id),
    stmt(env.DB, 'DELETE FROM club_declined WHERE club_id=?', id), stmt(env.DB, 'DELETE FROM club_invitations WHERE club_id=?', id),
    stmt(env.DB, 'DELETE FROM clubs WHERE id=?', id)
  ])
}
async function clubRemoveMember(env: Env, id: string, did: string) {
  await env.DB.batch([
    stmt(env.DB, 'DELETE FROM club_members WHERE club_id=? AND did=?', id, did),
    stmt(env.DB, 'DELETE FROM club_rsvps WHERE did=? AND prop_id IN (SELECT id FROM club_props WHERE club_id=?)', did, id),
    stmt(env.DB, 'DELETE FROM club_invites WHERE club_id=? AND created_by=?', id, did)
  ])
}

const OPEN_TOP = 5
const normText = (x: unknown) => String(x ?? '').normalize('NFD').replace(/\p{M}/gu, '').toLowerCase().trim()
async function rankedOpenClubs(env: Env, did: string) {
  const rows = await all<ClubRow & { n: number; mut: number; ml: string | null }>(env.DB, "SELECT c.*, (SELECT COUNT(*) FROM club_members x WHERE x.club_id=c.id) n, (SELECT COUNT(*) FROM club_members x JOIN profiles q ON q.did=x.did AND q.show_clubs=1 WHERE x.club_id=c.id AND x.did IN (SELECT CASE WHEN did_a=?1 THEN did_b ELSE did_a END FROM matches WHERE did_a=?1 OR did_b=?1)) mut, (SELECT langs FROM profiles WHERE did=c.mod_did) ml FROM clubs c WHERE c.open=1 AND c.status='active' AND NOT EXISTS (SELECT 1 FROM club_members m WHERE m.club_id=c.id AND m.did=?1) AND NOT EXISTS (SELECT 1 FROM club_declined d WHERE d.club_id=c.id AND d.did=?1) AND NOT EXISTS (SELECT 1 FROM club_kicks k WHERE k.club_id=c.id AND k.did=?1) AND (SELECT COUNT(*) FROM club_members x WHERE x.club_id=c.id)<?2", did, CLUB_MAX_MEMBERS)
  const mine = await first<{ city_name: string | null; region: string | null; langs: string }>(env.DB, 'SELECT city_name,region,langs FROM profiles WHERE did=?', did)
  const myCity = normText(mine?.city_name), myRegion = normText(mine?.region), myLangs = new Set(readCodes(mine?.langs, 'lang'))
  const score = (c: ClubRow & { mut: number; ml: string | null }) => {
    const city = c.mode === 'presencial' ? normText(c.city) : ''
    const near = city && myCity && city === myCity ? 2 : city && myRegion && city === myRegion ? 1 : 0
    const lang = readCodes(c.ml, 'lang').some(l => myLangs.has(l)) ? 1 : 0
    return [Math.min(c.mut, 99), near, lang, c.created_at] as const
  }
  return rows.map(c => ({ c, k: score(c) })).sort((x, y) => y.k[0] - x.k[0] || y.k[1] - x.k[1] || y.k[2] - x.k[2] || y.k[3] - x.k[3]).map(x => x.c)
}
route('GET', '/api/clubs/open', async ({ env, me, url }) => {
  const q = normText(url.searchParams.get('q')).slice(0, 60)
  const hs = new Set(String(url.searchParams.get('h') ?? '').split(',').filter(x => HOBBY_IDS.includes(x)).slice(0, 20))
  const off = Math.max(0, Math.min(1000, Number(url.searchParams.get('offset')) || 0))
  let l = await rankedOpenClubs(env, me.did)
  if (q) l = l.filter(c => normText(c.name).includes(q) || normText(c.city).includes(q) || hs.has(c.hobby))
  return json({ clubs: l.slice(off, off + 20).map(c => ({ ...clubView(c), members: c.n, mutuals: c.mut })), total: l.length })
})

const FEATURED_CLUB = 'juega con mutuals'
route('GET', '/api/clubs/featured', async ({ env, me }) => {
  const admins = await adminDids(env)
  if (!admins.length) return json({ club: null })
  const rows = await all<ClubRow & { n: number }>(env.DB, "SELECT c.*, (SELECT COUNT(*) FROM club_members x WHERE x.club_id=c.id) n FROM clubs c WHERE c.open=1 AND c.status='active' AND c.mod_did IN (SELECT value FROM json_each(?1)) ORDER BY c.created_at", JSON.stringify(admins))
  const c = rows.find(r => normText(r.name) === FEATURED_CLUB)
  if (!c) return json({ club: null })
  const mem = await first<{ x: number }>(env.DB, 'SELECT 1 x FROM club_members WHERE club_id=? AND did=?', c.id, me.did)
  const out = await first<{ x: number }>(env.DB, 'SELECT 1 x FROM club_kicks WHERE club_id=? AND did=?', c.id, me.did)
  return json({ club: { ...clubView(c), members: c.n }, member: !!mem, available: !mem && !out && c.n < CLUB_MAX_MEMBERS })
})

route('GET', '/api/clubs', async ({ env, me, now }) => {
  const clubs = await all<ClubRow & { role: string; joined: number; n: number; pend: number; lastp: number | null }>(env.DB, "SELECT c.*, m.role, m.joined_at joined, (SELECT COUNT(*) FROM club_members x WHERE x.club_id=c.id) n, (SELECT COUNT(*) FROM club_requests r WHERE r.club_id=c.id AND m.role='mod') pend, (SELECT MAX(q.created_at) FROM club_props q WHERE q.club_id=c.id AND q.did<>?1) lastp FROM clubs c JOIN club_members m ON m.club_id=c.id AND m.did=?1 WHERE c.status!='closed' ORDER BY m.joined_at", me.did)
  const requests = await all<ClubRow & { at: number }>(env.DB, "SELECT c.*, r.created_at at FROM club_requests r JOIN clubs c ON c.id=r.club_id WHERE r.did=? AND c.status!='closed'", me.did)
  const offers = await all<ClubRow & { expires_at: number }>(env.DB, 'SELECT c.*, s.expires_at FROM club_succession s JOIN clubs c ON c.id=s.club_id WHERE s.candidate=? AND s.expires_at>?', me.did, now)
  const invitations = await all<ClubRow & { invited_by: string }>(env.DB, "SELECT c.*, i.invited_by FROM club_invitations i JOIN clubs c ON c.id=i.club_id WHERE i.did=? AND c.status='active' ORDER BY i.created_at", me.did)
  const openAll = await rankedOpenClubs(env, me.did)
  return json({ clubs: clubs.map(c => ({ ...clubView(c), role: c.role, members: c.n, pending: c.pend, lastProp: c.lastp ?? 0, joinedAt: c.joined })), requests: requests.map(c => ({ ...clubView(c), at: c.at })), offers: offers.map(c => ({ ...clubView(c), expiresAt: c.expires_at })), invitations: invitations.map(c => ({ ...clubView(c), invitedBy: c.invited_by })), open: openAll.slice(0, OPEN_TOP).map(c => ({ ...clubView(c), members: c.n, mutuals: c.mut })), openTotal: openAll.length })
})

route('POST', '/api/clubs', async ({ env, req, me, now }) => {
  const b = await body(req)
  const name = clubName(b.name), hobby = clubHobby(b.hobby), mode = clubMode(b.mode), mascot = clubMascot(b.mascot)
  const city = b.city == null || b.city === '' ? null : clubCity(b.city)
  const convo = typeof b.convoId === 'string' && b.convoId.length > 0 && b.convoId.length < 200 ? b.convoId : null
  if (!name || !hobby || !mode || !mascot || !convo || (b.city && !city)) fail(400, 'bad_request')
  const own = await first<{ n: number }>(env.DB, "SELECT COUNT(*) n FROM clubs WHERE mod_did=? AND status!='closed'", me.did)
  if ((own?.n ?? 0) >= CLUB_MAX_OWN) fail(409, 'club_limit')
  await limit(env, 'clubnew:' + me.did, 5, DAY)
  rejectOffensive(name)
  const id = randomId(9)
  await env.DB.batch([
    stmt(env.DB, 'INSERT INTO clubs(id,name,hobby,mode,city,mascot,mod_did,convo_id,status,created_at,updated_at) VALUES(?,?,?,?,?,?,?,?,?,?,?)', id, name, hobby, mode, city, mascot, me.did, convo, 'active', now, now),
    stmt(env.DB, 'INSERT INTO club_members(club_id,did,role,joined_at,invited_by) VALUES(?,?,?,?,NULL)', id, me.did, 'mod', now)
  ])
  return json({ id })
})

route('GET', '/api/clubs/:id', async ({ env, me, p, now }) => {
  const { c, mod } = await clubMember(env, p[0], me.did)
  const members = await all<{ did: string; role: string; joined_at: number }>(env.DB, 'SELECT did,role,joined_at FROM club_members WHERE club_id=? ORDER BY joined_at', c.id)
  const props = await all<{ id: string; did: string; title: string; day: string | null; created_at: number; n: number; mine: number }>(env.DB, 'SELECT p.id,p.did,p.title,p.day,p.created_at,(SELECT COUNT(*) FROM club_rsvps r WHERE r.prop_id=p.id) n,(SELECT COUNT(*) FROM club_rsvps r WHERE r.prop_id=p.id AND r.did=?) mine FROM club_props p WHERE p.club_id=? ORDER BY COALESCE(p.day,\'9999\'),p.created_at', me.did, c.id)
  const requests = mod ? await all<{ did: string; invited_by: string | null; created_at: number }>(env.DB, 'SELECT did,invited_by,created_at FROM club_requests WHERE club_id=? ORDER BY created_at', c.id) : []
  const s = await first<{ candidate: string | null; expires_at: number | null }>(env.DB, 'SELECT candidate,expires_at FROM club_succession WHERE club_id=?', c.id)
  return json({ club: clubView(c), mod, members: members.map(m => ({ did: m.did, role: m.role, joinedAt: m.joined_at })), props: props.map(x => ({ id: x.id, did: x.did, title: x.title, day: x.day, at: x.created_at, going: x.n, mine: !!x.mine })), requests: requests.map(r => ({ did: r.did, invitedBy: r.invited_by, at: r.created_at })), offer: s?.candidate === me.did && (s.expires_at ?? 0) > now ? { expiresAt: s.expires_at } : null })
})

route('POST', '/api/clubs/:id/invite', async ({ env, me, p, now }) => {
  const { c } = await clubMember(env, p[0], me.did)
  if (c.status !== 'active') fail(409, 'club_inactive')
  await limit(env, 'clubinv:' + me.did, 30, DAY)
  const old = await first<{ code: string }>(env.DB, 'SELECT code FROM club_invites WHERE club_id=? AND created_by=? AND expires_at>?', c.id, me.did, now + DAY)
  if (old) return json({ code: old.code })
  const code = randomId(12)
  await run(env.DB, 'INSERT INTO club_invites(code,club_id,created_by,created_at,expires_at) VALUES(?,?,?,?,?)', code, c.id, me.did, now, now + CLUB_INVITE_MS)
  return json({ code })
})

route('GET', '/api/invite/:code', async ({ env, p, now }) => {
  const r = await first<ClubRow & { created_by: string }>(env.DB, "SELECT c.*, i.created_by FROM club_invites i JOIN clubs c ON c.id=i.club_id WHERE i.code=? AND i.expires_at>? AND c.status='active'", p[0], now)
  if (!r) fail(404, 'not_found')
  const n = await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM club_members WHERE club_id=?', r!.id)
  return json({ name: r!.name, hobby: r!.hobby, mode: r!.mode, city: r!.city, mascot: r!.mascot, inviter: r!.created_by, open: !!r!.open, full: (n?.n ?? 0) >= CLUB_MAX_MEMBERS })
}, 'public')

route('POST', '/api/invite/:code/request', async ({ env, me, p, now }) => {
  const r = await first<ClubRow & { club_id: string; created_by: string }>(env.DB, "SELECT c.*, i.club_id, i.created_by FROM club_invites i JOIN clubs c ON c.id=i.club_id WHERE i.code=? AND i.expires_at>? AND c.status='active'", p[0], now)
  if (!r) fail(404, 'not_found')
  if (await clubRole(env, r!.club_id, me.did)) return json({ ok: true, member: true, id: r!.club_id })
  if (r!.open) { await limit(env, 'clubjoin:' + me.did, 20, DAY); await clubEnter(env, r!, me.did, now, r!.created_by); return json({ ok: true, member: true, id: r!.club_id }) }
  if (await first(env.DB, 'SELECT 1 x FROM club_kicks WHERE club_id=? AND did=?', r!.club_id, me.did)) fail(403, 'not_allowed')
  if (await first(env.DB, 'SELECT 1 x FROM blocks WHERE owner_did=? AND huella=?', r!.mod_did, await hmac(env.HMAC_SECRET, 'blk', r!.mod_did, me.did))) fail(403, 'not_allowed')
  const n = await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM club_members WHERE club_id=?', r!.club_id)
  if ((n?.n ?? 0) >= CLUB_MAX_MEMBERS) fail(409, 'club_full')
  await limit(env, 'clubreq:' + me.did, 20, DAY)
  const fresh = !(await first(env.DB, 'SELECT 1 x FROM club_requests WHERE club_id=? AND did=?', r!.club_id, me.did))
  await run(env.DB, 'INSERT OR IGNORE INTO club_requests(club_id,did,invited_by,created_at) VALUES(?,?,?,?)', r!.club_id, me.did, r!.created_by, now)
  if (fresh) { await addAlert(env, r!.mod_did, 'clubreq', now, r!.club_id); await notifyMatch(env, r!.mod_did, now) }
  return json({ ok: true, member: false, id: r!.club_id })
})

route('POST', '/api/clubs/:id/requests', async ({ env, req, me, p, now }) => {
  const { c } = await clubMod(env, p[0], me.did)
  const b = await body(req)
  const did = typeof b.did === 'string' ? b.did : ''
  const rq = await first(env.DB, 'SELECT 1 x FROM club_requests WHERE club_id=? AND did=?', c.id, did)
  if (!rq || !['admit', 'reject'].includes(b.action)) fail(404, 'not_found')
  if (b.action === 'reject') { await run(env.DB, 'DELETE FROM club_requests WHERE club_id=? AND did=?', c.id, did); return ok() }
  if (!(await activeProfile(env, did, now))) { await run(env.DB, 'DELETE FROM club_requests WHERE club_id=? AND did=?', c.id, did); fail(409, 'no_profile') }
  const n = await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM club_members WHERE club_id=?', c.id)
  if ((n?.n ?? 0) >= CLUB_MAX_MEMBERS) fail(409, 'club_full')
  const inv = await first<{ invited_by: string | null }>(env.DB, 'SELECT invited_by FROM club_requests WHERE club_id=? AND did=?', c.id, did)
  await env.DB.batch([
    stmt(env.DB, 'INSERT OR IGNORE INTO club_members(club_id,did,role,joined_at,invited_by) VALUES(?,?,?,?,?)', c.id, did, 'member', now, inv?.invited_by ?? null),
    stmt(env.DB, 'DELETE FROM club_requests WHERE club_id=? AND did=?', c.id, did)
  ])
  await addAlert(env, did, 'clubin', now, c.id)
  await notifyMatch(env, did, now)
  return ok()
})

async function clubEnter(env: Env, c: ClubRow, did: string, now: number, invitedBy: string | null) {
  if (await clubRole(env, c.id, did)) return
  if (await first(env.DB, 'SELECT 1 x FROM club_kicks WHERE club_id=? AND did=?', c.id, did)) fail(403, 'not_allowed')
  if (await first(env.DB, 'SELECT 1 x FROM blocks WHERE owner_did=? AND huella=?', c.mod_did, await hmac(env.HMAC_SECRET, 'blk', c.mod_did, did))) fail(403, 'not_allowed')
  const n = await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM club_members WHERE club_id=?', c.id)
  if ((n?.n ?? 0) >= CLUB_MAX_MEMBERS) fail(409, 'club_full')
  if (!(await activeProfile(env, did, now))) fail(409, 'no_profile')
  await env.DB.batch([
    stmt(env.DB, 'INSERT OR IGNORE INTO club_members(club_id,did,role,joined_at,invited_by) VALUES(?,?,?,?,?)', c.id, did, 'member', now, invitedBy),
    stmt(env.DB, 'DELETE FROM club_requests WHERE club_id=? AND did=?', c.id, did),
    stmt(env.DB, 'DELETE FROM club_invitations WHERE club_id=? AND did=?', c.id, did),
    stmt(env.DB, 'DELETE FROM club_declined WHERE club_id=? AND did=?', c.id, did)
  ])
}

route('POST', '/api/clubs/:id/join', async ({ env, me, p, now }) => {
  const c = await clubOf(env, p[0])
  if (!c.open || c.status !== 'active') fail(404, 'not_found')
  await limit(env, 'clubjoin:' + me.did, 20, DAY)
  await clubEnter(env, c, me.did, now, null)
  return json({ ok: true, id: c.id })
})

route('POST', '/api/clubs/:id/decline', async ({ env, me, p, now }) => {
  const c = await clubOf(env, p[0])
  await env.DB.batch([
    stmt(env.DB, 'INSERT OR REPLACE INTO club_declined(club_id,did,at) VALUES(?,?,?)', c.id, me.did, now),
    stmt(env.DB, 'DELETE FROM club_invitations WHERE club_id=? AND did=?', c.id, me.did)
  ])
  return ok()
})

route('POST', '/api/clubs/:id/open', async ({ env, req, me, p, now }) => {
  const { c } = await clubMod(env, p[0], me.did)
  const b = await body(req)
  if (typeof b.open !== 'boolean') fail(400, 'bad_request')
  await run(env.DB, 'UPDATE clubs SET open=?,updated_at=? WHERE id=?', b.open ? 1 : 0, now, c.id)
  return ok()
})

route('POST', '/api/clubs/:id/invite-to', async ({ env, req, me, p, now }) => {
  const { c } = await clubMember(env, p[0], me.did)
  if (c.status !== 'active') fail(409, 'club_inactive')
  const did = (await body(req)).did
  if (typeof did !== 'string' || did === me.did) fail(400, 'bad_request')
  if (!(await first(env.DB, 'SELECT 1 x FROM matches WHERE (did_a=?1 AND did_b=?2) OR (did_a=?2 AND did_b=?1)', me.did, did))) fail(403, 'not_allowed')
  if (await clubRole(env, c.id, did)) return ok()
  if (await first(env.DB, 'SELECT 1 x FROM club_kicks WHERE club_id=? AND did=?', c.id, did)) fail(403, 'not_allowed')
  if (await first(env.DB, 'SELECT 1 x FROM blocks WHERE owner_did=? AND huella=?', c.mod_did, await hmac(env.HMAC_SECRET, 'blk', c.mod_did, did))) fail(403, 'not_allowed')
  if (!(await activeProfile(env, did, now))) fail(409, 'no_profile')
  const n = await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM club_members WHERE club_id=?', c.id)
  if ((n?.n ?? 0) >= CLUB_MAX_MEMBERS) fail(409, 'club_full')
  await limit(env, 'clubinvto:' + me.did, 30, DAY)
  if (await first(env.DB, 'SELECT 1 x FROM club_invitations WHERE club_id=? AND did=?', c.id, did)) return ok()
  await run(env.DB, 'INSERT INTO club_invitations(club_id,did,invited_by,created_at) VALUES(?,?,?,?)', c.id, did, me.did, now)
  await addAlert(env, did, 'clubinv', now, c.id)
  await notifyMatch(env, did, now)
  return ok()
})

route('POST', '/api/clubs/:id/invitation', async ({ env, req, me, p, now }) => {
  const c = await clubOf(env, p[0])
  const inv = await first<{ invited_by: string }>(env.DB, 'SELECT invited_by FROM club_invitations WHERE club_id=? AND did=?', c.id, me.did)
  const action = (await body(req)).action
  if (!inv || !['accept', 'decline'].includes(action)) fail(404, 'not_found')
  if (action === 'decline') { await run(env.DB, 'DELETE FROM club_invitations WHERE club_id=? AND did=?', c.id, me.did); return ok() }
  if (c.status !== 'active') fail(409, 'club_inactive')
  if (c.open || inv!.invited_by === c.mod_did) { await clubEnter(env, c, me.did, now, inv!.invited_by); return json({ ok: true, member: true, id: c.id }) }
  if (await first(env.DB, 'SELECT 1 x FROM club_kicks WHERE club_id=? AND did=?', c.id, me.did)) fail(403, 'not_allowed')
  const n = await first<{ n: number }>(env.DB, 'SELECT COUNT(*) n FROM club_members WHERE club_id=?', c.id)
  if ((n?.n ?? 0) >= CLUB_MAX_MEMBERS) fail(409, 'club_full')
  await env.DB.batch([
    stmt(env.DB, 'INSERT OR IGNORE INTO club_requests(club_id,did,invited_by,created_at) VALUES(?,?,?,?)', c.id, me.did, inv!.invited_by, now),
    stmt(env.DB, 'DELETE FROM club_invitations WHERE club_id=? AND did=?', c.id, me.did)
  ])
  await addAlert(env, c.mod_did, 'clubreq', now, c.id)
  await notifyMatch(env, c.mod_did, now)
  return json({ ok: true, member: false, id: c.id })
})

route('POST', '/api/clubs/:id/kick', async ({ env, req, me, p, now }) => {
  const { c } = await clubMod(env, p[0], me.did)
  const did = (await body(req)).did
  if (typeof did !== 'string' || did === me.did || !(await clubRole(env, c.id, did))) fail(404, 'not_found')
  await clubRemoveMember(env, c.id, did)
  await run(env.DB, 'INSERT OR REPLACE INTO club_kicks(club_id,did,at) VALUES(?,?,?)', c.id, did, now)
  return ok()
})

route('POST', '/api/clubs/:id/leave', async ({ env, me, p, now }) => {
  const { c, mod } = await clubMember(env, p[0], me.did)
  await clubRemoveMember(env, c.id, me.did)
  await run(env.DB, 'DELETE FROM club_succession WHERE club_id=? AND candidate=?', c.id, me.did)
  if (mod) await clubPass(env, now, c.id)
  else if (!(await first(env.DB, 'SELECT 1 x FROM club_members WHERE club_id=?', c.id))) await clubClose(env, c.id, now, c.name)
  return ok()
})

route('DELETE', '/api/clubs/:id', async ({ env, me, p, now }) => {
  const { c } = await clubMod(env, p[0], me.did)
  await clubClose(env, c.id, now, c.name, me.did)
  return ok()
})

route('PUT', '/api/clubs/:id/pin', async ({ env, req, me, p, now }) => {
  const { c } = await clubMod(env, p[0], me.did)
  const raw = (await body(req)).text
  if (raw !== null && raw !== undefined && typeof raw !== 'string') fail(400, 'bad_request')
  const text = typeof raw === 'string' ? raw.trim().slice(0, 500) : ''
  rejectOffensive(text)
  await run(env.DB, 'UPDATE clubs SET pin=?,updated_at=? WHERE id=?', text || null, now, c.id)
  return ok()
})

route('PUT', '/api/clubs/:id/convo', async ({ env, req, me, p, now }) => {
  const { c } = await clubMod(env, p[0], me.did)
  const convo = (await body(req)).convoId
  if (typeof convo !== 'string' || !convo || convo.length > 200) fail(400, 'bad_request')
  await run(env.DB, 'UPDATE clubs SET convo_id=?,updated_at=? WHERE id=?', convo, now, c.id)
  return ok()
})

route('POST', '/api/clubs/:id/props', async ({ env, req, me, p, now }) => {
  const { c } = await clubMember(env, p[0], me.did)
  if (c.status !== 'active') fail(409, 'club_inactive')
  const b = await body(req)
  const title = propTitle(b.title)
  const day = b.day == null || b.day === '' ? null : propDay(b.day)
  if (!title || (b.day && !day)) fail(400, 'bad_request')
  rejectOffensive(title)
  await limit(env, 'clubprop:' + me.did, 20, DAY)
  const id = randomId(9)
  await env.DB.batch([stmt(env.DB, 'INSERT INTO club_props(id,club_id,did,title,day,created_at) VALUES(?,?,?,?,?,?)', id, c.id, me.did, title, day, now), stmt(env.DB, 'INSERT INTO club_rsvps(prop_id,did) VALUES(?,?)', id, me.did)])
  return json({ id })
})

route('POST', '/api/clubs/:id/props/:pid', async ({ env, req, me, p }) => {
  const { c, mod } = await clubMember(env, p[0], me.did)
  const pr = await first<{ did: string }>(env.DB, 'SELECT did FROM club_props WHERE id=? AND club_id=?', p[1], c.id)
  if (!pr) fail(404, 'not_found')
  const action = (await body(req)).action
  if (action === 'delete') {
    if (pr!.did !== me.did && !mod) fail(403, 'not_allowed')
    await env.DB.batch([stmt(env.DB, 'DELETE FROM club_rsvps WHERE prop_id=?', p[1]), stmt(env.DB, 'DELETE FROM club_props WHERE id=?', p[1])])
    return ok()
  }
  if (action !== 'go' && action !== 'nogo') fail(400, 'bad_request')
  if (action === 'go') await run(env.DB, 'INSERT OR IGNORE INTO club_rsvps(prop_id,did) VALUES(?,?)', p[1], me.did)
  else await run(env.DB, 'DELETE FROM club_rsvps WHERE prop_id=? AND did=?', p[1], me.did)
  return ok()
})

route('POST', '/api/clubs/:id/report', async ({ env, req, me, p, now }) => {
  const { c } = await clubMember(env, p[0], me.did)
  const b = await body(req)
  if (!REASONS.includes(b.reason)) fail(400, 'bad_request')
  let detail: string | null = null
  if (b.reason === 'otro') {
    detail = typeof b.detail === 'string' ? b.detail.replace(/\s+/g, ' ').trim() : ''
    if (detail.length < 3 || detail.length > 500) fail(400, 'bad_detail')
  }
  await limit(env, 'report:' + me.did, 20, DAY)
  const rid = randomId(8)
  await run(env.DB, 'INSERT INTO reports(id,reported_did,reason,detail,created_at,reporter_did) VALUES(?,?,?,?,?,?)', rid, 'club:' + c.id, b.reason, detail ? `[${c.name}] ${detail}` : `[${c.name}]`, now, me.did)
  await notifyAdmins(env, now, 'report', rid)
  return ok()
})

route('POST', '/api/clubs/:id/succession', async ({ env, req, me, p, now }) => {
  const c = await clubOf(env, p[0])
  const s = await first<{ candidate: string | null; expires_at: number | null; tried: string }>(env.DB, 'SELECT candidate,expires_at,tried FROM club_succession WHERE club_id=?', c.id)
  if (!s || s.candidate !== me.did || (s.expires_at ?? 0) <= now || !(await clubRole(env, c.id, me.did))) fail(409, 'offer_expired')
  const b = await body(req)
  if (b.action === 'reject') {
    await run(env.DB, 'UPDATE club_succession SET candidate=NULL,expires_at=NULL,tried=? WHERE club_id=? AND candidate=?', JSON.stringify([...parseTried(s!.tried), me.did]), c.id, me.did)
    await clubPass(env, now, c.id)
    return ok()
  }
  const convo = b.convoId
  if (b.action !== 'accept' || typeof convo !== 'string' || !convo || convo.length > 200) fail(400, 'bad_request')
  const del = await env.DB.prepare('DELETE FROM club_succession WHERE club_id=? AND candidate=? AND expires_at>?').bind(c.id, me.did, now).run()
  if (!del.meta.changes) fail(409, 'offer_expired')
  await env.DB.batch([
    stmt(env.DB, "UPDATE clubs SET mod_did=?,convo_id=?,status='active',updated_at=? WHERE id=?", me.did, convo, now, c.id),
    stmt(env.DB, "UPDATE club_members SET role=CASE WHEN did=? THEN 'mod' ELSE 'member' END WHERE club_id=?", me.did, c.id)
  ])
  await clubAlertAll(env, c.id, 'clubnew', now, c.id, me.did)
  return ok()
})

export async function clubPass(env: Env, now: number, only: string | null = null) {
  const list = await all<ClubRow>(env.DB, `SELECT c.* FROM clubs c WHERE c.status!='closed' ${only ? 'AND c.id=?1' : ''} AND (c.status='succession' OR NOT EXISTS (SELECT 1 FROM club_members m WHERE m.club_id=c.id AND m.did=c.mod_did))`, ...(only ? [only] : []))
  for (const c of list) {
    const members = await all<{ did: string; joined_at: number }>(env.DB, 'SELECT did,joined_at FROM club_members WHERE club_id=?', c.id)
    if (!members.length) { await clubClose(env, c.id, now, c.name); continue }
    const s = await first<{ candidate: string | null; expires_at: number | null; tried: string }>(env.DB, 'SELECT candidate,expires_at,tried FROM club_succession WHERE club_id=?', c.id)
    if (s?.candidate && (s.expires_at ?? 0) > now && members.some(m => m.did === s.candidate)) continue
    const tried = parseTried(s?.tried)
    if (s?.candidate) tried.push(s.candidate)
    const next = nextCandidate(members, tried, c.mod_did)
    if (!next) { await clubClose(env, c.id, now, c.name); continue }
    await env.DB.batch([
      stmt(env.DB, "UPDATE clubs SET status='succession',updated_at=? WHERE id=?", now, c.id),
      stmt(env.DB, 'INSERT OR REPLACE INTO club_succession(club_id,candidate,offered_at,expires_at,tried) VALUES(?,?,?,?,?)', c.id, next, now, now + CLUB_OFFER_MS, JSON.stringify(tried))
    ])
    await addAlert(env, next, 'clubmod', now, c.id)
    await notifyMatch(env, next, now)
  }
}

async function erase(env: Env, did: string) {
  const now = clock(env)
  const partners = await all<{ p: string }>(env.DB, 'SELECT did_b p FROM matches WHERE did_a=?1 UNION SELECT did_a FROM matches WHERE did_b=?1', did)
  for (const r of partners) await addAlert(env, r.p, 'gone', now)
  await env.DB.batch([
    stmt(env.DB, 'DELETE FROM alerts WHERE did=?', did), stmt(env.DB, 'DELETE FROM match_acts WHERE did=?1 OR other=?1', did), stmt(env.DB, 'DELETE FROM crush WHERE did=?1 OR other=?1', did), stmt(env.DB, 'DELETE FROM pokes WHERE did=?1 OR other=?1', did),
    stmt(env.DB, 'DELETE FROM profiles WHERE did=?', did), stmt(env.DB, 'DELETE FROM push_apns WHERE did=?', did), stmt(env.DB, 'DELETE FROM swipes WHERE owner_did=?', did),
    stmt(env.DB, 'DELETE FROM blocks WHERE owner_did=?', did), stmt(env.DB, 'DELETE FROM matches WHERE did_a=?1 OR did_b=?1', did),
    stmt(env.DB, 'DELETE FROM sessions WHERE did=?', did), stmt(env.DB, 'UPDATE reports SET reporter_did=NULL WHERE reporter_did=?', did),
    stmt(env.DB, 'DELETE FROM club_rsvps WHERE did=?', did), stmt(env.DB, 'DELETE FROM club_props WHERE did=?', did), stmt(env.DB, 'DELETE FROM club_requests WHERE did=?', did),
    stmt(env.DB, 'DELETE FROM club_declined WHERE did=?', did), stmt(env.DB, 'DELETE FROM club_invitations WHERE did=?1 OR invited_by=?1', did),
    stmt(env.DB, 'DELETE FROM club_invites WHERE created_by=?', did), stmt(env.DB, 'DELETE FROM club_members WHERE did=?', did),
    ...pchErase(env, did),
    ...tpErase(env, did)
  ])
  await clubPass(env, now)
}
route('DELETE', '/api/profile', async ({ env, me }) => {
  await erase(env, me.did)
  return json({ ok: true }, 200, { 'set-cookie': 'mutual_session=; Path=/; Max-Age=0' })
}, 'user')

const admin = (h: Handler): Handler => async c => (c.me.admin ? h(c) : fail(404, 'not_found'))
route('GET', '/api/admin/reports', admin(async ({ env }) => {
  const list = await all<{ id: string; did: string; rep: string | null; reason: string; detail: string | null; at: number }>(env.DB, "SELECT id,reported_did did,reporter_did rep,reason,detail,created_at at FROM reports WHERE status='open' ORDER BY created_at DESC LIMIT 100")
  const out: unknown[] = []
  for (const r of list) {
    if (!r.did.startsWith('club:')) { out.push(r); continue }
    const c = await first<ClubRow & { n: number }>(env.DB, 'SELECT c.*, (SELECT COUNT(*) FROM club_members x WHERE x.club_id=c.id) n FROM clubs c WHERE c.id=?', r.did.slice(5))
    out.push({ ...r, club: c ? { ...clubView(c), members: c.n } : { gone: true } })
  }
  return json(out)
}), 'user')
async function resolveReportAlerts(env: Env, id: string, outcome: string, by: string, now: number) {
  try {
    await run(env.DB, "DELETE FROM alerts WHERE kind='report' AND ref=?", id)
    for (const did of await adminDids(env)) await run(env.DB, 'INSERT INTO alerts(did,kind,ref,n,created_at,read_at) VALUES(?,?,?,?,?,?)', did, 'reportdone', outcome, null, now, did === by ? now : null)
  } catch { console.log('alert_failed') }
}
route('POST', '/api/admin/reports/:id', admin(async ({ env, req, p, now, me }) => {
  const action = (await body(req)).action
  const r = await first<{ reported_did: string; reporter_did: string | null; reason: string }>(env.DB, "SELECT reported_did,reporter_did,reason FROM reports WHERE id=? AND status='open'", p[0])
  if (!r || !['dismiss', 'accept', 'suspend'].includes(action)) fail(404, 'not_found')
  const outcome = action === 'dismiss' ? 'rejected' : 'accepted'
  const ops = [stmt(env.DB, "UPDATE reports SET status='closed',outcome=? WHERE id=?", outcome, p[0])]
  if (action === 'suspend') {
    if (r!.reported_did.startsWith('club:')) ops.push(stmt(env.DB, "UPDATE clubs SET status='suspended',susp_reason=?,susp_at=? WHERE id=?", r!.reason, now, r!.reported_did.slice(5)))
    else if (await first(env.DB, 'SELECT did FROM profiles WHERE did=?', r!.reported_did)) ops.push(stmt(env.DB, 'UPDATE profiles SET suspended=1,susp_reason=?,susp_at=? WHERE did=?', r!.reason, now, r!.reported_did), stmt(env.DB, 'INSERT INTO bans(huella,reason,at) VALUES(?,?,?) ON CONFLICT(huella) DO UPDATE SET reason=excluded.reason,at=excluded.at', await hmac(env.HMAC_SECRET, 'ban', r!.reported_did, ''), r!.reason, now))
  }
  await env.DB.batch(ops)
  if (r!.reporter_did) await addAlert(env, r!.reporter_did, 'reportres', now, outcome)
  await resolveReportAlerts(env, p[0]!, outcome, me.did, now)
  return ok()
}), 'user')


export async function purgePass(env: Env, now: number) {
  const gone = await all<{ did: string; n: number }>(env.DB, `SELECT x.stay did, COUNT(*) n FROM (SELECT did_a gone, did_b stay FROM matches UNION ALL SELECT did_b, did_a FROM matches) x JOIN profiles s ON s.did=x.stay AND s.valid_until>?1 WHERE x.gone IN (SELECT did FROM profiles WHERE valid_until<=?1) GROUP BY x.stay`, now)
  for (const g of gone) await addAlert(env, g.did, 'expired', now, null, g.n)
  await run(env.DB, 'DELETE FROM alerts WHERE created_at<?', now - 30 * DAY)
  const adm = await adminDids(env)
  if (adm.length) { const p = madridParts(now); await env.DB.batch(adm.map(d => stmt(env.DB, 'UPDATE profiles SET valid_until=? WHERE did=? AND valid_until<?', firstOfMonth(p.y, p.m, 2), d, firstOfMonth(p.y, p.m, 2)))) }
  await env.DB.batch([
    stmt(env.DB, 'DELETE FROM sessions WHERE expires_at<?', now), stmt(env.DB, 'DELETE FROM oauth_states WHERE expires_at<?', now),
    stmt(env.DB, 'DELETE FROM rate_limits WHERE expires_at<?', now), stmt(env.DB, 'DELETE FROM reports WHERE created_at<?', now - 90 * DAY), stmt(env.DB, 'DELETE FROM bans WHERE at<?', now - BAN_DAYS * DAY)
  ])
  const { reset, ym } = monthlyDecision(now, (await first<{ value: string }>(env.DB, "SELECT value FROM meta WHERE key='last_reset'"))?.value ?? null)
  await env.DB.batch([
    stmt(env.DB, 'DELETE FROM profiles WHERE valid_until<=?', now),
    stmt(env.DB, 'DELETE FROM push_apns WHERE did NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM blocks WHERE owner_did NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM matches WHERE did_a NOT IN (SELECT did FROM profiles) OR did_b NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM swipes WHERE owner_did NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM match_acts WHERE did NOT IN (SELECT did FROM profiles) OR other NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM crush WHERE did NOT IN (SELECT did FROM profiles) OR other NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM pokes WHERE at<? OR did NOT IN (SELECT did FROM profiles) OR other NOT IN (SELECT did FROM profiles)', now - POKE_TTL),
    stmt(env.DB, 'UPDATE profiles SET mood=NULL,mood_at=NULL WHERE mood_at IS NOT NULL AND mood_at<=?', now - MOOD_DAYS * DAY),
    stmt(env.DB, 'DELETE FROM club_rsvps WHERE did NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM club_props WHERE did NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM club_requests WHERE did NOT IN (SELECT did FROM profiles) OR created_at<?', now - 30 * DAY),
    stmt(env.DB, 'DELETE FROM club_declined WHERE did NOT IN (SELECT did FROM profiles)'),
    stmt(env.DB, 'DELETE FROM club_invitations WHERE did NOT IN (SELECT did FROM profiles) OR invited_by NOT IN (SELECT did FROM profiles) OR created_at<?', now - 30 * DAY),
    stmt(env.DB, 'DELETE FROM club_invites WHERE expires_at<=? OR created_by NOT IN (SELECT did FROM profiles)', now),
    stmt(env.DB, 'DELETE FROM club_members WHERE did NOT IN (SELECT did FROM profiles)'),
    ...pchPurge(env, now),
    ...tpPurge(env, now)
  ])
  await clubPass(env, now)
  if (reset) {
    await env.DB.batch([stmt(env.DB, 'DELETE FROM swipes'), stmt(env.DB, 'DELETE FROM matches'), stmt(env.DB, 'UPDATE profiles SET push_pend=0'), stmt(env.DB, 'UPDATE reports SET reporter_did=NULL'), stmt(env.DB, 'DELETE FROM match_acts'), stmt(env.DB, 'DELETE FROM crush'), stmt(env.DB, 'DELETE FROM pokes'), stmt(env.DB, "DELETE FROM alerts WHERE kind='match'"), stmt(env.DB, 'DELETE FROM club_rsvps'), stmt(env.DB, 'DELETE FROM club_props'), stmt(env.DB, "INSERT OR REPLACE INTO meta VALUES('last_reset',?)", ym)])
    return { reset: true }
  }
  return { reset: false }
}

export async function pushPass(env: Env, now: number) {
  if (!pushReady(env)) return 0
  const ym = ymKey(madridParts(now))
  let sent = 0
  for (const r of await all<Row & { push_open_ym: string | null; push_last_ym: string | null }>(env.DB, "SELECT * FROM profiles WHERE push_estado='on' AND valid_until>?", now)) {
    const due = pushDue(now, r.valid_until, r.push_open_ym, r.push_last_ym)
    if (!due) continue
    const res = await deliverPush(env, r.did, 'normal', now, { kind: 'renew', last: due === 'last' })
    if (res === 'ok') { sent++; await run(env.DB, `UPDATE profiles SET ${due === 'open' ? 'push_open_ym' : 'push_last_ym'}=?,push_renew_at=? WHERE did=?`, ym, now, r.did) }
  }
  return sent
}

const HEADERS = (env: Env): Record<string, string> => ({
  'content-security-policy': `default-src 'self'; img-src 'self' data: https:; connect-src 'self' https:; style-src 'self' 'unsafe-inline'; object-src 'none'; frame-ancestors 'none'; base-uri 'none'; form-action 'self'`,
  'x-content-type-options': 'nosniff', 'referrer-policy': 'no-referrer', 'permissions-policy': 'geolocation=(), camera=(), microphone=()',
  'cross-origin-opener-policy': 'same-origin', 'x-frame-options': 'DENY',
  ...(isLocal(env) ? {} : { 'strict-transport-security': 'max-age=31536000; includeSubDomains' })
})

async function handle(req: Request, env: Env, wait: (p: Promise<unknown>) => void): Promise<Response> {
  const url = new URL(req.url)
  if (url.pathname === '/client-metadata.json') return new Response(JSON.stringify(oauthClient(env).metadata), { headers: { 'content-type': 'application/json', 'cache-control': 'no-cache' } })
  if (url.pathname === '/dm-client-metadata.json') return new Response(JSON.stringify({ client_id: url.origin + '/dm-client-metadata.json', client_name: 'Mutual (messages)', client_uri: url.origin, redirect_uris: [url.origin + '/dm/callback'], scope: 'atproto transition:generic transition:chat.bsky', grant_types: ['authorization_code', 'refresh_token'], response_types: ['code'], token_endpoint_auth_method: 'none', application_type: 'web', dpop_bound_access_tokens: true }), { headers: { 'content-type': 'application/json', 'cache-control': 'no-cache' } })
  if (url.pathname === '/jwks.json') return json(oauthClient(env).jwks ?? { keys: [] })
  if (req.method === 'GET' && /^\/c\/[\w-]{4,40}$/.test(url.pathname)) {
    const page = await env.ASSETS.fetch(new Request(url.origin + '/', { headers: req.headers }))
    const card = url.origin + '/og-clubs.png'
    const text = 'Mutual: clubs'
    const meta = (attr: string, key: string, value: string) => ({ element: (e: Element) => { if (e.getAttribute(attr) === key) e.setAttribute('content', value) } })
    return new HTMLRewriter()
      .on('title', { element: e => { e.setInnerContent('CLUBS · Mutual') } })
      .on('meta', meta('property', 'og:title', 'CLUBS · Mutual')).on('meta', meta('name', 'twitter:title', 'CLUBS · Mutual'))
      .on('meta', meta('property', 'og:description', text)).on('meta', meta('name', 'twitter:description', text)).on('meta', meta('name', 'description', text))
      .on('meta', meta('property', 'og:image', card)).on('meta', meta('name', 'twitter:image', card))
      .on('meta', meta('property', 'og:image:type', 'image/png'))
      .on('meta', meta('property', 'og:image:alt', 'CLUBS. Mutual.'))
      .on('meta', meta('property', 'og:url', url.href))
      .on('link', { element: e => { if (e.getAttribute('rel') === 'canonical') e.setAttribute('href', url.href) } })
      .on('head', { element: e => { e.append('<meta name="robots" content="noindex">', { html: true }) } })
      .transform(new Response(page.body, { status: 200, headers: { 'content-type': 'text/html; charset=utf-8', 'cache-control': 'no-cache' } }))
  }
  if (!url.pathname.startsWith('/api/')) {
    const res = await env.ASSETS.fetch(req)
    if (['/sw.js', '/manifest.webmanifest'].includes(url.pathname)) { const r = new Response(res.body, res); r.headers.set('cache-control', 'no-cache'); return r }
    return res
  }
  if (req.method !== 'GET') {
    const origin = req.headers.get('origin')
    if (req.headers.get('x-mutual') !== '1' || (origin && origin !== url.origin)) fail(403, 'forbidden')
  }
  const now = clock(env)
  for (const [method, re, h, who] of routes) {
    const m = method === req.method && re.exec(url.pathname)
    if (!m) continue
    const me = who === 'public' ? null : await currentUser(env, req)
    if (who !== 'public') {
      if (!me) fail(401, 'unauthorized')
      if (req.method !== 'GET') await limit(env, 'api:' + me!.did, 180, 60_000)
    }
    return h({ env, req, url, me: me!, p: m.slice(1).map(decodeURIComponent), now, wait })
  }
  return fail(404, 'not_found')
}

export default {
  async fetch(req: Request, env: Env, ec: ExecutionContext): Promise<Response> {
    const u = new URL(req.url)
    if (u.protocol === 'http:' && !isLocal(env)) { u.protocol = 'https:'; return new Response(null, { status: 301, headers: { location: u.toString() } }) }
    let res: Response
    try { res = await handle(req, env, p => ec.waitUntil(p)) } catch (e) {
      if (e instanceof HttpError) res = json({ error: e.code }, e.status)
      else { console.log('unhandled', (e as Error).name, isLocal(env) ? (e as Error).message : ''); res = json({ error: 'server' }, 500) }
    }
    const out = new Response(res.body, res)
    for (const [k, v] of Object.entries(HEADERS(env))) out.headers.set(k, v)
    return out
  },
  async scheduled(ev: ScheduledController, env: Env) {
    const now = clock(env)
    if (ev.cron.startsWith('30 22')) { await purgePass(env, now); await pchPass(env, pchDeps, now).catch(() => {}); await tpPass(env, pchDeps, now).catch(() => {}) }
    else if (ev.cron.startsWith('0 8')) {
      const h = madridParts(now).h
      if (h === 10) await pushPass(env, now)
      if (h === 10 || h === 14 || h === 19) await digestPass(env, now)
      await clubPass(env, now).catch(() => {})
      await pchPass(env, pchDeps, now).catch(() => {})
      await tpPass(env, pchDeps, now).catch(() => {})
    }
  }
}
