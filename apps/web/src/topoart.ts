import { CAST } from '../../../packages/core/topo.ts'

const S = 48
const CX = 24
const INK = '#170a2e'
const BODY: [string, string, string, string][] = [
  ['#ff8fc4', '#e0559c', '#ffd0e6', '#b8357a'],
  ['#6fb6ff', '#3f7fe0', '#cde6ff', '#2c5bb0'],
  ['#6ee09a', '#33a868', '#d0f7df', '#1f7d4b'],
  ['#ffd75a', '#e0a91a', '#fff1b8', '#b07c0c']
]
const HAT = '#7c4dff', HAT_HI = '#a98bff', HAT_LO = '#5a2fd6', BAND = '#ff2d8a'
const BOW = '#18c4d8', BOW_LO = '#0e8fa0', SCARF = '#ff3b3b', SCARF_LO = '#c41f2a'
const TONGUE = '#ff4f8b', TONGUE_LO = '#d42a66', FRECKLE = '#8a3412'
const LENS = '#e8f6ff', BALL = '#ffd23f', BALL_LO = '#f08a00', WHITE = '#ffffff'

interface Shape { cy: number; ry: number; rx: (y: number) => number; p: number }
const SHAPES: Shape[] = [
  { cy: 30, ry: 14, rx: () => 15, p: 2 },
  { cy: 29, ry: 15.5, rx: () => 13, p: 2 },
  { cy: 31, ry: 12.5, rx: () => 17, p: 2.6 },
  { cy: 30, ry: 14.5, rx: y => 12.5 + 3 * Math.max(-1, Math.min(1, (y - 30) / 14.5)), p: 2 }
]

const cache = new Map<number, string>()

function draw(i: number): HTMLCanvasElement {
  const cv = document.createElement('canvas')
  cv.width = S; cv.height = S
  const g = cv.getContext('2d')!
  const [color, glasses, hat, antennae, freckles, tongue, neck] = CAST[i]!.t
  const [base, shade, light, deep] = BODY[color]!
  const sh = SHAPES[i % 4]!
  const eyeStyle = (i * 5 + (i >> 2)) % 3
  const mouthStyle = (i * 7 + 1) % 3
  const pose = (i * 2 + (i >> 3)) % 3
  const px = (x: number, y: number, c: string, w = 1, h = 1) => { g.fillStyle = c; g.fillRect(Math.round(x), Math.round(y), w, h) }
  const disc = (x: number, y: number, r: number, c: string) => { for (let yy = Math.floor(y - r); yy <= Math.ceil(y + r); yy++) for (let xx = Math.floor(x - r); xx <= Math.ceil(x + r); xx++) if ((xx + .5 - x) ** 2 + (yy + .5 - y) ** 2 <= r * r) px(xx, yy, c) }
  const inside = (x: number, y: number) => {
    const dx = Math.abs((x + .5 - CX) / sh.rx(y + .5)), dy = Math.abs((y + .5 - sh.cy) / sh.ry)
    return dx ** sh.p + dy ** sh.p <= 1
  }
  let top = 0
  while (top < S && !inside(CX, top)) top++
  let bot = S - 1
  while (bot > 0 && !inside(CX, bot)) bot--
  const side = (y: number) => { let x = CX; while (x > 0 && inside(x - 1, y)) x--; return x }
  const wide = i % 4 === 2
  const eyeY = sh.cy - (wide ? 4 : 6)
  const eL = CX - 7, eR = CX + 4

  g.fillStyle = 'rgba(23,10,46,.16)'
  for (let x = CX - 13; x <= CX + 12; x++) { const k = (x + .5 - CX) / 13; const h = Math.round(2.2 * Math.sqrt(Math.max(0, 1 - k * k))); if (h > 0) g.fillRect(x, bot + 3 - h, 1, h * 2 - 1) }

  if (antennae) {
    for (const m of [-1, 1]) {
      const x0 = CX + m * 6, y0 = top + 4, x1 = CX + m * 12, y1 = Math.max(4, top - 8)
      for (let k = 0; k <= 12; k++) { const t = k / 12, wob = Math.sin(t * Math.PI * 1.6) * 1.6 * m; disc(x0 + (x1 - x0) * t + wob, y0 + (y1 - y0) * t, 1.2, INK) }
      disc(x1, y1, 3.2, INK); disc(x1, y1, 2.2, BALL); disc(x1 + .6, y1 + .7, 1.1, BALL_LO); px(x1 - 1.6, y1 - 1.6, WHITE)
    }
  }

  const sL = side(sh.cy + 2), sR = 2 * CX - sL
  const hands: [number, number][] = pose === 0 ? [[sL - 1, sh.cy + 6], [sR, sh.cy + 6]] : pose === 1 ? [[sL - 1, sh.cy + 6], [sR + 3, sh.cy - 6]] : [[sL - 3, sh.cy - 5], [sR + 3, sh.cy - 5]]
  const roots: [number, number][] = [[sL + 2, sh.cy + 2], [sR - 2, sh.cy + 2]]
  for (const pass of [0, 1]) hands.forEach(([hx, hy], k) => {
    const [rx0, ry0] = roots[k]!
    for (let s = 0; s <= 8; s++) { const t = s / 8; disc(rx0 + (hx - rx0) * t, ry0 + (hy - ry0) * t, pass ? 1.4 : 2.4, pass ? base : INK) }
    disc(hx, hy, pass ? 1.9 : 2.9, pass ? base : INK)
  })
  for (const fx of [CX - 6, CX + 5]) { disc(fx + .5, bot, 3.3, INK); disc(fx + .5, bot, 2.3, shade); px(fx - 1, bot - 1, base, 2, 1) }

  for (let y = 0; y < S; y++) for (let x = 0; x < S; x++) {
    if (!inside(x, y)) continue
    const edge = !inside(x - 1, y) || !inside(x + 1, y) || !inside(x, y - 1) || !inside(x, y + 1)
    if (edge) { px(x, y, INK); continue }
    const t = ((x + .5 - CX) / sh.rx(y) * .6 + (y + .5 - sh.cy) / sh.ry * .8)
    const chk = (x + y) % 2 === 0
    let c = base
    if (t > .62) c = shade
    else if (t > .48) c = chk ? shade : base
    else if (t < -.66) c = light
    else if (t < -.52) c = chk ? light : base
    const inner = inside(x - 2, y) && inside(x + 2, y) && inside(x, y + 2)
    if (!inner && t > .3) c = deep
    px(x, y, c)
  }
  const hx = Math.round(CX - sh.rx(sh.cy - sh.ry * .5) * .55), hy = Math.round(sh.cy - sh.ry * .62)
  px(hx, hy, WHITE, 3, 1); px(hx - 1, hy + 1, WHITE, 2, 2); px(hx + 3, hy - 1, light)

  px(CX - 12, eyeY + 6, light, 4, 2); px(CX + 8, eyeY + 6, light, 4, 2)
  if (freckles) for (const [dx, dy] of [[-11, 5], [-9, 6], [-11, 7], [-8, 8], [9, 5], [11, 6], [9, 7], [12, 8]] as const) px(CX + dx, eyeY + dy, FRECKLE)

  for (const ex of [eL, eR]) {
    if (eyeStyle === 0) { px(ex, eyeY, INK, 3, 4); px(ex, eyeY, WHITE); px(ex + 2, eyeY + 3, '#5a4a7a') }
    else if (eyeStyle === 1) { px(ex, eyeY - 1, INK, 4, 5); px(ex, eyeY - 1, deep); px(ex + 3, eyeY - 1, deep); px(ex, eyeY + 3, deep); px(ex + 3, eyeY + 3, deep); px(ex, eyeY - 1, INK); px(ex + 3, eyeY + 3, INK); px(ex + 1, eyeY, WHITE, 2, 2); px(ex + 2, eyeY + 2, '#9ad8ff') }
    else { px(ex, eyeY + 2, INK); px(ex + 1, eyeY + 1, INK, 2, 1); px(ex + 3, eyeY + 2, INK) }
  }

  const my = eyeY + 6
  if (tongue) {
    px(CX - 3, my, INK, 7, 1); px(CX - 3, my + 1, INK, 1, 2); px(CX + 3, my + 1, INK, 1, 2); px(CX - 2, my + 1, '#5a1f3d', 5, 2)
    px(CX - 2, my + 3, INK, 5, 1); px(CX - 1, my + 2, TONGUE, 3, 3); px(CX - 2, my + 3, INK, 1, 3); px(CX + 2, my + 3, INK, 1, 3); px(CX - 1, my + 5, INK, 3, 1); px(CX, my + 3, TONGUE_LO, 1, 2); px(CX - 1, my + 2, TONGUE, 1, 1)
  } else if (mouthStyle === 0) {
    px(CX - 3, my, INK); px(CX + 3, my, INK); px(CX - 2, my + 1, INK); px(CX + 2, my + 1, INK); px(CX - 1, my + 2, INK, 3, 1)
  } else if (mouthStyle === 1) {
    px(CX - 3, my, INK); px(CX - 2, my + 1, INK); px(CX - 1, my + 1, INK); px(CX, my, INK); px(CX + 1, my + 1, INK); px(CX + 2, my + 1, INK); px(CX + 3, my, INK)
  } else {
    px(CX - 3, my, INK, 7, 1); px(CX - 3, my + 1, INK, 1, 2); px(CX + 3, my + 1, INK, 1, 2); px(CX - 2, my + 3, INK, 5, 1); px(CX - 2, my + 1, WHITE, 5, 1); px(CX - 2, my + 2, '#5a1f3d', 5, 1)
  }

  if (glasses) {
    for (const ex of [eL, eR]) {
      const ox = ex + 1.5, oy = eyeY + 1.5
      for (let y = Math.floor(oy - 5); y <= oy + 5; y++) for (let x = Math.floor(ox - 5); x <= ox + 5; x++) {
        const d = Math.hypot(x + .5 - ox, y + .5 - oy)
        if (d <= 4.6 && d > 3.5) px(x, y, INK)
      }
      g.globalAlpha = .38
      for (let y = Math.floor(oy - 4); y <= oy + 4; y++) for (let x = Math.floor(ox - 4); x <= ox + 4; x++) if (Math.hypot(x + .5 - ox, y + .5 - oy) <= 3.5) px(x, y, LENS)
      g.globalAlpha = 1
      px(ox - 2, oy - 2, WHITE, 2, 1); px(ox - 2, oy - 1, WHITE)
    }
    px(CX - 2, eyeY + 1, INK, 4, 1)
    px(side(eyeY + 1), eyeY, INK, eL - 3 - side(eyeY + 1), 1); px(eR + 6, eyeY, INK, 2 * CX - side(eyeY + 1) - eR - 6, 1)
  }

  const ny = sh.cy + (neck === 2 ? (wide ? 8 : 9) : (wide ? 8 : 7))
  if (neck === 1) {
    let x0 = side(ny + 1) - 1
    const x1 = 2 * CX - x0
    for (let x = x0; x < x1; x++) { px(x, ny - 1, INK); px(x, ny, (x >> 1) % 2 ? SCARF : WHITE); px(x, ny + 1, (x >> 1) % 2 ? SCARF : WHITE); px(x, ny + 2, SCARF_LO); px(x, ny + 3, INK) }
    px(x0 - 1, ny, INK, 1, 3); px(x1, ny, INK, 1, 3)
    const tx = CX + 5
    px(tx - 1, ny + 3, INK, 1, 8); px(tx + 4, ny + 3, INK, 1, 8); px(tx, ny + 3, SCARF, 4, 6); px(tx, ny + 5, WHITE, 4, 1); px(tx + 3, ny + 3, SCARF_LO, 1, 6)
    for (let k = 0; k < 4; k++) { px(tx + k, ny + 9, k % 2 ? SCARF : INK); px(tx + k, ny + 10, k % 2 ? INK : SCARF) }
    x0 = 0
  } else if (neck === 2) {
    const by = ny
    for (const m of [-1, 1]) {
      for (let k = 0; k < 5; k++) { const h = 1 + Math.floor(k * .6); const x = CX + m * (2 + k); px(x, by - h, INK, 1, 2 * h + 1); if (h > 1) px(x, by + 1 - h, k > 2 ? BOW_LO : BOW, 1, 2 * h - 1) }
      px(CX + m * 7, by - 3, INK, 1, 7)
    }
    px(CX - 4, by - 1, WHITE); px(CX + 4, by - 1, WHITE)
    px(CX - 2, by - 2, INK, 4, 1); px(CX - 2, by + 2, INK, 4, 1); px(CX - 2, by - 1, INK, 1, 3); px(CX + 1, by - 1, INK, 1, 3); px(CX - 1, by - 1, BOW_LO, 2, 3); px(CX - 1, by - 1, BOW, 1, 2)
  }

  if (hat) {
    const by = top + 2
    px(CX - 10, by, INK, 21, 3); px(CX - 9, by + 1, HAT, 19, 1); px(CX - 9, by + 1, HAT_HI, 4, 1)
    const ct = by - 10
    px(CX - 6, ct, INK, 13, 1); px(CX - 6, ct, INK, 1, 10); px(CX + 6, ct, INK, 1, 10)
    px(CX - 5, ct + 1, HAT, 11, 9); px(CX + 3, ct + 1, HAT_LO, 3, 9); px(CX - 4, ct + 2, HAT_HI, 1, 4); px(CX - 3, ct + 2, HAT_HI, 1, 2)
    px(CX - 5, by - 3, BAND, 11, 2); px(CX - 5, by - 1, INK, 11, 1); px(CX + 1, by - 3, '#ffd23f', 2, 2)
  }
  return cv
}

export function creatureUrl(i: number): string {
  const hit = cache.get(i)
  if (hit) return hit
  let url = ''
  try { url = draw(i).toDataURL('image/png') } catch {}
  if (url) cache.set(i, url)
  return url
}

export function creatureCanvas(i: number): HTMLCanvasElement { return draw(i) }
