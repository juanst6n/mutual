import { describe, expect, it } from 'vitest'
import { META, legalMoves, make, newGame, token, type Game } from '../packages/core/parchis.ts'
import { advance, botsFor, humanMove, humanRoll, NetError, replay, substitute, timeoutMove, trimLog, womenFirst, LOG_MAX, type NetSeat } from '../packages/core/parchisnet.ts'
import { seededDice, seededRandom, sequenceDice } from '../packages/core/dice.ts'

const A = 'did:plc:ana', J = 'did:plc:juan'
const seats3: NetSeat[] = [{ did: J, persona: null }, { did: A, persona: null }, { did: null, persona: 'lola' }]

describe('parchís en red: máquinas', () => {
  it('siempre al menos tantas mujeres como hombres', () => {
    const female = new Set(['lola', 'mika'])
    for (let k = 1; k <= 3; k++) { const b = botsFor(k), w = b.filter(p => female.has(p)).length; expect(w).toBeGreaterThanOrEqual(b.length - w) }
    expect(womenFirst([{ did: J, persona: null }, { did: null, persona: null }]).map(s => s.persona)).toEqual([null, 'lola'])
    expect(substitute([{ did: J, persona: null }, { did: null, persona: 'lola' }, { did: null, persona: 'pipo' }])).toBe('mika')
    expect(substitute([{ did: J, persona: null }, { did: A, persona: null }])).toBe('lola')
  })
})

describe('parchís en red: turnos', () => {
  it('solo juega quien tiene el turno y en la fase correcta', () => {
    const g = newGame(3)
    expect(() => humanRoll(g, seats3, A, 0, sequenceDice([5, 1]), () => 0)).toThrow(NetError)
    const t = humanRoll(g, seats3, J, 0, sequenceDice([5, 1]), () => 0)
    expect(t.events[0]).toEqual({ q: 1, s: 0, k: 'r', v: 51 })
    expect(t.events[1]).toEqual({ q: 2, s: 0, k: 'm', v: token(0, 0) })
    expect(t.events.length).toBe(3)
    expect(t.g.turn).toBe(1)
    expect(() => humanMove(t.g, seats3, J, 0, t.seq, sequenceDice([]), () => 0)).toThrow(NetError)
  })
  it('las máquinas juegan solas hasta que le toca a una persona', () => {
    const g = make(3, {}, { turn: 2 })
    const t = advance({ g, events: [], seq: 10 }, seats3, sequenceDice([1, 2, 3, 4, 6, 1]), () => 0)
    expect(t.events.map(e => e.v)).toEqual([12, 34, 61])
    expect(t.g.turn).toBe(0)
    expect(t.seq).toBe(13)
  })
  it('la jugada humana con varias opciones espera a la persona', () => {
    const g = make(3, { 0: [10, 20, 30, 40] })
    const t = humanRoll(g, seats3, J, 0, sequenceDice([3, 4]), () => 0)
    expect(t.g.phase).toBe('move')
    expect(t.events.length).toBe(1)
    const m = humanMove(t.g, seats3, J, token(1, 0), t.seq, sequenceDice([]), () => 0)
    expect(m.g.pos[0]![1]).toBe(23)
    expect(() => humanMove(t.g, seats3, J, 77, t.seq, sequenceDice([]), () => 0)).toThrow(NetError)
  })
  it('el plazo vencido juega los dos dados y cede el turno', () => {
    const g = make(3, { 0: [10, 20, 30, 40] })
    const t = timeoutMove(g, seats3, 0, sequenceDice([3, 4]), () => 0)
    expect(t.events.length).toBe(3)
    expect(t.g.turn).toBe(1)
  })
  it('el registro reproduce exactamente el estado', () => {
    let g: Game = newGame(4), seq = 0
    const seats: NetSeat[] = [{ did: J, persona: null }, { did: A, persona: null }, { did: null, persona: 'lola' }, { did: null, persona: 'pipo' }]
    const dice = seededDice(99), rnd = seededRandom(5)
    const start = g, log = []
    for (let n = 0; n < 5000 && g.phase !== 'over'; n++) {
      const who = seats[g.turn]!.did!
      const t = g.phase === 'roll' ? humanRoll(g, seats, who, seq, dice, rnd) : humanMove(g, seats, who, legalMoves(g)[0]!, seq, dice, rnd)
      log.push(...t.events); g = t.g; seq = t.seq
    }
    expect(g.phase).toBe('over')
    expect(replay(start, log)).toEqual(g)
    expect(log.map(e => e.q)).toEqual(log.map((_, i) => i + 1))
    expect(trimLog(log).length).toBeLessThanOrEqual(LOG_MAX)
    expect(g.pos[g.winner]!.every(p => p === META)).toBe(true)
  })
})
