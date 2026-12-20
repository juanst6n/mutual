export type Dir = 'up' | 'down' | 'left' | 'right'
export type Board = number[]

export const SIZE = 4
export const GOAL = 2048
export const MAX_TILE = 131072

export interface Move { from: number; to: number; merged: boolean }
export interface MoveResult { board: Board; moved: boolean; gained: number; moves: Move[] }
export interface Spawn { index: number; value: number }

export const emptyBoard = (): Board => new Array(SIZE * SIZE).fill(0)

export function slideLine(line: number[]): { out: number[]; gained: number; moves: { from: number; to: number; merged: boolean }[] } {
  const out = new Array(SIZE).fill(0)
  const moves: { from: number; to: number; merged: boolean }[] = []
  let gained = 0
  let w = 0
  let last = -1
  for (let i = 0; i < SIZE; i++) {
    const v = line[i] ?? 0
    if (!v) continue
    if (last >= 0 && out[last] === v && out[last] > 0 && !(moves.some(m => m.to === last && m.merged))) {
      out[last] = v * 2
      gained += v * 2
      moves.push({ from: i, to: last, merged: true })
    } else {
      out[w] = v
      last = w
      moves.push({ from: i, to: w, merged: false })
      w++
    }
  }
  return { out, gained, moves }
}

const lineIndexes = (dir: Dir, k: number): number[] => {
  const idx: number[] = []
  for (let i = 0; i < SIZE; i++) {
    if (dir === 'left') idx.push(k * SIZE + i)
    else if (dir === 'right') idx.push(k * SIZE + (SIZE - 1 - i))
    else if (dir === 'up') idx.push(i * SIZE + k)
    else idx.push((SIZE - 1 - i) * SIZE + k)
  }
  return idx
}

export function move(board: Board, dir: Dir): MoveResult {
  const next = board.slice()
  const moves: Move[] = []
  let gained = 0
  let moved = false
  for (let k = 0; k < SIZE; k++) {
    const idx = lineIndexes(dir, k)
    const r = slideLine(idx.map(i => board[i] ?? 0))
    gained += r.gained
    idx.forEach((cell, j) => { next[cell] = r.out[j] ?? 0 })
    for (const m of r.moves) {
      const from = idx[m.from]!, to = idx[m.to]!
      if (from !== to) moved = true
      if (m.merged) moved = true
      moves.push({ from, to, merged: m.merged })
    }
  }
  return { board: moved ? next : board, moved, gained: moved ? gained : 0, moves: moved ? moves : [] }
}

export const emptyCells = (board: Board): number[] => { const e: number[] = []; board.forEach((v, i) => { if (!v) e.push(i) }); return e }

export function spawn(board: Board, rng: () => number = Math.random): { board: Board; spawn: Spawn | null } {
  const e = emptyCells(board)
  if (!e.length) return { board, spawn: null }
  const r = rng()
  const index = e[Math.min(e.length - 1, Math.max(0, Math.floor((Number.isFinite(r) ? r : 0) * e.length)))]!
  const value = rng() < 0.9 ? 2 : 4
  const next = board.slice()
  next[index] = value
  return { board: next, spawn: { index, value } }
}

export function canMove(board: Board): boolean {
  if (emptyCells(board).length) return true
  for (let r = 0; r < SIZE; r++) for (let c = 0; c < SIZE; c++) {
    const v = board[r * SIZE + c]
    if (c + 1 < SIZE && board[r * SIZE + c + 1] === v) return true
    if (r + 1 < SIZE && board[(r + 1) * SIZE + c] === v) return true
  }
  return false
}

export const maxTile = (board: Board) => board.reduce((a, b) => Math.max(a, b), 0)

export interface Saved { board: Board; score: number; won: boolean; keep: boolean }

export const newGame = (rng: () => number = Math.random): Saved => {
  const a = spawn(emptyBoard(), rng)
  const b = spawn(a.board, rng)
  return { board: b.board, score: 0, won: false, keep: false }
}

const validTile = (v: unknown) => typeof v === 'number' && Number.isInteger(v) && (v === 0 || (v >= 2 && v <= MAX_TILE && (v & (v - 1)) === 0))

export function parseSaved(raw: string | null | undefined): Saved | null {
  if (!raw) return null
  try {
    const j = JSON.parse(raw)
    if (!j || !Array.isArray(j.board) || j.board.length !== SIZE * SIZE || !j.board.every(validTile)) return null
    const score = Number(j.score)
    if (!Number.isFinite(score) || score < 0 || score > 1e9) return null
    if (!j.board.some((v: number) => v > 0)) return null
    return { board: j.board as Board, score: Math.floor(score), won: !!j.won, keep: !!j.keep }
  } catch { return null }
}

export const parseBest = (raw: string | null | undefined): number => { const n = Number(raw); return Number.isFinite(n) && n > 0 && n < 1e9 ? Math.floor(n) : 0 }
