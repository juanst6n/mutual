import { describe, expect, it } from 'vitest'
import { META, LANE_START, SAFE, START, USE_BONUS, USE_SUM, autoPick, canExit, clone, legalMoves, make, newGame, pieceCount, play, roll, square, token, tokenPiece, type Game } from '../packages/core/parchis.ts'
import { PERSONAS, choose, threats, type Persona } from '../packages/core/parchisbot.ts'
import { cryptoDice, seededDice, seededRandom, sequenceDice } from '../packages/core/dice.ts'

const T = token
const sorted = (a: number[]) => a.slice().sort((x, y) => x - y)

describe('parchís: tablero', () => {
  it('seguros y salidas del tablero español de 68 casillas', () => {
    expect([...SAFE].sort((a, b) => a - b)).toEqual([5, 12, 17, 22, 29, 34, 39, 46, 51, 56, 63, 68])
    expect([...START]).toEqual([5, 22, 39, 56])
  })
  it('cada color recorre 64 casillas del circuito y entra por su seguro', () => {
    for (let c = 0; c < 4; c++) {
      const seen = new Set<number>()
      for (let p = 0; p < LANE_START; p++) seen.add(square(c, p))
      expect(seen.size).toBe(64)
      expect(square(c, 0)).toBe(START[c])
    }
    expect([0, 1, 2, 3].map(c => square(c, 63))).toEqual([68, 17, 34, 51])
  })
  it('colores por número de jugadores', () => {
    expect(newGame(2).colors).toEqual([0, 2])
    expect(newGame(4).colors).toEqual([0, 1, 2, 3])
    expect(pieceCount(newGame(3))).toBe(12)
  })
})

describe('parchís: salida', () => {
  it('con un 5 en un dado sacar ficha es obligatorio y el otro dado se juega después', () => {
    const g = roll(make(2, { 0: [10, -1, -1, -1] }), 5, 3)
    expect(legalMoves(g)).toEqual([T(1, 0)])
    const h = play(g, T(1, 0))
    expect(h.pos[0]).toEqual([10, 0, -1, -1])
    expect(h.dice).toEqual([3])
    expect(sorted(legalMoves(h))).toEqual([T(0, 0), T(1, 0)])
  })
  it('si los dados suman 5 también se sale, usando los dos', () => {
    const g = roll(make(2, { 0: [10, -1, -1, -1] }), 2, 3)
    expect(legalMoves(g)).toEqual([T(1, USE_SUM)])
    const h = play(g, T(1, USE_SUM))
    expect(h.pos[0]).toEqual([10, 0, -1, -1])
    expect(h.turn).toBe(1)
  })
  it('un doble 5 saca dos fichas y repite tirada', () => {
    let g = roll(newGame(2), 5, 5)
    expect(legalMoves(g)).toEqual([T(0, 0)])
    g = play(g, T(0, 0))
    expect(legalMoves(g)).toEqual([T(1, 0)])
    g = play(g, T(1, 0))
    expect(g.pos[0]).toEqual([0, 0, -1, -1])
    expect([g.turn, g.phase, g.doubles]).toEqual([0, 'roll', 1])
  })
  it('con dobles hay que abrir la pareja aunque sea con ficha de otro color', () => {
    const base = make(2, { 0: [7, 30, 40, -1] })
    const q = Array.from({ length: 64 }, (_, k) => k).find(k => square(base.colors[1]!, k) === square(base.colors[0]!, 7))!
    base.pos[1] = [q, -1, -1, -1]
    const g = roll(base, 3, 3)
    expect(new Set(legalMoves(g).map(t => tokenPiece(t)))).toEqual(new Set([0]))
  })
  it('tres intentos para sacar un 5 con todas las fichas en casa', () => {
    let g = roll(newGame(2), 1, 2)
    expect([g.turn, g.tries]).toEqual([0, 1])
    g = roll(g, 6, 6)
    expect([g.turn, g.tries, g.doubles]).toEqual([0, 2, 0])
    g = roll(g, 4, 6)
    expect([g.turn, g.tries]).toEqual([1, 0])
  })
  it('con dos fichas propias en la salida no se puede salir', () => {
    const g = roll(make(2, { 0: [0, 0, -1, 30] }), 5, 1)
    expect(canExit(g, 0)).toBe(false)
    expect(legalMoves(g)).not.toContain(T(2, 0))
  })
})

describe('parchís: movimiento con dos dados', () => {
  it('cada dado mueve una ficha y se pueden usar los dos con la misma', () => {
    const g = roll(make(2, { 0: [10, 20, 30, 40] }), 3, 4)
    expect(legalMoves(g).length).toBe(8)
    const h = play(g, T(0, 1))
    expect(h.pos[0]![0]).toBe(14)
    expect(h.dice).toEqual([3])
    const k = play(h, T(0, 0))
    expect(k.pos[0]![0]).toBe(17)
    expect(k.turn).toBe(1)
  })
  it('el 6 vale 6', () => {
    const h = play(roll(make(2, { 0: [10, 20, 30, 40] }), 6, 1), T(3, 0))
    expect(h.pos[0]![3]).toBe(46)
  })
  it('con dobles se repite tirada', () => {
    let g = roll(make(2, { 0: [10, 20, 30, 40] }), 2, 2)
    g = play(g, T(0, 0)); g = play(g, T(1, 0))
    expect([g.turn, g.phase, g.doubles]).toEqual([0, 'roll', 1])
  })
  it('tres dobles seguidos: la última ficha movida vuelve a casa y acaba el turno', () => {
    let g = roll(make(2, { 0: [10, 20, 30, 40] }), 2, 2)
    g = play(play(g, T(0, 0)), T(0, 0))
    g = roll(g, 3, 3)
    g = play(play(g, T(2, 0)), T(2, 0))
    expect(g.pos[0]).toEqual([14, 20, 36, 40])
    g = roll(g, 4, 4)
    expect(g.pos[0]).toEqual([14, 20, -1, 40])
    expect([g.turn, g.doubles]).toEqual([1, 0])
  })
  it('tres dobles no devuelven una ficha del pasillo', () => {
    const g = roll(make(2, { 0: [10, 20, 30, 66] }, { doubles: 2, last: 3 }), 1, 1)
    expect(g.pos[0]).toEqual([10, 20, 30, 66])
    expect(g.turn).toBe(1)
  })
  it('sin movimiento posible con un dado se pierde ese dado', () => {
    const g = roll(make(2, { 0: [68, -1, -1, -1] }), 3, 6)
    expect(legalMoves(g)).toEqual([T(0, 0)])
    const h = play(g, T(0, 0))
    expect(h.pos[0]![0]).toBe(META)
    expect(h.turn).toBe(1)
  })
  it('meta con tirada exacta', () => {
    expect(roll(make(2, { 0: [68, -1, -1, -1] }), 4, 6).turn).toBe(1)
  })
})

describe('parchís: barreras', () => {
  it('dos fichas propias en cualquier casilla forman barrera que nadie atraviesa', () => {
    const g = roll(make(3, { 0: [18, -1, -1, -1], 1: [3, 3, -1, -1] }), 3, 4)
    expect(g.turn).toBe(1)
  })
  it('una barrera mixta en un seguro tampoco se atraviesa', () => {
    const g = roll(make(3, { 0: [4, -1, -1, -1], 1: [58, -1, -1, -1], 2: [41, -1, -1, -1] }), 3, 4)
    expect(g.turn).toBe(1)
    expect(g.pos[0]![0]).toBe(4)
  })
  it('con dobles hay que abrir barrera si se puede', () => {
    const g = roll(make(2, { 0: [10, 10, 3, -1] }), 2, 2)
    expect(sorted(legalMoves(g).map(tokenPiece))).toEqual([0, 1])
    const h = play(g, T(0, 0))
    expect(sorted(legalMoves(h).map(tokenPiece))).toEqual([0, 2])
  })
  it('sin dobles no es obligatorio abrirla', () => {
    const g = roll(make(2, { 0: [10, 10, 3, 40] }), 2, 3)
    expect(sorted([...new Set(legalMoves(g).map(tokenPiece))])).toEqual([0, 1, 2, 3])
  })
})

describe('parchís: capturas y bonificaciones', () => {
  it('comer da 20 antes de jugar el otro dado', () => {
    const g = roll(make(3, { 0: [10, 0, -1, -1], 2: [47, -1, -1, -1] }), 3, 1)
    const h = play(g, T(0, 0))
    expect(h.pos[2]![0]).toBe(-1)
    expect([h.phase, h.bonus]).toEqual(['bonus', 20])
    expect(sorted(legalMoves(h))).toEqual([T(0, USE_BONUS), T(1, USE_BONUS)])
    const k = play(h, T(1, USE_BONUS))
    expect(k.pos[0]).toEqual([13, 20, -1, -1])
    expect([k.phase, k.dice]).toEqual(['move', [1]])
  })
  it('una bonificación no encadena otra', () => {
    const g = roll(make(3, { 0: [10, 20, -1, -1], 1: [23, -1, -1, -1], 2: [47, -1, -1, -1] }), 3, 6)
    const h = play(g, T(0, 0))
    const k = play(h, T(1, USE_BONUS))
    expect(k.pos[1]![0]).toBe(-1)
    expect(k.phase).toBe('move')
  })
  it('llegar a meta da 10 para otra ficha', () => {
    const h = play(roll(make(2, { 0: [66, 0, 30, 40] }), 5, 1), T(0, 0))
    expect([h.phase, h.bonus]).toEqual(['bonus', 10])
  })
  it('en un seguro no se come', () => {
    const h = play(roll(make(3, { 0: [4, 20, -1, -1], 2: [41, -1, -1, -1] }), 3, 1), T(0, 0))
    expect(h.pos[2]![0]).toBe(41)
    expect(h.phase).toBe('move')
  })
  it('al salir con la salida llena se come a la rival más reciente', () => {
    const g = make(3, { 0: [34, -1, -1, -1], 1: [17, -1, -1, -1] }, { turn: 2 })
    g.at[0]![0] = 5; g.at[1]![0] = 3
    const h = play(roll(g, 5, 2), T(0, 0))
    expect(h.pos[0]![0]).toBe(-1)
    expect(h.pos[1]![0]).toBe(17)
    expect(h.phase).toBe('bonus')
  })
  it('las fichas del pasillo no se comen', () => {
    expect(threats(make(2, { 0: [66, -1, -1, -1], 1: [10, -1, -1, -1] }), 0, 66)).toBe(0)
  })
})

describe('parchís: final y robustez', () => {
  it('gana quien mete la cuarta ficha', () => {
    const h = play(roll(make(2, { 0: [META, META, META, 66] }), 5, 2), T(3, 0))
    expect([h.phase, h.winner]).toEqual(['over', 0])
    expect(legalMoves(h)).toEqual([])
  })
  it('rechaza jugadas y dados no válidos', () => {
    const g = roll(make(2, { 0: [10, 20, 30, 40] }), 3, 2)
    expect(() => play(g, 99)).toThrow()
    expect(() => roll(g, 2, 2)).toThrow()
    expect(() => roll(newGame(2), 7, 1)).toThrow()
    expect(() => roll(newGame(2), 1, 2.5)).toThrow()
  })
  it('se serializa y continúa igual', () => {
    const g = roll(make(2, { 0: [1, 10, 20, 30] }), 4, 2)
    const h = JSON.parse(JSON.stringify(g)) as Game
    expect(play(h, T(0, 0))).toEqual(play(g, T(0, 0)))
  })
  it('la jugada automática es legal', () => {
    const g = roll(make(2, { 0: [10, 20, 30, 40] }), 4, 1)
    expect(legalMoves(g)).toContain(autoPick(g))
    expect(autoPick(newGame(2))).toBe(-1)
  })
})

describe('parchís: máquinas', () => {
  it('eligen siempre jugadas legales', () => {
    const g = roll(make(3, { 0: [10, 4, -1, -1], 2: [47, 45, -1, -1] }), 3, 6)
    for (const p of ['pipo', 'mika', 'lola'] as Persona[]) expect(legalMoves(g)).toContain(choose(g, p, () => 0))
    expect(Object.keys(PERSONAS).sort()).toEqual(['lola', 'mika', 'pipo'])
  })
})

describe('dados', () => {
  it('criptográfico sin sesgo grosero', () => {
    const d = cryptoDice(), c = [0, 0, 0, 0, 0, 0, 0]
    for (let i = 0; i < 12000; i++) c[d()]!++
    for (let f = 1; f <= 6; f++) expect(c[f]!).toBeGreaterThan(1700)
  })
  it('semilla reproducible y secuencia que se agota', () => {
    expect(Array.from({ length: 20 }, seededDice(7))).toEqual(Array.from({ length: 20 }, seededDice(7)))
    const s = sequenceDice([1]); s()
    expect(() => s()).toThrow()
  })
})

const must = (ok: boolean, msg: string) => { if (!ok) throw new Error(msg) }
const occupancy = (g: Game) => {
  const m = new Map<string, number>()
  for (let s = 0; s < g.n; s++) for (const p of g.pos[s]!) {
    if (p < 0 || p >= META) continue
    const k = p < LANE_START ? 'c' + square(g.colors[s]!, p) : `l${s}-${p}`
    m.set(k, (m.get(k) ?? 0) + 1)
  }
  return m
}
const names: Persona[] = ['pipo', 'mika', 'lola', 'pipo']
function playout(n: 2 | 3 | 4, seed: number) {
  const dice = seededDice(seed), rnd = seededRandom(seed ^ 0x9e3779b9)
  let g = newGame(n)
  const dlog: [number, number][] = [], plog: number[] = []
  for (let steps = 0; steps < 30000 && g.phase !== 'over'; steps++) {
    must(pieceCount(g) === 4 * n, 'fichas')
    for (const v of occupancy(g).values()) must(v <= 2, 'capacidad')
    if (g.phase === 'roll') { const a = dice(), b = dice(); dlog.push([a, b]); g = roll(g, a, b); continue }
    const m = legalMoves(g)
    must(m.length > 0, 'sin jugadas')
    const pick = choose(g, names[g.turn]!, rnd)
    must(m.includes(pick), 'ilegal')
    plog.push(pick)
    g = play(g, pick)
  }
  return { g, dlog, plog }
}

describe('parchís: partidas completas entre máquinas', () => {
  for (const n of [2, 3, 4] as const) {
    it(`${n} jugadores: terminan y conservan fichas`, { timeout: 60000 }, () => {
      for (let seed = 1; seed <= 80; seed++) {
        const { g } = playout(n, seed * 7919 + n)
        expect(g.phase).toBe('over')
        expect(g.pos[g.winner]!.every(p => p === META)).toBe(true)
      }
    })
  }
  it('se reproduce con los dados registrados', { timeout: 60000 }, () => {
    const a = playout(4, 424242)
    const seq = [...a.dlog]
    let g = newGame(4), k = 0
    while (g.phase !== 'over') { if (g.phase === 'roll') { const [x, y] = seq.shift()!; g = roll(g, x, y) } else g = play(g, a.plog[k++]!) }
    expect(g).toEqual(a.g)
  })
  it('clone no comparte estado', () => {
    const g = newGame(2), h = clone(g)
    h.dice.push(3)
    expect(g.dice).toEqual([])
  })
})

describe('barrera con dobles: solo una ficha de la pareja', () => {
  it('tras mover una ficha de la barrera, la otra no puede usar el segundo dado', () => {
    const g = make(2, { 0: [10, 10, 30, -1] }, { phase: 'move', dice: [3, 3], rolled: [3, 3], double: true, doubles: 1 })
    expect(legalMoves(g).map(tokenPiece).sort()).toEqual([0, 1])
    const x = play(g, token(0, 0))
    expect(x.dice).toEqual([3])
    const piezas = legalMoves(x).map(tokenPiece)
    expect(piezas).not.toContain(1)
    expect(piezas).toContain(0)
  })
})

describe('modo automático en red', () => {
  it('un asiento humano en automático juega solo y la partida se detiene en el siguiente humano', async () => {
    const { advance } = await import('../packages/core/parchisnet.ts')
    const { newGame } = await import('../packages/core/parchis.ts')
    const seats = [{ did: 'a', persona: null, auto: true }, { did: 'b', persona: null }]
    let n = 0
    const d = () => (n++ % 6) + 1
    const t = advance({ g: newGame(2), events: [], seq: 0 }, seats as never, d, Math.random)
    expect(t.events.length).toBeGreaterThan(0)
    expect(t.g.phase === 'over' || t.g.turn === 1).toBe(true)
  })
})
