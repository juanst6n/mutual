import { LANE_START, META, SAFE, START, square, type Game } from '../../../packages/core/parchis.ts'
import corazonUrl from './img/corazon.png'
import gatoUrl from './img/gato.png'
import solUrl from './img/sol.png'
import bolaUrl from './img/bola.png'

export const B = 252
const L = 12, A = 96
export const INK = '#170a2e', CREAM = '#fff1f9', ACC = '#ffd23f', MAIN = '#e0368c'
export const TEAM: [string, string, string][] = [
  ['#e0368c', '#f46cae', '#a61d63'],
  ['#35b2e6', '#7ad2f4', '#1c82b6'],
  ['#ffd23f', '#ffeb92', '#d6a20b'],
  ['#3fbf8a', '#77dcb0', '#248c66'],
]
export const SPRITE_URL = [corazonUrl, gatoUrl, solUrl, bolaUrl]
const sprites: HTMLImageElement[] = []
export const sprite = (c: number) => {
  if (!sprites[c]) { const i = new Image(); i.src = SPRITE_URL[c]!; sprites[c] = i }
  return sprites[c]!
}
export const loadSprites = () => Promise.all([0, 1, 2, 3].map(c => { const i = sprite(c); return i.complete ? Promise.resolve() : new Promise<void>(r => { i.onload = () => r(); i.onerror = () => r() }) }))

export interface Box { x: number; y: number; w: number; h: number; hz: boolean }
type G = CanvasRenderingContext2D

let VIEW = 1
export const setView = (c: number) => { VIEW = ((c % 4) + 5) % 4 }
const rot = (b: Box): Box => { let o = b; for (let k = 0; k < VIEW; k++) o = { x: B - o.y - o.h, y: o.x, w: o.h, h: o.w, hz: !o.hz }; return o }
const rotPt = (p: Pt): Pt => { let o = p; for (let k = 0; k < VIEW; k++) o = { x: B - o.y, y: o.x }; return o }
const armCell = (a: number, lane: number, k: number): Box => rot(armCell0(a, lane, k))
function armCell0(a: number, lane: number, k: number): Box {
  if (a === 0) return { x: [96, 116, 136][lane]!, y: 156 + k * L, w: 20, h: L, hz: false }
  if (a === 1) return { x: 156 + k * L, y: [136, 116, 96][lane]!, w: L, h: 20, hz: true }
  if (a === 2) return { x: [136, 116, 96][lane]!, y: A - (k + 1) * L, w: 20, h: L, hz: false }
  return { x: A - (k + 1) * L, y: [96, 116, 136][lane]!, w: L, h: 20, hz: true }
}
export function squareBox(n: number): Box {
  const o = (n - 60 + 68) % 68, a = Math.floor(o / 17), r = o % 17
  return r < 8 ? armCell(a, 0, r) : r === 8 ? armCell(a, 1, 7) : armCell(a, 2, 16 - r)
}
const laneBox = (c: number, p: number) => armCell(c, 1, 70 - p)
const HOME0: [number, number][] = [[156, 156], [156, 0], [0, 0], [0, 156]]
const home = (c: number): [number, number] => { const b = rot({ x: HOME0[c]![0], y: HOME0[c]![1], w: A, h: A, hz: false }); return [b.x, b.y] }
const META_AT: [number, number][] = [[126, 146], [146, 126], [126, 106], [106, 126]]

export interface Pt { x: number; y: number }
const mid = (b: Box): Pt => ({ x: b.x + b.w / 2, y: b.y + b.h / 2 })
export const homeCenter = (c: number): Pt => { const [hx, hy] = home(c); return { x: hx + A / 2, y: hy + A / 2 } }
export const homeSlot = (c: number, i: number): Pt => { const [hx, hy] = home(c); return { x: hx + 26 + (i % 2) * 44, y: hy + 26 + Math.floor(i / 2) * 44 } }
export const metaSlot = (c: number, i: number): Pt => { const [mx, my] = META_AT[c]!, hz = c % 2 === 1; return rotPt({ x: mx + (hz ? (i < 2 ? -3 : 3) : (i - 1.5) * 7), y: my + (hz ? (i - 1.5) * 7 : (i < 2 ? -3 : 3)) }) }
export const cellOf = (c: number, p: number): Box | null => p < 0 || p >= META ? null : p < LANE_START ? squareBox(square(c, p)) : laneBox(c, p)
export const cellCenter = (c: number, p: number, i: number): Pt => p === -1 ? homeSlot(c, i) : p >= META ? metaSlot(c, i) : mid(cellOf(c, p)!)

export interface Token { seat: number; piece: number; c: number; x: number; y: number }
export function layout(g: Game): Token[] {
  const out: Token[] = []
  const groups = new Map<string, Token[]>()
  for (let s = 0; s < g.n; s++) for (let i = 0; i < 4; i++) {
    const c = g.colors[s]!, p = g.pos[s]![i]!
    const t: Token = { seat: s, piece: i, c, ...cellCenter(c, p, i) }
    out.push(t)
    if (p >= 0 && p < META) {
      const k = p < LANE_START ? 's' + square(c, p) : `l${c}-${p}`
      groups.set(k, [...(groups.get(k) ?? []), t])
    }
  }
  for (const [k, list] of groups) if (list.length === 2) {
    const g0 = list[0]!, hz = k.startsWith('s') ? squareBox(Number(k.slice(1))).hz : g0.c % 2 === 1
    list.forEach((t, j) => { if (hz) t.y += j ? 5 : -5; else t.x += j ? 5 : -5 })
  }
  return out
}

const TOKEN: string[][] = [
  ['.oo...oo.', 'oaho.oaao', 'oaaaoaaao', 'oaeaaaeao', 'oacaaacao', '.oaaaaao.', '..oaaao..', '...oao...', '....o....'],
  ['o.......o', 'oo.....oo', 'oaoooooao', 'oahaaaaao', 'oaeaaaeao', 'oacaaacao', '.oaaaaao.', '..ooooo..', '.........'],
  ['....y....', '.y.ooo.y.', '..oahao..', 'yoaaaaaoy', '.oeaaaeo.', '.ocaaaco.', '..oaaao..', '.y.ooo.y.', '....y....'],
  ['..vvvvv..', '.v.ooo.v.', 'vvoahaovv', 'vvaeaeavv', 'vvcaaacvv', '.oaaaaao.', '..ooooo..', '.........', '.........'],
]
const bmp = (g: G, rows: string[], x: number, y: number, pal: Record<string, string>) => rows.forEach((r, j) => [...r].forEach((k, i) => { const col = pal[k]; if (k !== '.' && col) { g.fillStyle = col; g.fillRect(x + i, y + j, 1, 1) } }))
export function drawToken(g: G, c: number, cx: number, cy: number, dim = false, img: HTMLImageElement | null = null) {
  const [b, hi, lo] = TEAM[c]!, x = Math.round(cx - 4.5), y = Math.round(cy - 4.5)
  g.globalAlpha = dim ? .45 : 1
  const X = Math.round(cx), Y = Math.round(cy)
  const disc = (ox: number, oy: number, f: (d: number, dx: number, dy: number) => string | null) => { for (let dy = -7; dy <= 7; dy++) for (let dx = -7; dx <= 7; dx++) { const d = (dx + .5) * (dx + .5) + (dy + .5) * (dy + .5); if (d > 42.25) continue; const col = f(d, dx, dy); if (col) { g.fillStyle = col; g.fillRect(X + ox + dx, Y + oy + dy, 1, 1) } } }
  disc(1, 3, () => 'rgba(23,10,46,.38)')
  disc(0, 2, d => d > 30.25 ? INK : lo)
  disc(0, 0, (d, dx, dy) => d > 30.25 ? INK : d > 16 ? (dx + dy < -2 ? hi : b) : (dx + dy < -3 ? '#ffffff' : CREAM))
  if (img) { const sm = g.imageSmoothingEnabled; g.imageSmoothingEnabled = true; g.drawImage(img, X - 6, Y - 7, 12, 12); g.imageSmoothingEnabled = sm }
  else bmp(g, TOKEN[c]!, x, y, { o: INK, a: b, h: hi, e: INK, c: '#ff9ec4', y: lo, v: '#7c4dff' })
  g.globalAlpha = 1
}
const DIG: Record<string, string[]> = { '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['##.', '..#', '.#.', '#..', '###'], '3': ['##.', '..#', '.#.', '..#', '##.'], '4': ['#.#', '#.#', '###', '..#', '..#'] }
export function drawBadge(g: G, n: number, cx: number, cy: number, on: boolean, k = 1) {
  const w = 7 * k, h = 9 * k, x = Math.round(cx - w / 2), y = Math.round(cy - 12 * k)
  g.fillStyle = INK; g.fillRect(x - 1, y - 1, w + 2, h + 2)
  g.fillStyle = on ? ACC : CREAM; g.fillRect(x, y, w, h)
  g.fillStyle = INK; g.fillRect(x + Math.round(w / 2) - 1, y + h + 1, 2, 2 * k)
  g.font = `700 ${Math.round(7 * k)}px ui-monospace, Menlo, Consolas, "Courier New", monospace`
  g.textAlign = 'center'; g.textBaseline = 'middle'
  g.fillStyle = INK; g.fillText(String(n), x + w / 2, y + h / 2 + k * .3)
}
export function drawHomeFrame(g: G, c: number, on: boolean) {
  const [hx, hy] = home(c), col = on ? '#ffffff' : TEAM[c]![1]
  g.fillStyle = col
  for (let k = 0; k < 3; k++) { g.fillRect(hx + k, hy + k, A - 2 * k, 1); g.fillRect(hx + k, hy + A - 1 - k, A - 2 * k, 1); g.fillRect(hx + k, hy + k, 1, A - 2 * k); g.fillRect(hx + A - 1 - k, hy + k, 1, A - 2 * k) }
  if (on) { g.fillStyle = TEAM[c]![0]; g.fillRect(hx + 3, hy + 3, A - 6, 1); g.fillRect(hx + 3, hy + A - 4, A - 6, 1); g.fillRect(hx + 3, hy + 3, 1, A - 6); g.fillRect(hx + A - 4, hy + 3, 1, A - 6) }
}

export function drawRing(g: G, cx: number, cy: number, col: string) {
  const x = Math.round(cx - 6), y = Math.round(cy - 6)
  g.fillStyle = col
  g.fillRect(x + 2, y, 9, 1); g.fillRect(x + 2, y + 12, 9, 1); g.fillRect(x, y + 2, 1, 9); g.fillRect(x + 12, y + 2, 1, 9)
  g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x + 11, y + 1, 1, 1); g.fillRect(x + 1, y + 11, 1, 1); g.fillRect(x + 11, y + 11, 1, 1)
}

const FLOWER = ['.a.a.', 'aabaa', '.aba.', 'aabaa', '.a.a.']
const STAR = ['..a..', '.aaa.', 'aabaa', '.aaa.', '..a..']
const cache = new Map<string, HTMLCanvasElement>()
const NUM: Record<string, string[]> = { '0': ['###', '#.#', '#.#', '#.#', '###'], '1': ['.#.', '##.', '.#.', '.#.', '###'], '2': ['##.', '..#', '.#.', '#..', '###'], '3': ['##.', '..#', '.#.', '..#', '##.'], '4': ['#.#', '#.#', '###', '..#', '..#'], '5': ['###', '#..', '##.', '..#', '##.'], '6': ['.##', '#..', '###', '#.#', '###'], '7': ['###', '..#', '.#.', '.#.', '.#.'], '8': ['###', '#.#', '###', '#.#', '###'], '9': ['###', '#.#', '###', '..#', '##.'] }
function num(g: G, n: number, bx: Box, col: string) {
  const d = String(n), w = d.length * 4 - 1
  const x = bx.hz ? Math.round(bx.x + (bx.w - w) / 2 + .5) : Math.round(bx.x + 2), y = bx.hz ? Math.round(bx.y + 2) : Math.round(bx.y + (bx.h - 5) / 2 + .5)
  ;[...d].forEach((c, i) => bmp(g, NUM[c]!, x + i * 4, y, { '#': col }))
}
export function boardCanvas(dark: boolean): HTMLCanvasElement {
  const key = 'b' + dark + VIEW
  const hit = cache.get(key)
  if (hit) return hit
  const cv = document.createElement('canvas'); cv.width = B; cv.height = B
  const g = cv.getContext('2d')!
  const P = dark
    ? { bg: '#22113f', cell: '#2a1650', cell2: '#321b5e', grid: '#0b0420', safe: '#4a2580', flower: '#ff9ec4', panel: '#1d0e3a', slot: '#0b0420', num: '#d9c4ff' }
    : { bg: '#ffd9ea', cell: '#fffafd', cell2: '#fff1f9', grid: '#43207e', safe: '#ffe1ee', flower: MAIN, panel: CREAM, slot: '#f0c3da', num: '#5b3a8c' }
  g.fillStyle = P.bg; g.fillRect(0, 0, B, B)
  for (let c = 0; c < 4; c++) {
    const [hx, hy] = home(c), [b, hi, lo] = TEAM[c]!
    for (let y = 0; y < A; y++) for (let x = 0; x < A; x++) { g.fillStyle = (x + y) % 6 < 2 ? lo : (x - y + 96) % 8 === 0 ? hi : b; g.fillRect(hx + x, hy + y, 1, 1) }
    g.fillStyle = INK; g.fillRect(hx + 6, hy + 5, 84, 86); g.fillRect(hx + 5, hy + 6, 86, 84)
    g.fillStyle = P.panel; g.fillRect(hx + 7, hy + 6, 82, 84); g.fillRect(hx + 6, hy + 7, 84, 82)
    g.fillStyle = hi; g.fillRect(hx + 7, hy + 7, 82, 2)
    for (let i = 0; i < 4; i++) {
      const s = homeSlot(c, i)
      for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = x * x + y * y; if (d <= 49) { g.fillStyle = d > 36 ? INK : P.slot; g.fillRect(s.x + x - .5, s.y + y - .5, 1, 1) } }
    }
    const im = sprite(c)
    if (im.complete && im.naturalWidth) { g.imageSmoothingEnabled = false; const w = 26, h = Math.round(26 * im.naturalHeight / im.naturalWidth); g.drawImage(im, hx + 48 - w / 2, hy + 48 - h / 2, w, h) }
  }
  const cell = (bx: Box, fill: string) => { g.fillStyle = P.grid; g.fillRect(bx.x, bx.y, bx.w, bx.h); g.fillStyle = fill; g.fillRect(bx.x + 1, bx.y + 1, bx.w - 1, bx.h - 1) }
  for (let n = 1; n <= 68; n++) {
    const bx = squareBox(n), st = START.indexOf(n as 5)
    const ic = bx.hz ? { x: Math.round(bx.x + bx.w / 2 - 2), y: Math.round(bx.y + bx.h - 7) } : { x: Math.round(bx.x + bx.w - 7), y: Math.round(bx.y + bx.h / 2 - 2) }
    if (st >= 0) { cell(bx, TEAM[st]![1]); bmp(g, STAR, ic.x, ic.y, { a: CREAM, b: TEAM[st]![2] }) }
    else if (SAFE.has(n)) { cell(bx, P.safe); bmp(g, FLOWER, ic.x, ic.y, { a: P.flower, b: ACC }) }
    else cell(bx, n % 2 ? P.cell : P.cell2)
    num(g, n, bx, st >= 0 ? INK : P.num)
  }
  for (let c = 0; c < 4; c++) for (let p = LANE_START; p < META; p++) { const bx = laneBox(c, p); cell(bx, p % 2 ? TEAM[c]![0] : TEAM[c]![1]) }
  for (let y = 0; y < 60; y++) for (let x = 0; x < 60; x++) {
    let dx = x - 29.5, dy = y - 29.5
    for (let k = 0; k < VIEW; k++) { const t = dx; dx = dy; dy = -t }
    const c = Math.abs(dy) >= Math.abs(dx) ? (dy > 0 ? 0 : 2) : (dx > 0 ? 1 : 3)
    const edge = Math.abs(Math.abs(dx) - Math.abs(dy)) < .8
    g.fillStyle = edge ? P.grid : (x + y) % 4 === 0 ? TEAM[c]![1] : TEAM[c]![0]; g.fillRect(96 + x, 96 + y, 1, 1)
  }
  for (let y = -6; y <= 6; y++) for (let x = -6; x <= 6; x++) if (Math.abs(x) + Math.abs(y) <= 6) { g.fillStyle = Math.abs(x) + Math.abs(y) === 6 ? INK : Math.abs(x) + Math.abs(y) < 3 ? '#fff3b0' : ACC; g.fillRect(125.5 + x, 125.5 + y, 1, 1) }
  g.strokeStyle = P.grid; g.lineWidth = 1; g.strokeRect(96.5, 96.5, 59, 59)
  g.fillStyle = INK; g.fillRect(0, 0, B, 1); g.fillRect(0, B - 1, B, 1); g.fillRect(0, 0, 1, B); g.fillRect(B - 1, 0, 1, B)
  if ([0, 1, 2, 3].every(c => sprite(c).complete && sprite(c).naturalWidth)) cache.set(key, cv)
  return cv
}

const PIP: Record<number, [number, number][]> = { 1: [[1, 1]], 2: [[0, 0], [2, 2]], 3: [[0, 0], [1, 1], [2, 2]], 4: [[0, 0], [2, 0], [0, 2], [2, 2]], 5: [[0, 0], [2, 0], [1, 1], [0, 2], [2, 2]], 6: [[0, 0], [2, 0], [0, 1], [2, 1], [0, 2], [2, 2]] }
export function dieUrl(v: number, c: number): string {
  const key = `d${v}-${c}`
  const hit = cache.get(key)
  if (hit) return hit.toDataURL()
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16
  const g = cv.getContext('2d')!
  g.fillStyle = INK; g.fillRect(2, 0, 12, 16); g.fillRect(0, 2, 16, 12); g.fillRect(1, 1, 14, 14)
  g.fillStyle = CREAM; g.fillRect(2, 1, 12, 13); g.fillRect(1, 2, 14, 11)
  g.fillStyle = '#ffffff'; g.fillRect(2, 2, 11, 1); g.fillRect(2, 2, 1, 10)
  g.fillStyle = '#f0c3da'; g.fillRect(2, 13, 12, 1); g.fillRect(14, 2, 1, 11)
  for (const [px, py] of PIP[v] ?? []) { g.fillStyle = v === 1 ? MAIN : TEAM[c]![2]; g.fillRect(3 + px * 4, 3 + py * 4, 2, 2); g.fillStyle = INK; g.fillRect(3 + px * 4, 5 + py * 4, 2, 0) }
  cache.set(key, cv)
  return cv.toDataURL()
}

export interface Particle { x: number; y: number; vx: number; vy: number; life: number; max: number; kind: 0 | 1 | 2 | 3 | 4; col: string; g: number }
const HEART_S = ['.a.a.', 'aaaaa', 'aaaaa', '.aaa.', '..a..']
const NOTE = ['..aa', '..ab', '..a.', 'aaa.', 'aa..']
const SPARK = ['..a..', '..a..', 'aabaa', '..a..', '..a..']
export function drawParticle(g: G, p: Particle, k: number) {
  const a = Math.max(0, Math.min(1, p.life / p.max * 1.6))
  g.globalAlpha = a
  const x = Math.round(p.x * k), y = Math.round(p.y * k)
  if (p.kind === 0) { g.fillStyle = p.col; g.fillRect(x, y, 2, 2) }
  else {
    const rows = p.kind === 1 ? HEART_S : p.kind === 2 ? NOTE : p.kind === 3 ? SPARK : STAR
    rows.forEach((r, j) => [...r].forEach((ch, i) => { if (ch !== '.') { g.fillStyle = ch === 'b' ? '#ffffff' : p.col; g.fillRect(x + i * 2 - 5, y + j * 2 - 5, 2, 2) } }))
  }
  g.globalAlpha = 1
}

export interface Pose { dx: number; dy: number; rot: number; sx: number; sy: number }
export function pose(c: number, u: number, step: number, dir: number): Pose {
  const s = Math.sin(Math.PI * u)
  if (c === 0) { const beat = 1 + .22 * Math.abs(Math.sin(Math.PI * 2 * u)); return { dx: 0, dy: -8 * s, rot: 0, sx: beat, sy: beat } }
  if (c === 1) { const sq = u < .18 ? 1 - u / .18 : u > .82 ? (u - .82) / .18 : 0; return { dx: 0, dy: -13 * s, rot: dir * 14 * s, sx: 1 + .22 * sq - .08 * s, sy: 1 - .2 * sq + .12 * s } }
  if (c === 2) return { dx: 0, dy: -4 * s, rot: (step + u) * 120, sx: 1, sy: 1 }
  return { dx: 2.5 * Math.sin(Math.PI * 2 * u), dy: -6 * s, rot: 16 * Math.sin(Math.PI * 2 * (u + step * .5)), sx: 1 + .06 * s, sy: 1 - .04 * s }
}
export function trail(c: number, x: number, y: number, u: number, landed: boolean, push: (p: Particle) => void, r: () => number) {
  const [b, hi] = TEAM[c]!
  if (c === 0 && landed) for (let i = 0; i < 2; i++) push({ x: x + (r() - .5) * 10, y: y - 4, vx: (r() - .5) * 8, vy: -18 - r() * 10, life: .9, max: .9, kind: 1, col: i ? hi : b, g: -4 })
  if (c === 1 && landed) for (let i = 0; i < 4; i++) { const a = r() * Math.PI * 2; push({ x, y: y + 5, vx: Math.cos(a) * 26, vy: -Math.abs(Math.sin(a)) * 22, life: .55, max: .55, kind: i % 2 ? 3 : 0, col: i % 2 ? CREAM : hi, g: 60 }) }
  if (c === 2 && r() < .55) push({ x: x + (r() - .5) * 12, y: y + (r() - .5) * 12, vx: (r() - .5) * 10, vy: (r() - .5) * 10, life: .5, max: .5, kind: r() < .3 ? 3 : 0, col: r() < .5 ? ACC : '#ff8a3d', g: 0 })
  if (c === 3 && landed) push({ x: x + 6, y: y - 8, vx: 10 + r() * 6, vy: -20, life: 1, max: 1, kind: 2, col: r() < .5 ? '#7c4dff' : b, g: -6 })
  if (u < 0) return
}
export function burst(c: number, x: number, y: number, n: number, push: (p: Particle) => void, r: () => number) {
  const [b, hi] = TEAM[c]!
  for (let i = 0; i < n; i++) { const a = i / n * Math.PI * 2 + r() * .3, v = 30 + r() * 30; push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v, life: .7, max: .7, kind: i % 3 === 0 ? 4 : i % 3 === 1 ? 3 : 0, col: i % 4 === 0 ? ACC : i % 2 ? hi : b, g: 20 }) }
}
export function poof(x: number, y: number, push: (p: Particle) => void, r: () => number) {
  for (let i = 0; i < 14; i++) { const a = r() * Math.PI * 2, v = 12 + r() * 26; push({ x, y, vx: Math.cos(a) * v, vy: Math.sin(a) * v - 6, life: .6, max: .6, kind: 0, col: i % 2 ? CREAM : '#c9b8e0', g: -10 }) }
}

export function tokenUrl(c: number): string {
  const key = 'tk' + c
  const hit = cache.get(key)
  if (hit) return hit.toDataURL()
  const cv = document.createElement('canvas'); cv.width = 16; cv.height = 16
  drawToken(cv.getContext('2d')!, c, 8, 8)
  cache.set(key, cv)
  return cv.toDataURL()
}
