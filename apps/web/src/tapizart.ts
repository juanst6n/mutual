const S = 127, T = 28, GAP = 3, M = 3
export const GRID = { S, T, GAP, M }
const INK = '#170a2e', CREAM = '#fff1f9', ACC = '#ffd23f', MAIN = '#e0368c'
const BIG: Record<string, string[]> = {
  '1': ['...##..', '..###..', '.####..', '...##..', '...##..', '...##..', '...##..', '...##..', '...##..', '.######'],
  '2': ['.#####.', '##...##', '.....##', '.....##', '....##.', '...##..', '..##...', '.##....', '##.....', '#######'],
  '3': ['.#####.', '##...##', '.....##', '.....##', '..####.', '.....##', '.....##', '.....##', '##...##', '.#####.'],
  '4': ['....##.', '...###.', '..####.', '.##.##.', '##..##.', '#######', '#######', '....##.', '....##.', '....##.'],
  '6': ['..####.', '.##....', '##.....', '##.....', '######.', '##...##', '##...##', '##...##', '##...##', '.#####.'],
  '8': ['.#####.', '##...##', '##...##', '##...##', '.#####.', '##...##', '##...##', '##...##', '##...##', '.#####.'],
}
const SMALL: Record<string, string[]> = {
  '0': ['.###.', '##.##', '##.##', '##.##', '##.##', '##.##', '.###.'],
  '1': ['.##..', '###..', '.##..', '.##..', '.##..', '.##..', '####.'],
  '2': ['.###.', '##.##', '...##', '..##.', '.##..', '##...', '#####'],
  '4': ['...#.', '..##.', '.###.', '##.#.', '#####', '...#.', '...#.'],
  '5': ['#####', '##...', '####.', '...##', '...##', '##.##', '.###.'],
  '6': ['.###.', '##...', '##...', '####.', '##.##', '##.##', '.###.'],
  '8': ['.###.', '##.##', '##.##', '.###.', '##.##', '##.##', '.###.'],
  '9': ['.###.', '##.##', '##.##', '.####', '...##', '...##', '.###.'],
  '3': ['####.', '...##', '...##', '.###.', '...##', '...##', '####.'],
  '7': ['#####', '...##', '..##.', '..##.', '.##..', '.##..', '.##..'],
}
const TILE: Record<number, [string, string, string, string]> = {
  2: ['#fff1f9', '#ffffff', '#f0c3da', 'ink'],
  4: ['#ffc2dc', '#ffe1ee', '#e894bb', 'ink'],
  8: ['#ff9ec4', '#ffc8de', '#de6b9d', 'ink'],
  16: ['#e0368c', '#f46cae', '#a61d63', 'cream'],
  32: ['#c06ad6', '#da98e8', '#8f43a8', 'cream'],
  64: ['#8b5cf6', '#ad89ff', '#5f35c8', 'cream'],
  128: ['#6a34b0', '#8c5ad0', '#471d83', 'cream'],
  256: ['#3fbf8a', '#77dcb0', '#248c66', 'cream'],
  512: ['#35b2e6', '#7ad2f4', '#1c82b6', 'cream'],
  1024: ['#ff8a3d', '#ffb57c', '#d5621b', 'cream'],
  2048: ['#ffd23f', '#ffeb92', '#d6a20b', 'ink'],
  4096: ['#2a1650', '#4a2d84', '#12082a', 'gold'],
}
const CLOUD = ['.....aaaa.......', '...aaaaaaa.aaa..', '..aaaaaaaaaaaaa.', '.aaaaaaaaaaaaaaa', 'aaaaaaaaaaaaaaaa', '.bbbbbbbbbbbbbb.']
const TREE = ['..aa..', '.aaaa.', 'aaaaaa', 'aabaaa', '.aaaa.', '..cc..', '..cc..']
const HEART = ['.aa.aa.', 'abaaaaa', 'aaaaaaa', '.aaaaa.', '..aaa..', '...a...']
const hex = (h: string) => [1, 3, 5].map(i => parseInt(h.slice(i, i + 2), 16))
const mix = (a: string, b: string, t: number) => { const A = hex(a), B = hex(b); return '#' + A.map((v, i) => Math.round(v + (B[i] - v) * t).toString(16).padStart(2, '0')).join('') }
const rng = (s: number) => () => (s = (s * 1664525 + 1013904223) >>> 0) / 4294967296
type G = CanvasRenderingContext2D
const bmp = (g: G, rows: string[], x: number, y: number, pal: Record<string, string>) => rows.forEach((r, j) => [...r].forEach((k, i) => { if (k !== '.') { g.fillStyle = pal[k]!; g.fillRect(x + i, y + j, 1, 1) } }))

function world(g: G, S: number, dark: boolean) {
  const P = dark
    ? { bands: ['#0b0420', '#170a2e', '#22113f', '#2a1650', '#3a1d68', '#4a2580'], far: '#2a1650', near: '#1d0e3a', nearHi: '#2c1652', leaf: '#2a9a6c', brick: '#5c1f52', cloud: ['#3a2366', '#2a1650'] }
    : { bands: ['#6a34b0', '#9550c3', '#c06ad6', '#e186cd', '#ff9ec4', '#ffc4dc'], far: mix('#43207e', '#c06ad6', .45), near: '#43207e', nearHi: mix('#43207e', '#ffffff', .18), leaf: '#3fbf8a', brick: '#8a2f72', cloud: [CREAM, mix(CREAM, '#ff9ec4', .6)] }
  const top = 96
  for (let y = 0; y < top; y++) {
    const k = y / top * P.bands.length, i = Math.min(P.bands.length - 1, Math.floor(k)), fr = k - i
    for (let x = 0; x < S; x++) {
      const d = i < P.bands.length - 1 && ((fr > .72 && (x + y) % 2 === 0) || fr > .88)
      g.fillStyle = (d ? P.bands[i + 1] : P.bands[i])!; g.fillRect(x, y, 1, 1)
    }
  }
  g.fillStyle = P.bands[P.bands.length - 1]!; g.fillRect(0, top, S, S - top)
  const r = rng(dark ? 9 : 5)
  for (let i = 0; i < (dark ? 30 : 12); i++) {
    const x = Math.floor(r() * S), y = Math.floor(r() * 70), c = dark ? (i % 4 ? CREAM : ACC) : CREAM
    g.fillStyle = c; g.fillRect(x, y, 1, 1)
    if (i % 5 === 0) { g.globalAlpha = .5; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.globalAlpha = 1 }
  }
  if (dark) {
    const mx = 98, my = 20
    for (let y = -7; y <= 7; y++) for (let x = -7; x <= 7; x++) { const d = x * x + y * y; if (d <= 49) { g.fillStyle = d > 36 ? '#f2d98a' : '#fff4c9'; g.fillRect(mx + x, my + y, 1, 1) } }
    g.fillStyle = '#f2d98a'; g.fillRect(mx - 2, my - 2, 2, 2); g.fillRect(mx + 2, my + 2, 3, 2); g.fillRect(mx + 3, my - 3, 1, 1)
  } else {
    const sx = 100, sy = 24
    for (let y = -8; y <= 8; y++) for (let x = -8; x <= 8; x++) { const d = x * x + y * y; if (d <= 64) { g.fillStyle = d > 49 ? '#ffb84a' : ACC; g.fillRect(sx + x, sy + y, 1, 1) } }
    g.fillStyle = '#fff3b0'; g.fillRect(sx - 4, sy - 4, 3, 2)
  }
  const cl = { a: P.cloud[0]!, b: P.cloud[1]! }
  bmp(g, CLOUD, 6, 30, cl)
  bmp(g, CLOUD, 70, 46, cl)
  bmp(g, CLOUD.map(s => s.slice(2)), -4, 60, cl)
  for (let x = 0; x < S; x++) { const y1 = Math.round(76 + 6 * Math.sin(x * .09 + 1) + 4 * Math.sin(x * .23)); g.fillStyle = P.far; g.fillRect(x, y1, 1, S - y1) }
  for (let x = 0; x < S; x++) { const y2 = Math.round(90 + 5 * Math.sin(x * .07 + 3) + 3 * Math.sin(x * .19 + 1)); g.fillStyle = P.near; g.fillRect(x, y2, 1, S - y2); g.fillStyle = P.nearHi; g.fillRect(x, y2, 1, 1) }
  const t = rng(11), dk = mix(P.near, '#000000', .35)
  for (let i = 0; i < 7; i++) bmp(g, TREE, Math.round(t() * (S - 6)), Math.round(84 + t() * 8), { a: P.leaf, b: mix(P.leaf, '#ffffff', .3), c: dk })
  const gy = 106
  g.fillStyle = P.leaf; g.fillRect(0, gy, S, 2); g.fillStyle = mix(P.leaf, '#000000', .3); g.fillRect(0, gy + 2, S, 1)
  const mort = mix(P.brick, '#000000', .45), hi = mix(P.brick, '#ffffff', .25)
  for (let y = gy + 3; y < S; y++) for (let x = 0; x < S; x++) {
    const row = Math.floor((y - gy - 3) / 5), yy = (y - gy - 3) % 5, xx = (x + (row % 2) * 4) % 8
    g.fillStyle = yy === 4 || xx === 7 ? mort : yy === 0 || xx === 0 ? hi : P.brick; g.fillRect(x, y, 1, 1)
  }
  if (dark) for (let i = 0; i < 5; i++) { const x = 10 + i * 24 + (i % 2) * 7, y = 96 + (i % 3) * 3; g.fillStyle = ACC; g.fillRect(x, y, 1, 1); g.globalAlpha = .35; g.fillRect(x - 1, y, 3, 1); g.fillRect(x, y - 1, 1, 3); g.globalAlpha = 1 }
  g.fillStyle = 'rgba(23,10,46,.07)'; for (let y = 1; y < S; y += 2) g.fillRect(0, y, S, 1)
}

function digits(g: G, text: string, cx: number, cy: number, fill: string, line: string | null) {
  const big = text.length <= 2, F = big ? BIG : SMALL, w = big ? 7 : 5, h = big ? 10 : 7, gap = 1
  const W = text.length * w + (text.length - 1) * gap, x0 = Math.round(cx - W / 2), y0 = Math.round(cy - h / 2)
  const on: [number, number][] = []
  ;[...text].forEach((c, n) => (F[c] ?? []).forEach((r, y) => [...r].forEach((b, x) => { if (b === '#') on.push([x0 + n * (w + gap) + x, y0 + y]) })))
  if (line && text.length >= 4) { g.fillStyle = line; for (const [x, y] of on) { g.fillRect(x + 1, y + 1, 1, 1); g.fillRect(x, y + 1, 1, 1) } }
  else if (line) { g.fillStyle = line; for (const [x, y] of on) for (let dy = -1; dy <= 2; dy++) for (let dx = -1; dx <= 1; dx++) g.fillRect(x + dx, y + dy, 1, 1) }
  g.fillStyle = fill; for (const [x, y] of on) g.fillRect(x, y, 1, 1)
}

function tile(g: G, v: number, x: number, y: number, s: number) {
  const [b, hi, lo, kind] = TILE[Math.min(v, 4096)] ?? TILE[4096]!
  g.fillStyle = INK; g.fillRect(x + 1, y, s - 2, s); g.fillRect(x, y + 1, s, s - 2)
  g.fillStyle = b; g.fillRect(x + 1, y + 1, s - 2, s - 2)
  g.fillStyle = hi; g.fillRect(x + 1, y + 1, s - 2, 2); g.fillRect(x + 1, y + 1, 2, s - 2)
  g.fillStyle = lo; g.fillRect(x + 1, y + s - 3, s - 2, 2); g.fillRect(x + s - 3, y + 1, 2, s - 2)
  g.fillStyle = '#ffffff'; g.fillRect(x + 3, y + 3, 2, 1)
  if (v === 2048) bmp(g, HEART, x + s - 10, y + 4, { a: MAIN, b: CREAM })
  if (v >= 1024) { g.fillStyle = INK; [[3, s - 5], [s - 5, s - 5]].forEach(([a, c]) => g.fillRect(x + a, y + c, 2, 2)) }
  const cx = x + s / 2 - .5, cy = y + s / 2 - .5
  if (kind === 'ink') digits(g, String(v), cx, cy, INK, null)
  else if (kind === 'cream') digits(g, String(v), cx, cy, CREAM, INK)
  else digits(g, String(v), cx, cy, ACC, '#000000')
}

const ICON: Record<'undo' | 'newg' | 'sound' | 'mute' | 'share' | 'pause' | 'play' | 'help' | 'zoom' | 'unzoom' | 'full' | 'unfull' | 'auto', string[]> = {
  auto: ['..######..', '.#......#.', '#..#.....#', '#..###...#', '#..#####.#', '#..#####.#', '#..###...#', '#..#.....#', '.#......#.', '..######..'],
  full: ['###....###', '#........#', '#........#', '..........', '..........', '..........', '..........', '#........#', '#........#', '###....###'],
  unfull: ['..........', '...#..#...', '...#..#...', '.###..###.', '..........', '..........', '.###..###.', '...#..#...', '...#..#...', '..........'],
  zoom: ['..####....', '.#....#...', '#..##..#..', '#.####.#..', '#..##..#..', '.#....#...', '..#####...', '......##..', '.......##.', '........##'],
  unzoom: ['..####....', '.#....#...', '#......#..', '#.####.#..', '#......#..', '.#....#...', '..#####...', '......##..', '.......##.', '........##'],
  help: ['..####....', '.##..##...', '.....##...', '....##....', '...##.....', '...##.....', '..........', '...##.....', '...##.....', '..........'],
  share: ['....#.....', '...###....', '..#.#.#...', '....#.....', '....#.....', '#...#...#.', '#.......#.', '#.......#.', '#########.', '..........'],
  undo: ['...#......', '..##......', '.#######..', '########..', '.##....##.', '..#.....##', '........##', '........##', '.......##.', '..######..'],
  newg: ['...####.#.', '.##....##.', '.#....###.', '#.........', '#.........', '#.........', '.#......#.', '.##....##.', '...####...', '..........'],
  mute: ['....#.....', '...##.....', '.####.#..#', '#####..##.', '#####..##.', '.####.#..#', '...##.....', '....#.....', '..........', '..........'],
  pause: ['..........', '.###..###.', '.###..###.', '.###..###.', '.###..###.', '.###..###.', '.###..###.', '.###..###.', '.###..###.', '..........'],
  play: ['.#........', '.###......', '.#####....', '.#######..', '.########.', '.#######..', '.#####....', '.###......', '.#........', '..........'],
  sound: ['....#.....', '...##..#..', '.####...#.', '#####.#.#.', '#####.#.#.', '.####...#.', '...##..#..', '....#.....', '..........', '..........'],
}

const mk = (w: number, h: number) => { const c = document.createElement('canvas'); c.width = w; c.height = h; return [c, c.getContext('2d')!] as const }
const cache = new Map<string, string>()
const memo = (k: string, f: () => string) => { let v = cache.get(k); if (!v) { v = f(); cache.set(k, v) } return v }

export const worldUrl = (dark: boolean) => memo('w' + dark, () => {
  const [c, g] = mk(S, S)
  world(g, S, dark)
  for (let i = 0; i < 16; i++) {
    const x = M + (i % 4) * (T + GAP), y = M + Math.floor(i / 4) * (T + GAP)
    g.fillStyle = 'rgba(23,10,46,.30)'; g.fillRect(x + 1, y + 1, T - 2, T - 2)
    g.fillStyle = 'rgba(23,10,46,.55)'; g.fillRect(x + 1, y, T - 2, 1); g.fillRect(x, y + 1, 1, T - 2)
    g.fillStyle = 'rgba(255,241,249,.35)'; g.fillRect(x + 1, y + T - 1, T - 2, 1); g.fillRect(x + T - 1, y + 1, 1, T - 2)
  }
  return c.toDataURL()
})

export const tileUrl = (v: number) => memo('t' + v, () => { const [c, g] = mk(T, T); tile(g, v, 0, 0, T); return c.toDataURL() })

export const numUrl = (text: string) => memo('n' + text, () => {
  const [c, g] = mk(text.length * 6 + 2, 10)
  const on: [number, number][] = []
  ;[...text].forEach((ch, n) => (SMALL[ch] ?? []).forEach((r, y) => [...r].forEach((b, x) => { if (b === '#') on.push([1 + n * 6 + x, 1 + y]) })))
  g.fillStyle = MAIN; for (const [x, y] of on) g.fillRect(x + 1, y + 1, 1, 1)
  g.fillStyle = CREAM; for (const [x, y] of on) g.fillRect(x, y, 1, 1)
  return c.toDataURL()
})

export const buttonUrl = (icon: keyof typeof ICON, on: boolean, dis: boolean) => memo(`b${icon}${on}${dis}`, () => {
  const s = 24, [c, g] = mk(s, s)
  const [b, hi, lo] = dis ? ['#8a7a96', '#a99bb4', '#6b5c78'] : on ? [ACC, '#ffeb92', '#d6a20b'] : [MAIN, '#f46cae', '#a61d63']
  g.fillStyle = INK; g.fillRect(1, 0, s - 2, s); g.fillRect(0, 1, s, s - 2)
  g.fillStyle = b; g.fillRect(1, 1, s - 2, s - 2)
  g.fillStyle = hi; g.fillRect(1, 1, s - 2, 2); g.fillRect(1, 1, 2, s - 2)
  g.fillStyle = lo; g.fillRect(1, s - 3, s - 2, 2); g.fillRect(s - 3, 1, 2, s - 2)
  const rows = ICON[icon], oy = icon === 'sound' || icon === 'mute' ? 8 : 7
  if (!on) bmp(g, rows.map(r => r.replace(/#/g, 'b')), 7, oy + 1, { b: dis ? '#6b5c78' : '#7d1450' })
  bmp(g, rows.map(r => r.replace(/#/g, 'a')), 7, oy, { a: on ? INK : CREAM })
  return c.toDataURL()
})
