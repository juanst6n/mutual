import { DAY, all, body, fail, first, json, limit, randomId, run, stmt, type Env } from './lib.ts'
import { newGame, type Game } from '../../../packages/core/parchis.ts'
import { advance, humanMove, humanRoll, NetError, substitute, timeoutMove, trimLog, womenFirst, type Ev, type NetSeat, type Turn } from '../../../packages/core/parchisnet.ts'
import { cryptoDice } from '../../../packages/core/dice.ts'

export const PCH_TURN_MS = DAY
export const PCH_INVITE_MS = DAY
export const PCH_IDLE_MS = 20_000
const MAX_OPEN = 6
const dice = cryptoDice()
const rand = () => crypto.getRandomValues(new Uint32Array(1))[0]! / 4294967296

interface GameRow { id: string; owner: string; status: string; n: number; seats: string; state: string; log: string; seq: number; version: number; turn_did: string | null; deadline: number | null; winner: number | null; created_at: number; updated_at: number }
interface PlayerRow { seat: number; did: string; status: string }
interface Ctx { env: Env; req: Request; url: URL; me: { did: string }; p: string[]; now: number; wait: (p: Promise<unknown>) => void }
type Handler = (c: Ctx) => Promise<Response>
export interface PchDeps { addAlert: (env: Env, did: string, kind: string, now: number, ref?: string | null) => Promise<void>; notify: (env: Env, did: string, now: number) => Promise<void>; isMatch: (env: Env, a: string, b: string) => Promise<boolean> }

const LIVE = "('owner','invited','joined','late')"
const getGame = (env: Env, id: string) => first<GameRow>(env.DB, 'SELECT * FROM pch_games WHERE id=?', id)
const players = (env: Env, id: string) => all<PlayerRow>(env.DB, 'SELECT seat,did,status FROM pch_players WHERE game_id=? ORDER BY seat', id)

async function turnAlert(env: Env, deps: PchDeps, id: string, did: string, now: number) {
  await run(env.DB, "DELETE FROM alerts WHERE did=? AND kind='pchturn' AND ref=? AND read_at IS NULL", did, id)
  await deps.addAlert(env, did, 'pchturn', now, id)
  await deps.notify(env, did, now)
}

async function save(env: Env, deps: PchDeps, row: GameRow, seats: NetSeat[], t: Turn, now: number, actor: string | null, extra: { status?: string } = {}) {
  const g = t.g, over = g.phase === 'over'
  const turnDid = over ? null : seats[g.turn]?.did ?? null
  const status = extra.status ?? (over ? 'over' : row.status)
  const log = trimLog([...(JSON.parse(row.log) as Ev[]), ...t.events])
  const deadline = turnDid ? (turnDid === row.turn_did && !t.events.length ? row.deadline : now + PCH_TURN_MS) : null
  const r = await run(env.DB, 'UPDATE pch_games SET state=?,log=?,seq=?,version=version+1,turn_did=?,deadline=?,status=?,winner=?,seats=?,updated_at=? WHERE id=? AND version=?',
    JSON.stringify(g), JSON.stringify(log), t.seq, turnDid, deadline, status, over ? g.winner : null, JSON.stringify(seats), now, row.id, row.version)
  if (!r.meta.changes) fail(409, 'stale')
  if (turnDid && turnDid !== actor && (turnDid !== row.turn_did || status !== row.status)) await turnAlert(env, deps, row.id, turnDid, now)
  if (over) for (const s of seats) if (s.did && s.did !== actor) { await run(env.DB, "DELETE FROM alerts WHERE did=? AND kind='pchturn' AND ref=?", s.did, row.id); await deps.addAlert(env, s.did, 'pchend', now, row.id) }
}

async function start(env: Env, deps: PchDeps, row: GameRow, now: number, actor: string | null) {
  const ps = await players(env, row.id)
  const seats0 = JSON.parse(row.seats) as NetSeat[]
  const seats = womenFirst(seats0.map((s, i) => { const p = ps.find(x => x.seat === i); return p && (p.status === 'owner' || p.status === 'joined') ? { did: p.did, persona: null } : { did: null, persona: null } }))
  await run(env.DB, "UPDATE pch_players SET status='late' WHERE game_id=? AND status='invited'", row.id)
  const t = advance({ g: JSON.parse(row.state) as Game, events: [], seq: row.seq }, seats, dice, rand)
  await save(env, deps, row, seats, t, now, actor, { status: 'play' })
}

export async function pchDue(env: Env, deps: PchDeps, row: GameRow, now: number) {
  try {
    if (row.status === 'invite' && row.created_at + PCH_INVITE_MS <= now) { await start(env, deps, row, now, null); return true }
    if (row.status === 'play' && row.deadline !== null && row.deadline <= now) {
      const seats = JSON.parse(row.seats) as NetSeat[]
      await save(env, deps, row, seats, timeoutMove(JSON.parse(row.state), seats, row.seq, dice, rand), now, null)
      return true
    }
  } catch (e) { if (!(e instanceof Error && (e as { code?: string }).code === 'stale')) console.log('pch_due_failed') }
  return false
}

function view(row: GameRow, ps: PlayerRow[], me: string, since: number | null) {
  const log = JSON.parse(row.log) as Ev[]
  const firstQ = log.length ? log[0]!.q : row.seq + 1
  const seats = (JSON.parse(row.seats) as NetSeat[]).map((s, i) => { const p = ps.find(x => x.seat === i); return { did: p?.did ?? s.did, persona: s.persona, status: p?.status ?? 'bot', human: !!s.did, auto: !!s.auto } })
  const fresh = since !== null && since >= firstQ - 1 && since <= row.seq
  return {
    id: row.id, status: row.status, n: row.n, owner: row.owner, me: ps.find(p => p.did === me && p.status !== 'declined' && p.status !== 'left' && p.status !== 'late')?.seat ?? -1,
    seats, g: JSON.parse(row.state) as Game, seq: row.seq, version: row.version, deadline: row.deadline, created: row.created_at, inviteUntil: row.created_at + PCH_INVITE_MS,
    events: fresh ? log.filter(e => e.q > since!) : null
  }
}

async function mine(env: Env, id: string, did: string) {
  const row = await getGame(env, id)
  if (!row) fail(404, 'not_found')
  const ps = await players(env, id)
  if (!ps.some(p => p.did === did && ['owner', 'invited', 'joined', 'late'].includes(p.status))) fail(404, 'not_found')
  return { row: row!, ps }
}

const netFail = (e: unknown): never => { if (e instanceof NetError) fail(409, e.message); throw e }

export function pchRoutes(route: (m: string, p: string, h: Handler, who?: 'public' | 'user' | 'member') => void, deps: PchDeps) {
  route('GET', '/api/parchis', async ({ env, me, now }) => {
    const rows = await all<GameRow & { mystatus: string; myseat: number }>(env.DB, `SELECT g.*, p.status mystatus, p.seat myseat FROM pch_players p JOIN pch_games g ON g.id=p.game_id WHERE p.did=? AND p.status IN ${LIVE} ORDER BY g.updated_at DESC LIMIT 30`, me.did)
    let changed = false
    for (const r of rows.slice(0, 6)) if (await pchDue(env, deps, r, now)) changed = true
    const list = changed ? await all<GameRow & { mystatus: string; myseat: number }>(env.DB, `SELECT g.*, p.status mystatus, p.seat myseat FROM pch_players p JOIN pch_games g ON g.id=p.game_id WHERE p.did=? AND p.status IN ${LIVE} ORDER BY g.updated_at DESC LIMIT 30`, me.did) : rows
    return json(list.filter(r => (r.mystatus !== 'invited' || r.status === 'invite') && (r.mystatus !== 'late' || r.status === 'play')).map(r => ({ id: r.id, status: r.status, n: r.n, owner: r.owner, mine: r.mystatus, seat: r.myseat, seats: JSON.parse(r.seats) as NetSeat[], turn: r.turn_did, myTurn: r.turn_did === me.did, winner: r.winner, deadline: r.deadline, inviteUntil: r.created_at + PCH_INVITE_MS, at: r.updated_at })))
  })

  route('POST', '/api/parchis', async ({ env, req, me, now }) => {
    const b = await body(req)
    const n = Number(b.n), dids = Array.isArray(b.dids) ? [...new Set(b.dids.filter((x: unknown) => typeof x === 'string'))] as string[] : []
    if (![2, 3, 4].includes(n) || !dids.length || dids.length > n - 1 || dids.includes(me.did)) fail(400, 'bad_request')
    for (const d of dids) if (!(await deps.isMatch(env, me.did, d))) fail(404, 'not_found')
    await limit(env, 'pchnew:' + me.did, 20, DAY)
    const open = await first<{ k: number }>(env.DB, "SELECT COUNT(*) k FROM pch_games WHERE owner=? AND status IN ('invite','play')", me.did)
    if ((open?.k ?? 0) >= MAX_OPEN) fail(429, 'pch_limit')
    const id = randomId(9)
    const seats: NetSeat[] = [{ did: me.did, persona: null }, ...dids.map(d => ({ did: d, persona: null })), ...Array.from({ length: n - 1 - dids.length }, () => ({ did: null, persona: null }))]
    const g = newGame(n as 2 | 3 | 4)
    await env.DB.batch([
      stmt(env.DB, "INSERT INTO pch_games(id,owner,status,n,seats,state,created_at,updated_at) VALUES(?,?,'invite',?,?,?,?,?)", id, me.did, n, JSON.stringify(seats), JSON.stringify(g), now, now),
      stmt(env.DB, "INSERT INTO pch_players VALUES(?,0,?,'owner')", id, me.did),
      ...dids.map((d, i) => stmt(env.DB, "INSERT INTO pch_players VALUES(?,?,?,'invited')", id, i + 1, d))
    ])
    for (const d of dids) { await deps.addAlert(env, d, 'pchinv', now, id); await deps.notify(env, d, now) }
    return json({ id })
  })

  route('GET', '/api/parchis/:id', async ({ env, me, p, url, now }) => {
    let { row, ps } = await mine(env, p[0]!, me.did)
    if (await pchDue(env, deps, row, now)) ({ row, ps } = await mine(env, p[0]!, me.did))
    const s = url.searchParams.get('since')
    return json(view(row, ps, me.did, s !== null && /^\d+$/.test(s) ? Number(s) : null))
  })

  route('POST', '/api/parchis/:id/answer', async ({ env, req, me, p, now }) => {
    const { row, ps } = await mine(env, p[0]!, me.did)
    const pl = ps.find(x => x.did === me.did)!
    const yes = (await body(req)).accept === true
    if (row.status === 'play' && pl.status === 'late') {
      if (yes && !(await deps.isMatch(env, row.owner, me.did))) fail(409, 'answered')
      if (yes) {
        const seats = JSON.parse(row.seats) as NetSeat[]
        seats[pl.seat] = { did: me.did, persona: null }
        await save(env, deps, row, seats, advance({ g: JSON.parse(row.state), events: [], seq: row.seq }, seats, dice, rand), now, me.did)
      }
      await run(env.DB, 'UPDATE pch_players SET status=? WHERE game_id=? AND seat=?', yes ? 'joined' : 'declined', row.id, pl.seat)
      await run(env.DB, "DELETE FROM alerts WHERE did=? AND kind='pchinv' AND ref=?", me.did, row.id)
      await deps.addAlert(env, row.owner, yes ? 'pchyes' : 'pchno', now, row.id)
      if (yes) await deps.notify(env, row.owner, now)
      return json({ ok: true })
    }
    if (row.status !== 'invite' || pl.status !== 'invited') fail(409, 'answered')
    await run(env.DB, 'UPDATE pch_players SET status=? WHERE game_id=? AND seat=?', yes ? 'joined' : 'declined', row.id, pl.seat)
    await run(env.DB, "DELETE FROM alerts WHERE did=? AND kind='pchinv' AND ref=?", me.did, row.id)
    await deps.addAlert(env, row.owner, yes ? 'pchyes' : 'pchno', now, row.id)
    if (yes) await deps.notify(env, row.owner, now)
    const left = (await players(env, row.id)).filter(x => x.status === 'invited').length
    if (!left) await start(env, deps, (await getGame(env, row.id))!, now, me.did)
    return json({ ok: true })
  })

  route('POST', '/api/parchis/:id/start', async ({ env, me, p, now }) => {
    const { row } = await mine(env, p[0]!, me.did)
    if (row.owner !== me.did || row.status !== 'invite') fail(409, 'not_allowed')
    await start(env, deps, row, now, me.did)
    return json({ ok: true })
  })

  const act = (kind: 'roll' | 'move'): Handler => async ({ env, req, me, p, now }) => {
    const b = await body(req)
    const { row, ps } = await mine(env, p[0]!, me.did)
    if (row.status !== 'play') fail(409, 'not_playing')
    if (Number(b.v) !== row.version) fail(409, 'stale')
    const seats = JSON.parse(row.seats) as NetSeat[], g = JSON.parse(row.state) as Game
    let t: Turn
    try { t = kind === 'roll' ? humanRoll(g, seats, me.did, row.seq, dice, rand) : humanMove(g, seats, me.did, Number(b.piece), row.seq, dice, rand) } catch (e) { return netFail(e) }
    await save(env, deps, row, seats, t!, now, me.did)
    await run(env.DB, "DELETE FROM alerts WHERE did=? AND kind='pchturn' AND ref=?", me.did, row.id)
    const fresh = await mine(env, row.id, me.did)
    return json(view(fresh.row, fresh.ps, me.did, row.seq))
  }
  route('POST', '/api/parchis/:id/roll', act('roll'))
  route('POST', '/api/parchis/:id/move', act('move'))

  route('POST', '/api/parchis/:id/idle', async ({ env, me, p, now }) => {
    const { row, ps } = await mine(env, p[0]!, me.did)
    const seats = JSON.parse(row.seats) as NetSeat[], g = JSON.parse(row.state) as Game
    const seat = seats[g.turn]
    if (row.status !== 'play' || g.phase === 'over' || !seat?.did || seat.auto || seats.filter(x => x.did).length < 2 || now - row.updated_at < PCH_IDLE_MS) return json(view(row, ps, me.did, null))
    seat.auto = true
    await save(env, deps, row, seats, timeoutMove(g, seats, row.seq, dice, rand), now, null)
    const fresh = await mine(env, row.id, me.did)
    return json(view(fresh.row, fresh.ps, me.did, row.seq))
  })

  route('POST', '/api/parchis/:id/auto', async ({ env, req, me, p, now }) => {
    const b = await body(req)
    const { row, ps } = await mine(env, p[0]!, me.did)
    if (row.status !== 'play') fail(409, 'not_playing')
    const seats = JSON.parse(row.seats) as NetSeat[], g = JSON.parse(row.state) as Game
    const i = seats.findIndex(x => x.did === me.did)
    if (i < 0) fail(404, 'not_found')
    const on = b.on === true
    if ((!!seats[i]!.auto) === on) return json(view(row, ps, me.did, null))
    if (on) seats[i]!.auto = true; else delete seats[i]!.auto
    const t: Turn = on && g.phase !== 'over' && g.turn === i ? timeoutMove(g, seats, row.seq, dice, rand) : advance({ g, events: [], seq: row.seq }, seats, dice, rand)
    await save(env, deps, row, seats, t, now, me.did)
    const fresh = await mine(env, row.id, me.did)
    return json(view(fresh.row, fresh.ps, me.did, row.seq))
  })

  route('POST', '/api/parchis/:id/leave', async ({ env, me, p, now }) => {
    const { row, ps } = await mine(env, p[0]!, me.did)
    const pl = ps.find(x => x.did === me.did && ['owner', 'invited', 'joined', 'late'].includes(x.status))!
    if (pl.status === 'late') {
      await run(env.DB, "UPDATE pch_players SET status='declined' WHERE game_id=? AND seat=?", row.id, pl.seat)
      await run(env.DB, "DELETE FROM alerts WHERE did=? AND ref=? AND kind LIKE 'pch%'", me.did, row.id)
      return json({ ok: true })
    }
    if (row.status === 'invite' && row.owner === me.did) { await pchDelete(env, row.id); return json({ ok: true }) }
    if (row.status === 'invite') {
      await run(env.DB, "UPDATE pch_players SET status='declined' WHERE game_id=? AND seat=?", row.id, pl.seat)
      await run(env.DB, "DELETE FROM alerts WHERE did=? AND ref=? AND kind LIKE 'pch%'", me.did, row.id)
      if (!(await players(env, row.id)).some(x => x.status === 'invited')) await start(env, deps, (await getGame(env, row.id))!, now, me.did)
      return json({ ok: true })
    }
    await run(env.DB, "UPDATE pch_players SET status='left' WHERE game_id=? AND seat=?", row.id, pl.seat)
    await run(env.DB, "DELETE FROM alerts WHERE did=? AND ref=? AND kind LIKE 'pch%'", me.did, row.id)
    const seats = JSON.parse(row.seats) as NetSeat[]
    if (row.status === 'play') {
      seats[pl.seat] = { did: null, persona: substitute(seats) }
      if (!seats.some(s => s.did)) { await pchDelete(env, row.id); return json({ ok: true }) }
      await save(env, deps, row, seats, advance({ g: JSON.parse(row.state), events: [], seq: row.seq }, seats, dice, rand), now, me.did)
    }
    return json({ ok: true })
  })
}

export const pchDelete = (env: Env, id: string) => env.DB.batch([stmt(env.DB, 'DELETE FROM pch_players WHERE game_id=?', id), stmt(env.DB, 'DELETE FROM pch_games WHERE id=?', id), stmt(env.DB, "DELETE FROM alerts WHERE ref=? AND kind LIKE 'pch%'", id)])

export async function pchPass(env: Env, deps: PchDeps, now: number) {
  const due = await all<GameRow>(env.DB, "SELECT * FROM pch_games WHERE (status='play' AND deadline<=?1) OR (status='invite' AND created_at<=?2) LIMIT 60", now, now - PCH_INVITE_MS)
  for (const r of due) await pchDue(env, deps, r, now)
}

export const pchPurge = (env: Env, now: number) => [
  stmt(env.DB, "DELETE FROM pch_players WHERE game_id IN (SELECT id FROM pch_games WHERE (status='over' AND updated_at<?1) OR updated_at<?2)", now - 3 * DAY, now - 30 * DAY),
  stmt(env.DB, "DELETE FROM pch_games WHERE (status='over' AND updated_at<?1) OR updated_at<?2", now - 3 * DAY, now - 30 * DAY),
  stmt(env.DB, `DELETE FROM pch_players WHERE game_id IN (SELECT game_id FROM pch_players WHERE status IN ${LIVE} AND did NOT IN (SELECT did FROM profiles))`),
  stmt(env.DB, 'DELETE FROM pch_games WHERE id NOT IN (SELECT game_id FROM pch_players)')
]

export const pchErase = (env: Env, did: string) => [
  stmt(env.DB, 'DELETE FROM pch_games WHERE id IN (SELECT game_id FROM pch_players WHERE did=?)', did),
  stmt(env.DB, 'DELETE FROM pch_players WHERE game_id NOT IN (SELECT id FROM pch_games)')
]

export const pchBlock = (env: Env, a: string, b: string) => [
  stmt(env.DB, `DELETE FROM pch_games WHERE status<>'over' AND id IN (SELECT x.game_id FROM pch_players x JOIN pch_players y ON y.game_id=x.game_id WHERE x.did=?1 AND y.did=?2)`, a, b),
  stmt(env.DB, 'DELETE FROM pch_players WHERE game_id NOT IN (SELECT id FROM pch_games)')
]

export const pchPeek = async (env: Env, did: string) => !!(await first(env.DB, "SELECT 1 x FROM pch_games WHERE turn_did=? AND status='play' UNION ALL SELECT 1 FROM pch_players p JOIN pch_games g ON g.id=p.game_id WHERE p.did=? AND p.status='invited' AND g.status='invite' LIMIT 1", did, did))
