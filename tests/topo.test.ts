import { describe, expect, it } from 'vitest'
import { CAST, N, QUESTIONS, alive, ask, botPlay, guess, has, isGame, miss, newGame, sight, view, type Game, type Persona } from '../packages/core/topo.ts'
import { seededRandom } from '../packages/core/dice.ts'

const make = (a: number, b: number, first: 0 | 1 = 0): Game => ({ ...newGame(() => 0, first), secret: [a, b] })

describe('topo: catálogo', () => {
  it('24 criaturas distintas y con nombre único', () => {
    expect(N).toBe(24)
    expect(new Set(CAST.map(c => c.t.join())).size).toBe(24)
    expect(new Set(CAST.map(c => c.name)).size).toBe(24)
  })
  it('rasgos equilibrados', () => {
    for (const q of ['pink', 'blue', 'green', 'yellow'] as const) expect(CAST.filter((_, i) => has(i, q)).length).toBe(6)
    for (const q of ['scarf', 'bow'] as const) expect(CAST.filter((_, i) => has(i, q)).length).toBe(8)
    for (const q of ['glasses', 'hat', 'antennae', 'freckles', 'tongue'] as const) { const n = CAST.filter((_, i) => has(i, q)).length; expect(n).toBeGreaterThanOrEqual(10); expect(n).toBeLessThanOrEqual(14) }
  })
  it('cada criatura se distingue de las demás con las preguntas', () => {
    const sig = (i: number) => QUESTIONS.map(q => has(i, q) ? 1 : 0).join('')
    expect(new Set(CAST.map((_, i) => sig(i))).size).toBe(24)
  })
})

describe('topo: reglas', () => {
  it('preguntar descarta lo incompatible y nunca el secreto', () => {
    let g = make(3, 17)
    for (const q of QUESTIONS) { if (g.winner !== -1) break; const p = g.turn; g = ask(g, p, q); expect(g.down[p]).not.toContain(g.secret[p === 0 ? 1 : 0]) }
    expect(alive(g, 0)).toContain(17)
    expect(alive(g, 1)).toContain(3)
  })
  it('solo juega quien tiene el turno', () => {
    expect(() => ask(make(1, 2), 1, 'hat')).toThrow()
    expect(() => guess(make(1, 2), 0, 99)).toThrow()
  })
  it('turnos iguales: si quien empieza acierta, el rival tiene su última oportunidad', () => {
    let g = guess(make(4, 9), 0, 9)
    expect(g.winner).toBe(-1); expect(g.final).toBe(0); expect(g.turn).toBe(1)
    expect(guess(g, 1, 4).winner).toBe(2)
    expect(guess(g, 1, 5).winner).toBe(0)
    expect(ask(g, 1, 'hat').winner).toBe(0)
  })
  it('quien no empieza gana al acertar', () => {
    const g = ask(make(4, 9), 0, 'hat')
    expect(guess(g, 1, 4).winner).toBe(1)
  })
  it('fallar descarta la carta y pasa el turno', () => {
    const g = guess(make(4, 9), 0, 3)
    expect(g.down[0]).toContain(3); expect(g.turn).toBe(1); expect(g.winner).toBe(-1)
  })
  it('tres turnos perdidos son abandono', () => {
    let g = make(1, 2)
    g = miss(g); g = ask(g, 1, 'hat'); g = miss(g); g = ask(g, 1, 'bow'); g = miss(g)
    expect(g.winner).toBe(1)
  })
  it('la vista no revela el secreto del rival hasta el final', () => {
    const g = make(5, 6)
    expect(view(g, 0).theirs).toBeNull()
    expect(JSON.stringify(view(g, 0))).not.toContain('"secret"')
    expect(view(guess(ask(g, 0, 'hat'), 1, 5), 0).theirs).toBe(6)
  })
  it('valida partidas guardadas', () => {
    expect(isGame(make(1, 2))).toBe(true)
    expect(isGame({ ...make(1, 2), secret: [1, 99] })).toBe(false)
    expect(isGame(null)).toBe(false)
  })
})

describe('topo: máquinas', () => {
  it('la máquina solo ve sus propias respuestas', () => {
    const g = ask(ask(make(3, 10), 0, 'hat'), 1, 'glasses')
    const a = sight(g, 1), b = sight({ ...g, secret: [20, g.secret[1]] }, 1)
    expect(a).toEqual(b)
    expect(Object.keys(a).sort()).toEqual(['alive', 'asked', 'mustGuess', 'rival'])
  })
  const play = (pa: Persona, pb: Persona, seed: number) => {
    const r = seededRandom(seed)
    let g = newGame(r), turns = 0
    while (g.winner === -1 && turns < 80) { g = botPlay(g, g.turn, g.turn === 0 ? pa : pb, r); turns++ }
    return { g, turns }
  }
  it('las partidas terminan siempre', () => {
    for (let s = 1; s <= 500; s++) expect(play('pipo', 'lola', s).g.winner).not.toBe(-1)
  })
  it('las dificultades se notan', () => {
    const score = (a: Persona, b: Persona) => { let x = 0, y = 0; for (let s = 1; s <= 2000; s++) { const w = play(a, b, s).g.winner; if (w === 0) x++; if (w === 1) y++; const v = play(b, a, s + 9999).g.winner; if (v === 1) x++; if (v === 0) y++ } return [x, y] as const }
    const [l, p] = score('lola', 'pipo'), [m, p2] = score('mika', 'pipo'), [l2, m2] = score('lola', 'mika')
    console.log('lola-pipo', l, p, 'mika-pipo', m, p2, 'lola-mika', l2, m2)
    expect(l).toBeGreaterThan(p * 1.3)
    expect(m).toBeGreaterThan(p2)
    expect(l2).toBeGreaterThanOrEqual(m2)
  }, 60000)
  it('ningún personaje es mucho más fácil de encontrar', () => {
    const asks = Array.from({ length: N }, () => [] as number[])
    for (let s = 1; s <= 4800; s++) {
      const r = seededRandom(s * 7 + 1), target = s % N
      let g: Game = { ...newGame(r, 0), secret: [0, target] }, n = 0
      while (g.winner === -1 && n < 40) { g = g.turn === 0 ? botPlay(g, 0, 'lola', r) : ask(g, 1, 'hat'); if (g.turn === 1 || g.winner !== -1) n++ }
      asks[target]!.push(n)
    }
    const avg = asks.map(a => a.reduce((x, y) => x + y, 0) / a.length)
    expect(Math.max(...avg) / Math.min(...avg)).toBeLessThan(1.6)
    expect(avg.reduce((x, y) => x + y, 0) / N).toBeLessThan(7)
  })
})
