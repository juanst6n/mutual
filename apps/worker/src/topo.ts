import { DAY, all, body, fail, first, json, limit, randomId, run, stmt, type Env } from './lib.ts'
import { TopoError, ask, guess, isQuestion, miss, newGame, view, type Game } from '../../../packages/core/topo.ts'

export const TP_TURN_MS = DAY
export const TP_INVITE_MS = DAY
const MAX_OPEN = 6
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 4294967296

interface Row { id: string; a: string; b: string; status: string; state: string; version: number; turn_did: string | null; deadline: number | null; created_at: number; updated_at: number }
interface Ctx { env: Env; req: Request; url: URL; me: { did: string }; p: string[]; now: number; wait: (p: Promise<unknown>) => void }
type Handler = (c: Ctx) => Promise<Response>
export interface TpDeps { addAlert: (env: Env, did: string, kind: string, now: number, ref?: string | null) => Promise<void>; notify: (env: Env, did: string, now: number) => Promise<void>; isMatch: (env: Env, a: string, b: string) => Promise<boolean> }

const getRow = (env: Env, id: string) => first<Row>(env.DB, 'SELECT * FROM tp_games WHERE id=?', id)
const seatOf = (r: Row, did: string): 0 | 1 | -1 => (r.a === did ? 0 : r.b === did ? 1 : -1)
const didOf = (r: Row, s: 0 | 1) => (s === 0 ? r.a : r.b)

async function mine(env: Env, id: string, did: string) {
  const r = await getRow(env, id)
  if (!r || seatOf(r, did) < 0 || (r.status === 'gone')) fail(404, 'not_found')
  return r!
}

function out(r: Row, did: string) {
  const s = seatOf(r, did) as 0 | 1, g = JSON.parse(r.state) as Game
  return { id: r.id, status: r.status, owner: r.a, rival: didOf(r, s === 0 ? 1 : 0), me: s, v: r.status === 'invite' ? null : view(g, s), version: r.version, deadline: r.deadline, inviteUntil: r.created_at + TP_INVITE_MS }
}

async function save(env: Env, deps: TpDeps, r: Row, g: Game, now: number, actor: string | null) {
  const over = g.winner !== -1
  const turnDid = over ? null : didOf(r, g.turn)
  const deadline = turnDid ? now + TP_TURN_MS : null
  const res = await run(env.DB, 'UPDATE tp_games SET state=?,version=version+1,turn_did=?,deadline=?,status=?,updated_at=? WHERE id=? AND version=?', JSON.stringify(g), turnDid, deadline, over ? 'over' : 'play', now, r.id, r.version)
  if (!res.meta.changes) fail(409, 'stale')
  for (const d of [r.a, r.b]) await run(env.DB, "DELETE FROM alerts WHERE did=? AND kind='tpturn' AND ref=?", d, r.id)
  if (turnDid && turnDid !== actor) { await deps.addAlert(env, turnDid, 'tpturn', now, r.id); await deps.notify(env, turnDid, now) }
  if (over) for (const d of [r.a, r.b]) if (d !== actor) { await deps.addAlert(env, d, 'tpend', now, r.id); await deps.notify(env, d, now) }
}

export async function tpDue(env: Env, deps: TpDeps, r: Row, now: number) {
  try {
    if (r.status === 'invite' && r.created_at + TP_INVITE_MS <= now) {
      await run(env.DB, "UPDATE tp_games SET status='gone',updated_at=? WHERE id=? AND status='invite'", now, r.id)
      await run(env.DB, "DELETE FROM alerts WHERE ref=? AND kind='tpinv'", r.id)
      await deps.addAlert(env, r.a, 'tpno', now, r.id)
      return true
    }
    if (r.status === 'play' && r.deadline !== null && r.deadline <= now) { await save(env, deps, r, miss(JSON.parse(r.state) as Game), now, null); return true }
  } catch (e) { if (!(e instanceof Error && (e as { code?: string }).code === 'stale')) console.log('tp_due_failed') }
  return false
}

const engine = <T>(f: () => T): T => { try { return f() } catch (e) { if (e instanceof TopoError) fail(409, e.code); throw e } }

export function tpRoutes(route: (m: string, p: string, h: Handler, who?: 'public' | 'user' | 'member') => void, deps: TpDeps) {
  const list = (env: Env, did: string) => all<Row>(env.DB, "SELECT * FROM tp_games WHERE (a=?1 OR b=?1) AND status IN ('invite','play','over') ORDER BY updated_at DESC LIMIT 30", did)
  route('GET', '/api/topo', async ({ env, me, now }) => {
    let rows = await list(env, me.did)
    let changed = false
    for (const r of rows.slice(0, 6)) if (await tpDue(env, deps, r, now)) changed = true
    if (changed) rows = await list(env, me.did)
    return json(rows.map(r => { const s = seatOf(r, me.did) as 0 | 1, g = JSON.parse(r.state) as Game; return { id: r.id, status: r.status, owner: r.a, rival: didOf(r, s === 0 ? 1 : 0), invited: r.status === 'invite' && r.b === me.did, myTurn: r.status === 'play' && r.turn_did === me.did, winner: r.status === 'over' ? (g.winner === 2 ? 'draw' : g.winner === s ? 'me' : 'rival') : null, deadline: r.deadline, inviteUntil: r.created_at + TP_INVITE_MS, at: r.updated_at } }))
  })

  route('POST', '/api/topo', async ({ env, req, me, now }) => {
    const b = await body(req)
    const did = typeof b.did === 'string' ? b.did : ''
    if (!did || did === me.did) fail(400, 'bad_request')
    if (!(await deps.isMatch(env, me.did, did))) fail(404, 'not_found')
    await limit(env, 'tpnew:' + me.did, 20, DAY)
    const open = await first<{ k: number }>(env.DB, "SELECT COUNT(*) k FROM tp_games WHERE a=? AND status IN ('invite','play')", me.did)
    if ((open?.k ?? 0) >= MAX_OPEN) fail(429, 'tp_limit')
    const id = randomId(9)
    await run(env.DB, "INSERT INTO tp_games(id,a,b,status,state,created_at,updated_at) VALUES(?,?,?,'invite',?,?,?)", id, me.did, did, JSON.stringify(newGame(rand)), now, now)
    await deps.addAlert(env, did, 'tpinv', now, id)
    await deps.notify(env, did, now)
    return json({ id })
  })

  route('GET', '/api/topo/:id', async ({ env, me, p, now }) => {
    let r = await mine(env, p[0]!, me.did)
    if (await tpDue(env, deps, r, now)) r = await mine(env, p[0]!, me.did)
    return json(out(r, me.did))
  })

  route('POST', '/api/topo/:id/answer', async ({ env, req, me, p, now }) => {
    const r = await mine(env, p[0]!, me.did)
    if (r.status !== 'invite' || r.b !== me.did) fail(409, 'answered')
    const yes = (await body(req)).accept === true
    await run(env.DB, "DELETE FROM alerts WHERE did=? AND kind='tpinv' AND ref=?", me.did, r.id)
    if (!yes) {
      await run(env.DB, "UPDATE tp_games SET status='gone',updated_at=? WHERE id=?", now, r.id)
      await deps.addAlert(env, r.a, 'tpno', now, r.id)
      return json({ ok: true })
    }
    const g = JSON.parse(r.state) as Game
    const turnDid = didOf(r, g.turn)
    const res = await run(env.DB, "UPDATE tp_games SET status='play',version=version+1,turn_did=?,deadline=?,updated_at=? WHERE id=? AND version=? AND status='invite'", turnDid, now + TP_TURN_MS, now, r.id, r.version)
    if (!res.meta.changes) fail(409, 'stale')
    await deps.addAlert(env, r.a, 'tpyes', now, r.id)
    if (turnDid !== me.did) { await deps.addAlert(env, turnDid, 'tpturn', now, r.id); await deps.notify(env, turnDid, now) } else await deps.notify(env, r.a, now)
    return json({ ok: true })
  })

  const play = (kind: 'ask' | 'guess'): Handler => async ({ env, req, me, p, now }) => {
    const r = await mine(env, p[0]!, me.did)
    if (r.status !== 'play') fail(409, 'not_playing')
    const b = await body(req, 1000)
    if (Number(b.v) !== r.version) fail(409, 'stale')
    const s = seatOf(r, me.did) as 0 | 1
    const g0 = JSON.parse(r.state) as Game
    if (kind === 'ask' && !isQuestion(b.q)) fail(400, 'bad_request')
    const g = engine(() => kind === 'ask' ? ask(g0, s, b.q) : guess(g0, s, Number(b.c)))
    await save(env, deps, r, g, now, me.did)
    return json(out((await getRow(env, r.id))!, me.did))
  }
  route('POST', '/api/topo/:id/ask', play('ask'))
  route('POST', '/api/topo/:id/guess', play('guess'))

  route('POST', '/api/topo/:id/leave', async ({ env, me, p, now }) => {
    const r = await mine(env, p[0]!, me.did)
    if (r.status === 'invite') { await tpDelete(env, r.id); return json({ ok: true }) }
    if (r.status === 'over') { await tpDelete(env, r.id); return json({ ok: true }) }
    const g = JSON.parse(r.state) as Game
    const s = seatOf(r, me.did) as 0 | 1
    await save(env, deps, r, { ...g, winner: s === 0 ? 1 : 0, moves: [...g.moves, { p: s, k: 'miss' }] }, now, me.did)
    return json({ ok: true })
  })
}

export const tpDelete = (env: Env, id: string) => env.DB.batch([stmt(env.DB, 'DELETE FROM tp_games WHERE id=?', id), stmt(env.DB, "DELETE FROM alerts WHERE ref=? AND kind LIKE 'tp%'", id)])

export async function tpPass(env: Env, deps: TpDeps, now: number) {
  const due = await all<Row>(env.DB, "SELECT * FROM tp_games WHERE (status='play' AND deadline<=?1) OR (status='invite' AND created_at<=?2) LIMIT 60", now, now - TP_INVITE_MS)
  for (const r of due) await tpDue(env, deps, r, now)
}

export const tpPurge = (env: Env, now: number) => [
  stmt(env.DB, "DELETE FROM tp_games WHERE (status IN ('over','gone') AND updated_at<?1) OR updated_at<?2", now - 3 * DAY, now - 30 * DAY),
  stmt(env.DB, 'DELETE FROM tp_games WHERE a NOT IN (SELECT did FROM profiles) OR b NOT IN (SELECT did FROM profiles)')
]
export const tpErase = (env: Env, did: string) => [stmt(env.DB, 'DELETE FROM tp_games WHERE a=?1 OR b=?1', did)]
export const tpBlock = (env: Env, x: string, y: string) => [stmt(env.DB, 'DELETE FROM tp_games WHERE (a=?1 AND b=?2) OR (a=?2 AND b=?1)', x, y)]
export const tpPeek = async (env: Env, did: string) => !!(await first(env.DB, "SELECT 1 x FROM tp_games WHERE (turn_did=?1 AND status='play') OR (b=?1 AND status='invite') LIMIT 1", did))
