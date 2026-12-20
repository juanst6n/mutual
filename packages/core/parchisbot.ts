import { CIRCUIT, LANE_START, META, SAFE, clone, inBarrier, legalMoves, play, square, tokenPiece, type Game } from './parchis.ts'

export type Persona = 'pipo' | 'mika' | 'lola'

interface Weights { capture: number; goal: number; progress: number; risk: number; safe: number; barrier: number; exit: number; escape: number }

export const PERSONAS: Record<Persona, Weights> = {
  pipo: { capture: 100, goal: 60, progress: 3, risk: 10, safe: 5, barrier: 5, exit: 25, escape: 5 },
  mika: { capture: 40, goal: 60, progress: 1.5, risk: 60, safe: 30, barrier: 20, exit: 20, escape: 30 },
  lola: { capture: 70, goal: 70, progress: 2.5, risk: 35, safe: 15, barrier: 12, exit: 30, escape: 15 },
}

export function threats(g: Game, seat: number, p: number): number {
  if (p < 0 || p >= LANE_START) return 0
  const sq = square(g.colors[seat]!, p)
  if (SAFE.has(sq) || inBarrier(g, seat, p)) return 0
  let n = 0
  for (let s = 0; s < g.n; s++) {
    if (s === seat) continue
    for (let i = 0; i < 4; i++) {
      const rp = g.pos[s]![i]!
      if (rp < 0 || rp >= LANE_START) continue
      const d = (sq - square(g.colors[s]!, rp) + CIRCUIT) % CIRCUIT
      if (d >= 1 && d <= 12 && rp + d < LANE_START) n++
    }
  }
  return n
}

function rivalsHome(g: Game, seat: number): number {
  let n = 0
  for (let s = 0; s < g.n; s++) if (s !== seat) for (const p of g.pos[s]!) if (p === -1) n++
  return n
}

export function scoreMove(g: Game, tk: number, who: Persona): number {
  const w = PERSONAS[who], seat = g.turn, piece = tokenPiece(tk)
  const from = g.pos[seat]![piece]!
  const after = play(clone(g), tk)
  const to = after.pos[seat]![piece]!
  const captured = rivalsHome(after, seat) - rivalsHome(g, seat)
  const goal = to === META ? 1 : 0
  const progress = from === -1 ? 1 : to - from
  const safe = to >= LANE_START && to < META ? 1 : to >= 0 && to < LANE_START && SAFE.has(square(g.colors[seat]!, to)) ? 1 : 0
  const risk = threats(after, seat, to)
  const was = from >= 0 ? threats(g, seat, from) : 0
  const barrier = to >= 0 && to < META && inBarrier(after, seat, to) ? 1 : 0
  return w.capture * captured + w.goal * goal + w.progress * progress + w.safe * safe + w.barrier * barrier + (from === -1 ? w.exit : 0) - w.risk * risk + (was > 0 && risk === 0 ? w.escape : 0)
}

export function choose(g: Game, who: Persona, rand: () => number): number {
  const m = legalMoves(g)
  if (!m.length) return -1
  if (m.length === 1) return m[0]!
  const sc = m.map(i => scoreMove(g, i, who))
  const best = Math.max(...sc)
  const top = m.filter((_, k) => sc[k]! >= best - 1e-9)
  return top[Math.floor(rand() * top.length) % top.length]!
}
