import { describe, expect, it } from 'vitest'
import { canMove, emptyBoard, maxTile, move, newGame, parseBest, parseSaved, slideLine, spawn } from '../apps/web/src/game2048.ts'

const b = (rows: number[][]) => rows.flat()

describe('2048: líneas', () => {
  it('fusiona una vez por ficha y movimiento', () => {
    expect(slideLine([2, 2, 2, 2]).out).toEqual([4, 4, 0, 0])
    expect(slideLine([2, 2, 2, 0]).out).toEqual([4, 2, 0, 0])
    expect(slideLine([4, 2, 2, 0]).out).toEqual([4, 4, 0, 0])
    expect(slideLine([2, 2, 4, 0]).out).toEqual([4, 4, 0, 0])
    expect(slideLine([2, 4, 4, 8]).out).toEqual([2, 8, 8, 0])
    expect(slideLine([4, 4, 8, 8]).out).toEqual([8, 16, 0, 0])
    expect(slideLine([2, 0, 0, 2]).out).toEqual([4, 0, 0, 0])
  })
  it('suma el valor de la ficha resultante', () => {
    expect(slideLine([2, 2, 2, 2]).gained).toBe(8)
    expect(slideLine([8, 8, 0, 0]).gained).toBe(16)
    expect(slideLine([2, 4, 8, 16]).gained).toBe(0)
  })
  it('una ficha fusionada no vuelve a fusionarse', () => {
    expect(slideLine([2, 2, 4, 0]).out).toEqual([4, 4, 0, 0])
    expect(slideLine([4, 4, 8, 0]).out).toEqual([8, 8, 0, 0])
  })
})

describe('2048: tablero', () => {
  const base = b([[2, 0, 0, 2], [0, 4, 0, 0], [0, 0, 0, 0], [8, 8, 0, 0]])
  it('mueve en las cuatro direcciones', () => {
    expect(move(base, 'left').board).toEqual(b([[4, 0, 0, 0], [4, 0, 0, 0], [0, 0, 0, 0], [16, 0, 0, 0]]))
    expect(move(base, 'right').board).toEqual(b([[0, 0, 0, 4], [0, 0, 0, 4], [0, 0, 0, 0], [0, 0, 0, 16]]))
    expect(move(base, 'up').board).toEqual(b([[2, 4, 0, 2], [8, 8, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    expect(move(base, 'down').board).toEqual(b([[0, 0, 0, 0], [0, 0, 0, 0], [2, 4, 0, 0], [8, 8, 0, 2]]))
  })
  it('fusiones múltiples en columnas', () => {
    const col = b([[2, 0, 0, 0], [2, 0, 0, 0], [4, 0, 0, 0], [4, 0, 0, 0]])
    const r = move(col, 'up')
    expect(r.board).toEqual(b([[4, 0, 0, 0], [8, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]]))
    expect(r.gained).toBe(12)
    expect(r.moves.filter(m => m.merged)).toHaveLength(2)
  })
  it('un movimiento inválido no cambia nada', () => {
    const packed = b([[2, 4, 8, 16], [0, 0, 0, 0], [0, 0, 0, 0], [0, 0, 0, 0]])
    const r = move(packed, 'left')
    expect(r.moved).toBe(false)
    expect(r.gained).toBe(0)
    expect(r.board).toBe(packed)
    expect(r.moves).toEqual([])
  })
  it('mantiene la suma de fichas', () => {
    const sum = (x: number[]) => x.reduce((p, c) => p + c, 0)
    for (const d of ['up', 'down', 'left', 'right'] as const) expect(sum(move(base, d).board)).toBe(sum(base))
  })
  it('detecta el final de partida', () => {
    const full = b([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]])
    expect(canMove(full)).toBe(false)
    expect(canMove(b([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 4]]))).toBe(true)
    expect(canMove(b([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 0]]))).toBe(true)
    expect(canMove(b([[2, 2, 4, 8], [4, 8, 16, 32], [8, 16, 32, 64], [16, 32, 64, 128]]))).toBe(true)
  })
  it('detecta la ficha máxima', () => {
    expect(maxTile(b([[2, 0, 0, 2048], [0, 4, 0, 0], [0, 0, 0, 0], [8, 8, 0, 0]]))).toBe(2048)
  })
})

describe('2048: aparición de fichas', () => {
  it('2 con 90 % y 4 con 10 %', () => {
    const v = (r1: number, r2: number) => { const q = [r1, r2]; return spawn(emptyBoard(), () => q.shift() ?? 0).spawn!.value }
    expect(v(0, 0.89)).toBe(2)
    expect(v(0, 0.9)).toBe(4)
    expect(v(0.5, 0.95)).toBe(4)
  })
  it('solo aparece en casillas vacías y no en un tablero lleno', () => {
    const almost = b([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 0]])
    expect(spawn(almost, () => 0.99).spawn!.index).toBe(15)
    const full = b([[2, 4, 2, 4], [4, 2, 4, 2], [2, 4, 2, 4], [4, 2, 4, 2]])
    expect(spawn(full).spawn).toBeNull()
  })
  it('tolera un generador defectuoso', () => {
    expect(spawn(emptyBoard(), () => NaN).spawn!.index).toBe(0)
    expect(spawn(emptyBoard(), () => 5).spawn!.index).toBe(15)
  })
  it('una partida nueva empieza con dos fichas', () => {
    const g = newGame()
    expect(g.board.filter(Boolean)).toHaveLength(2)
    expect(g.board.every(v => v === 0 || v === 2 || v === 4)).toBe(true)
    expect(g.score).toBe(0)
  })
})

describe('2048: persistencia', () => {
  it('recupera una partida válida', () => {
    const raw = JSON.stringify({ board: b([[2, 0, 0, 0], [0, 4, 0, 0], [0, 0, 0, 0], [0, 0, 0, 8]]), score: 40, won: false, keep: false })
    expect(parseSaved(raw)?.score).toBe(40)
  })
  it('rechaza datos corruptos', () => {
    expect(parseSaved(null)).toBeNull()
    expect(parseSaved('{')).toBeNull()
    expect(parseSaved('[]')).toBeNull()
    expect(parseSaved(JSON.stringify({ board: [2, 4], score: 1 }))).toBeNull()
    expect(parseSaved(JSON.stringify({ board: new Array(16).fill(3), score: 1 }))).toBeNull()
    expect(parseSaved(JSON.stringify({ board: new Array(16).fill(0), score: 1 }))).toBeNull()
    expect(parseSaved(JSON.stringify({ board: new Array(16).fill(2).map((x, i) => i ? x : -2), score: 1 }))).toBeNull()
    expect(parseSaved(JSON.stringify({ board: new Array(16).fill(2), score: 'x' }))).toBeNull()
    expect(parseSaved(JSON.stringify({ board: new Array(16).fill(2), score: -5 }))).toBeNull()
  })
  it('lee el récord con seguridad', () => {
    expect(parseBest('1234')).toBe(1234)
    expect(parseBest('abc')).toBe(0)
    expect(parseBest(null)).toBe(0)
    expect(parseBest('-4')).toBe(0)
    expect(parseBest('Infinity')).toBe(0)
  })
})
