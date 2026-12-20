import { autoPick, legalMoves, play, roll, type Game } from './parchis.ts'
import { choose, type Persona } from './parchisbot.ts'

export interface Ev { q: number; s: number; k: 'r' | 'm'; v: number }
export interface NetSeat { did: string | null; persona: Persona | null; auto?: boolean }
export interface Turn { g: Game; events: Ev[]; seq: number }

export const BOT_ORDER: Persona[] = ['lola', 'pipo', 'mika']
const SUBST: Persona[] = ['lola', 'mika', 'pipo']
export const LOG_MAX = 400
export const STEP_LIMIT = 800

export const botsFor = (k: number): Persona[] => BOT_ORDER.slice(0, Math.max(0, Math.min(3, k)))
export function substitute(seats: NetSeat[]): Persona {
  const used = new Set(seats.map(s => s.persona).filter(Boolean))
  return SUBST.find(p => !used.has(p)) ?? 'lola'
}
export function womenFirst(seats: NetSeat[]): NetSeat[] {
  const bots = seats.filter(s => !s.did)
  const order = botsFor(bots.length)
  let i = 0
  return seats.map(s => s.did ? s : { did: null, persona: order[i++]! })
}

function push(t: Turn, s: number, k: 'r' | 'm', v: number) { t.seq++; t.events.push({ q: t.seq, s, k, v }) }

export function advance(t: Turn, seats: NetSeat[], dice: () => number, rand: () => number): Turn {
  for (let n = 0; n < STEP_LIMIT && t.g.phase !== 'over'; n++) {
    const s = t.g.turn, seat = seats[s]!, bot = !seat.did || !!seat.auto
    if (t.g.phase === 'roll') {
      if (!bot) break
      const a = dice(), b = dice(); t.g = roll(t.g, a, b); push(t, s, 'r', a * 10 + b)
      continue
    }
    const m = legalMoves(t.g)
    const pick = bot ? choose(t.g, seat.persona ?? 'lola', rand) : m.length === 1 ? m[0]! : -1
    if (pick < 0) break
    t.g = play(t.g, pick); push(t, s, 'm', pick)
  }
  return t
}

export class NetError extends Error {}
const turnOf = (g: Game, seats: NetSeat[], did: string) => {
  if (g.phase === 'over') throw new NetError('over')
  if (seats[g.turn]?.did !== did) throw new NetError('not_your_turn')
}

export function humanRoll(g: Game, seats: NetSeat[], did: string, seq: number, dice: () => number, rand: () => number): Turn {
  turnOf(g, seats, did)
  if (g.phase !== 'roll') throw new NetError('phase')
  const t: Turn = { g, events: [], seq }
  const a = dice(), b = dice(), s = g.turn
  t.g = roll(g, a, b); push(t, s, 'r', a * 10 + b)
  return advance(t, seats, dice, rand)
}

export function humanMove(g: Game, seats: NetSeat[], did: string, piece: number, seq: number, dice: () => number, rand: () => number): Turn {
  turnOf(g, seats, did)
  if (!Number.isInteger(piece) || !legalMoves(g).includes(piece)) throw new NetError('illegal')
  const t: Turn = { g, events: [], seq }, s = g.turn
  t.g = play(g, piece); push(t, s, 'm', piece)
  return advance(t, seats, dice, rand)
}

export function timeoutMove(g: Game, seats: NetSeat[], seq: number, dice: () => number, rand: () => number): Turn {
  const t: Turn = { g, events: [], seq }
  if (g.phase === 'over' || !seats[g.turn]?.did) return advance(t, seats, dice, rand)
  const s = g.turn
  if (t.g.phase === 'roll') { const a = dice(), b = dice(); t.g = roll(t.g, a, b); push(t, s, 'r', a * 10 + b) }
  for (let k = 0; k < 8 && (t.g.phase === 'move' || t.g.phase === 'bonus') && t.g.turn === s; k++) { const p = autoPick(t.g); if (p < 0) break; t.g = play(t.g, p); push(t, s, 'm', p) }
  return advance(t, seats, dice, rand)
}

export function replay(g: Game, events: Ev[]): Game {
  let x = g
  for (const e of events) x = e.k === 'r' ? roll(x, Math.floor(e.v / 10), e.v % 10) : play(x, e.v)
  return x
}

export const trimLog = (log: Ev[]) => log.length > LOG_MAX ? log.slice(log.length - LOG_MAX) : log
