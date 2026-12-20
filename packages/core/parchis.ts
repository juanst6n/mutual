export const CIRCUIT = 68
export const LANE_START = 64
export const LANE_END = 70
export const META = 71
export const MAX_TRIES = 3
export const MAX_DOUBLES = 3
export const BONUS_CAPTURE = 20
export const BONUS_GOAL = 10
export const START = [5, 22, 39, 56] as const
export const SAFE: ReadonlySet<number> = new Set([5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68])
export const SEAT_COLORS: Record<2 | 3 | 4, readonly number[]> = { 2: [0, 2], 3: [0, 1, 2], 4: [0, 1, 2, 3] }
export const COLOR_NAMES = ['red', 'blue', 'yellow', 'green'] as const
export const USE_SUM = 2
export const USE_BONUS = 3

export type Phase = 'roll' | 'move' | 'bonus' | 'over'

export interface Game {
  n: number
  colors: number[]
  pos: number[][]
  at: number[][]
  stamp: number
  turn: number
  phase: Phase
  rolled: number[]
  dice: number[]
  double: boolean
  doubles: number
  tries: number
  last: number
  bonus: number
  winner: number
  ban?: number
}

export interface Occupant { seat: number; piece: number }

export const token = (piece: number, use: number) => piece + 4 * use
export const tokenPiece = (t: number) => t % 4
export const tokenUse = (t: number) => Math.floor(t / 4)

export const square = (color: number, p: number): number => p >= 0 && p < LANE_START ? ((START[color]! - 1 + p) % CIRCUIT) + 1 : 0

export function newGame(n: 2 | 3 | 4): Game {
  const colors = [...SEAT_COLORS[n]]
  return {
    n, colors,
    pos: colors.map(() => [-1, -1, -1, -1]),
    at: colors.map(() => [0, 0, 0, 0]),
    stamp: 0, turn: 0, phase: 'roll', rolled: [], dice: [], double: false, doubles: 0, tries: 0, last: -1, bonus: 0, winner: -1, ban: -1,
  }
}

export const clone = (g: Game): Game => ({ ...g, colors: g.colors.slice(), pos: g.pos.map(r => r.slice()), at: g.at.map(r => r.slice()), rolled: g.rolled.slice(), dice: g.dice.slice() })

export function cell(g: Game, seat: number, p: number): Occupant[] {
  const out: Occupant[] = []
  if (p < 0 || p >= META) return out
  if (p < LANE_START) {
    const sq = square(g.colors[seat]!, p)
    for (let s = 0; s < g.n; s++) for (let i = 0; i < 4; i++) {
      const q = g.pos[s]![i]!
      if (q >= 0 && q < LANE_START && square(g.colors[s]!, q) === sq) out.push({ seat: s, piece: i })
    }
  } else for (let i = 0; i < 4; i++) if (g.pos[seat]![i] === p) out.push({ seat, piece: i })
  return out
}

export function inBarrier(g: Game, seat: number, p: number): boolean {
  const o = cell(g, seat, p)
  return o.length === 2 && o[0]!.seat === seat && o[1]!.seat === seat
}

export function inPair(g: Game, seat: number, p: number): boolean {
  return p >= 0 && p < META && cell(g, seat, p).length === 2
}

export function reach(g: Game, seat: number, from: number, steps: number): boolean {
  const to = from + steps
  if (steps < 1 || from < 0 || to > META) return false
  for (let k = from + 1; k <= to; k++) {
    if (k === META) break
    if (cell(g, seat, k).length >= 2) return false
  }
  return true
}

export function canExit(g: Game, seat: number): boolean {
  const o = cell(g, seat, 0)
  if (o.length < 2) return true
  return o.some(x => x.seat !== seat)
}

const homePiece = (g: Game, seat: number) => g.pos[seat]!.indexOf(-1)
const onBoard = (p: number) => p >= 0 && p < META

export function legalMoves(g: Game): number[] {
  const s = g.turn, pcs = g.pos[s]!, all = [0, 1, 2, 3]
  if (g.phase === 'bonus') return all.filter(i => onBoard(pcs[i]!) && reach(g, s, pcs[i]!, g.bonus)).map(i => token(i, USE_BONUS))
  if (g.phase !== 'move') return []
  const h = homePiece(g, s), exitOk = h >= 0 && canExit(g, s)
  const uses = g.dice.length === 2 && g.dice[0] === g.dice[1] ? [0] : g.dice.map((_, i) => i)
  const exits: number[] = []
  if (exitOk) {
    for (const u of uses) if (g.dice[u] === 5) exits.push(token(h, u))
    if (!exits.length && g.dice.length === 2 && g.dice[0]! + g.dice[1]! === 5) exits.push(token(h, USE_SUM))
  }
  if (exits.length) return exits
  let out: number[] = []
  for (const u of uses) for (const i of all) if (onBoard(pcs[i]!) && reach(g, s, pcs[i]!, g.dice[u]!)) out.push(token(i, u))
  if (g.double && g.dice.length === 2) {
    const open = out.filter(t => inPair(g, s, pcs[tokenPiece(t)]!))
    if (open.length) out = open
  }
  if (g.double && (g.ban ?? -1) >= 0) out = out.filter(t => tokenPiece(t) !== g.ban)
  return out
}

function pass(x: Game): Game {
  x.turn = (x.turn + 1) % x.n
  x.phase = 'roll'
  x.rolled = []; x.dice = []; x.double = false; x.doubles = 0; x.tries = 0; x.last = -1; x.bonus = 0; x.ban = -1
  return x
}

function proceed(x: Game): Game {
  x.bonus = 0
  if (x.dice.length) { x.phase = 'move'; if (legalMoves(x).length) return x; x.dice = [] }
  if (x.double) { x.phase = 'roll'; x.rolled = []; x.dice = []; return x }
  return pass(x)
}

const valid = (d: number) => Number.isInteger(d) && d >= 1 && d <= 6

export function roll(g: Game, a: number, b: number): Game {
  if (g.phase !== 'roll') throw new Error('phase')
  if (!valid(a) || !valid(b)) throw new Error('die')
  const x = clone(g), pcs = x.pos[x.turn]!
  x.rolled = [a, b]
  x.double = a === b
  x.ban = -1
  if (pcs.every(p => p === -1) && a !== 5 && b !== 5 && a + b !== 5) {
    x.tries++; x.double = false
    return x.tries >= MAX_TRIES ? pass(x) : x
  }
  if (x.double) {
    x.doubles++
    if (x.doubles >= MAX_DOUBLES) {
      const lp = x.last >= 0 ? pcs[x.last]! : -1
      if (lp >= 0 && lp < LANE_START) pcs[x.last] = -1
      return pass(x)
    }
  }
  x.dice = [a, b]
  x.phase = 'move'
  if (!legalMoves(x).length) { x.dice = []; return x.double ? (x.phase = 'roll', x.rolled = [], x) : pass(x) }
  return x
}

export function play(g: Game, tk: number): Game {
  if (!legalMoves(g).includes(tk)) throw new Error('illegal')
  const x = clone(g), s = x.turn, pcs = x.pos[s]!
  const piece = tokenPiece(tk), use = tokenUse(tk), inBonus = use === USE_BONUS
  const from = pcs[piece]!
  if (g.double && !inBonus && g.dice.length === 2 && from >= 0 && from < META && inBarrier(g, s, from)) {
    const mate = cell(g, s, from).find(o => o.piece !== piece)
    x.ban = mate ? mate.piece : -1
  }
  let captured = false
  const home = (o: Occupant) => { x.pos[o.seat]![o.piece] = -1 }
  if (from === -1) {
    const o = cell(x, s, 0)
    if (o.length === 2) {
      const riv = o.filter(q => q.seat !== s).sort((a, b) => x.at[b.seat]![b.piece]! - x.at[a.seat]![a.piece]!)[0]
      if (riv) { home(riv); captured = true }
    }
    pcs[piece] = 0
  } else {
    const steps = inBonus ? x.bonus : x.dice[use]!
    const to = from + steps
    pcs[piece] = to
    if (to < LANE_START && !SAFE.has(square(x.colors[s]!, to))) {
      const riv = cell(x, s, to).filter(q => q.seat !== s)
      if (riv.length === 1) { home(riv[0]!); captured = true }
    }
  }
  if (!inBonus) { if (use === USE_SUM) x.dice = []; else x.dice.splice(use, 1) }
  x.at[s]![piece] = ++x.stamp
  x.last = piece
  if (pcs.every(p => p === META)) { x.phase = 'over'; x.winner = s; x.bonus = 0; x.dice = []; return x }
  if (inBonus) return proceed(x)
  const amount = captured ? BONUS_CAPTURE : pcs[piece] === META ? BONUS_GOAL : 0
  if (amount) {
    x.bonus = amount; x.phase = 'bonus'
    if (legalMoves(x).length) return x
  }
  return proceed(x)
}

export function autoPick(g: Game): number {
  const m = legalMoves(g)
  if (!m.length) return -1
  const pcs = g.pos[g.turn]!
  return m.slice().sort((a, b) => pcs[tokenPiece(b)]! - pcs[tokenPiece(a)]! || a - b)[0]!
}

export function pieceCount(g: Game): number {
  return g.pos.reduce((a, r) => a + r.length, 0)
}

export function make(n: 2 | 3 | 4, pos: Record<number, number[]>, over: Partial<Game> = {}): Game {
  const g = newGame(n)
  for (const [s, r] of Object.entries(pos)) g.pos[Number(s)] = r.slice()
  return { ...g, ...over }
}

export const isGame = (g: unknown): g is Game => {
  const x = g as Game
  return !!x && Array.isArray(x.dice) && Array.isArray(x.rolled) && typeof x.double === 'boolean' && Array.isArray(x.pos)
}
