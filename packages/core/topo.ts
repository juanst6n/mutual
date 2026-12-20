export type Trait = [color: number, glasses: number, hat: number, antennae: number, freckles: number, tongue: number, neck: number]

export const COLORS = ['pink', 'blue', 'green', 'yellow'] as const

export const CAST: { name: string; t: Trait }[] = [
  { name: 'Nube', t: [0, 0, 0, 0, 0, 1, 1] }, { name: 'Chispa', t: [0, 0, 0, 0, 1, 0, 0] }, { name: 'Pompón', t: [0, 0, 1, 0, 1, 0, 1] },
  { name: 'Lima', t: [0, 0, 1, 1, 1, 1, 0] }, { name: 'Brisa', t: [0, 1, 0, 0, 0, 0, 2] }, { name: 'Coco', t: [0, 1, 1, 1, 0, 1, 0] },
  { name: 'Gominola', t: [1, 0, 0, 1, 0, 0, 0] }, { name: 'Mora', t: [1, 0, 0, 1, 1, 1, 2] }, { name: 'Píxel', t: [1, 0, 1, 1, 1, 0, 1] },
  { name: 'Burbuja', t: [1, 1, 0, 0, 1, 1, 0] }, { name: 'Trufa', t: [1, 1, 1, 0, 0, 1, 1] }, { name: 'Kiwi', t: [1, 1, 1, 1, 0, 0, 2] },
  { name: 'Canela', t: [2, 0, 0, 1, 0, 0, 1] }, { name: 'Bruma', t: [2, 0, 1, 0, 1, 1, 2] }, { name: 'Miga', t: [2, 0, 1, 1, 0, 0, 2] },
  { name: 'Nácar', t: [2, 1, 0, 1, 1, 1, 0] }, { name: 'Olivo', t: [2, 1, 1, 0, 1, 0, 1] }, { name: 'Pimienta', t: [2, 1, 1, 1, 0, 1, 0] },
  { name: 'Ramita', t: [3, 0, 0, 0, 0, 1, 1] }, { name: 'Sésamo', t: [3, 0, 1, 0, 0, 0, 2] }, { name: 'Tofu', t: [3, 1, 0, 0, 0, 0, 2] },
  { name: 'Uva', t: [3, 1, 0, 0, 1, 0, 0] }, { name: 'Vainilla', t: [3, 1, 0, 1, 1, 1, 1] }, { name: 'Yuzu', t: [3, 1, 1, 1, 1, 1, 2] }
]
export const N = CAST.length

export const QUESTIONS = ['pink', 'blue', 'green', 'yellow', 'glasses', 'hat', 'antennae', 'freckles', 'tongue', 'scarf', 'bow'] as const
export type Question = typeof QUESTIONS[number]
export const GROUPS: { id: string; qs: Question[] }[] = [
  { id: 'color', qs: ['pink', 'blue', 'green', 'yellow'] },
  { id: 'face', qs: ['glasses', 'freckles', 'tongue'] },
  { id: 'head', qs: ['hat', 'antennae'] },
  { id: 'neck', qs: ['scarf', 'bow'] }
]

export const isQuestion = (q: unknown): q is Question => typeof q === 'string' && (QUESTIONS as readonly string[]).includes(q)

export function has(card: number, q: Question): boolean {
  const t = CAST[card]!.t
  switch (q) {
    case 'pink': return t[0] === 0
    case 'blue': return t[0] === 1
    case 'green': return t[0] === 2
    case 'yellow': return t[0] === 3
    case 'glasses': return t[1] === 1
    case 'hat': return t[2] === 1
    case 'antennae': return t[3] === 1
    case 'freckles': return t[4] === 1
    case 'tongue': return t[5] === 1
    case 'scarf': return t[6] === 1
    case 'bow': return t[6] === 2
  }
}

export interface Move { p: 0 | 1; k: 'ask' | 'guess' | 'miss'; q?: Question; c?: number; yes?: boolean }
export interface Game {
  v: 1
  secret: [number, number]
  first: 0 | 1
  turn: 0 | 1
  down: [number[], number[]]
  moves: Move[]
  final: -1 | 0 | 1
  winner: -1 | 0 | 1 | 2
  misses: [number, number]
}

export const other = (p: 0 | 1): 0 | 1 => (p === 0 ? 1 : 0)

export function newGame(rand: () => number, first?: 0 | 1): Game {
  const pick = () => Math.min(N - 1, Math.floor(rand() * N))
  const f = first ?? (rand() < 0.5 ? 0 : 1)
  return { v: 1, secret: [pick(), pick()], first: f, turn: f, down: [[], []], moves: [], final: -1, winner: -1, misses: [0, 0] }
}

export class TopoError extends Error { constructor(public code: string) { super(code) } }

const clone = (g: Game): Game => ({ ...g, secret: [...g.secret] as [number, number], down: [[...g.down[0]], [...g.down[1]]], moves: [...g.moves], misses: [...g.misses] as [number, number] })

export const alive = (g: Game, p: 0 | 1): number[] => Array.from({ length: N }, (_, i) => i).filter(i => !g.down[p].includes(i))

function pass(g: Game, p: 0 | 1) {
  if (g.final !== -1 && p !== g.final) { g.winner = g.final; g.turn = g.final; return }
  g.turn = other(p)
}

export function ask(g0: Game, p: 0 | 1, q: Question): Game {
  if (g0.winner !== -1) throw new TopoError('over')
  if (g0.turn !== p) throw new TopoError('turn')
  if (!isQuestion(q)) throw new TopoError('bad')
  const g = clone(g0)
  const yes = has(g.secret[other(p)], q)
  for (const i of alive(g, p)) if (has(i, q) !== yes) g.down[p].push(i)
  g.down[p].sort((a, b) => a - b)
  g.moves.push({ p, k: 'ask', q, yes })
  pass(g, p)
  return g
}

export function guess(g0: Game, p: 0 | 1, c: number): Game {
  if (g0.winner !== -1) throw new TopoError('over')
  if (g0.turn !== p) throw new TopoError('turn')
  if (!Number.isInteger(c) || c < 0 || c >= N || g0.down[p].includes(c)) throw new TopoError('bad')
  const g = clone(g0)
  const right = g.secret[other(p)] === c
  g.moves.push({ p, k: 'guess', c, yes: right })
  if (right) {
    if (g.final !== -1) { g.winner = 2; return g }
    if (p === g.first) { g.final = p; g.turn = other(p); return g }
    g.winner = p
    return g
  }
  g.down[p].push(c)
  g.down[p].sort((a, b) => a - b)
  pass(g, p)
  return g
}

export function miss(g0: Game, limit = 3): Game {
  if (g0.winner !== -1) throw new TopoError('over')
  const g = clone(g0), p = g.turn
  g.misses[p]++
  g.moves.push({ p, k: 'miss' })
  if (g.misses[p] >= limit) { g.winner = other(p); return g }
  pass(g, p)
  return g
}

export function isGame(x: unknown): x is Game {
  const g = x as Game
  const seat = (v: unknown) => v === 0 || v === 1
  const card = (v: unknown) => Number.isInteger(v) && (v as number) >= 0 && (v as number) < N
  return !!g && g.v === 1 && Array.isArray(g.secret) && g.secret.length === 2 && g.secret.every(card) && seat(g.first) && seat(g.turn)
    && Array.isArray(g.down) && g.down.length === 2 && g.down.every(d => Array.isArray(d) && d.every(card)) && Array.isArray(g.moves)
    && [-1, 0, 1].includes(g.final) && [-1, 0, 1, 2].includes(g.winner) && Array.isArray(g.misses) && g.misses.length === 2
}

export interface View { mine: number; down: number[]; moves: Move[]; me: 0 | 1; turn: 0 | 1; final: -1 | 0 | 1; winner: -1 | 0 | 1 | 2; first: 0 | 1; theirs: number | null; rivalLeft: number }

export function view(g: Game, me: 0 | 1): View {
  const over = g.winner !== -1
  return { mine: g.secret[me], down: g.down[me], moves: g.moves, me, turn: g.turn, final: g.final, winner: g.winner, first: g.first, theirs: over ? g.secret[other(me)] : null, rivalLeft: N - g.down[other(me)].length }
}

export type Persona = 'pipo' | 'mika' | 'lola'
export const PERSONAS: Persona[] = ['lola', 'pipo', 'mika']

export interface BotSight { alive: number[]; asked: Question[]; mustGuess: boolean; rival: number }

export const sight = (g: Game, p: 0 | 1): BotSight => ({ alive: alive(g, p), asked: g.moves.filter(m => m.p === p && m.k === 'ask').map(m => m.q!), mustGuess: g.final !== -1 && g.final !== p, rival: alive(g, other(p)).length })

export type BotAction = { k: 'ask'; q: Question } | { k: 'guess'; c: number }

export function botAct(s: BotSight, persona: Persona, rand: () => number): BotAction {
  const cand = s.alive
  const pickOne = <T>(xs: T[]) => xs[Math.min(xs.length - 1, Math.floor(rand() * xs.length))]!
  if (cand.length === 1 || s.mustGuess) return { k: 'guess', c: pickOne(cand) }
  const split = QUESTIONS.map(q => { const yes = cand.filter(c => has(c, q)).length; return { q, yes, worst: Math.max(yes, cand.length - yes) } })
  const useful = split.filter(x => x.yes > 0 && x.yes < cand.length)
  if (!useful.length) return { k: 'guess', c: pickOne(cand) }
  if (persona === 'lola') {
    if ((cand.length === 2 && s.rival <= 2) || (cand.length <= 3 && s.rival === 1)) return { k: 'guess', c: pickOne(cand) }
    const best = Math.min(...useful.map(x => x.worst))
    return { k: 'ask', q: pickOne(useful.filter(x => x.worst === best)).q }
  }
  if (persona === 'mika') {
    if (cand.length === 2 && s.rival <= 2) return { k: 'guess', c: pickOne(cand) }
    const sorted = [...useful].sort((a, b) => a.worst - b.worst)
    return { k: 'ask', q: pickOne(sorted.slice(0, Math.max(1, Math.ceil(sorted.length / 2)))).q }
  }
  if (cand.length <= 4 && rand() < 0.35) return { k: 'guess', c: pickOne(cand) }
  const fresh = QUESTIONS.filter(q => !s.asked.includes(q))
  if (rand() < 0.5 && fresh.length) return { k: 'ask', q: pickOne(fresh) }
  return { k: 'ask', q: pickOne(useful).q }
}

export function botPlay(g: Game, p: 0 | 1, persona: Persona, rand: () => number): Game {
  const a = botAct(sight(g, p), persona, rand)
  return a.k === 'ask' ? ask(g, p, a.q) : guess(g, p, a.c)
}
