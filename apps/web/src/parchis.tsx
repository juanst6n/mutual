import { useCallback, useEffect, useRef, useState, type PointerEvent as RPointerEvent } from 'react'
import { api, reducedMotion, storage, useApp, Icon } from './app.tsx'
import { META, USE_BONUS, USE_SUM, isGame, legalMoves, newGame, play, roll, tokenPiece, tokenUse, type Game } from '../../../packages/core/parchis.ts'
import { choose, type Persona } from '../../../packages/core/parchisbot.ts'
import { cryptoDice } from '../../../packages/core/dice.ts'
import { startTheme, stopTheme } from './music.ts'
import { playGame, playParchis, setSoundEnabled, soundEnabled } from './sound.ts'
import { buttonUrl } from './tapizart.ts'
import { useFullscreen } from './fullscreen.ts'
import { B, SPRITE_URL, TEAM, boardCanvas, setView, homeCenter, drawHomeFrame, burst, cellCenter, dieUrl, drawBadge, drawParticle, drawRing, drawToken, tokenUrl, layout, loadSprites, pose, poof, sprite, trail, type Particle, type Pt } from './parchisart.ts'

type Seat = 'you' | Persona | 'human'
export interface NetEv { q: number; s: number; k: 'r' | 'm'; v: number }
export interface NetView { id: string; status: string; n: number; owner: string; me: number; seats: { did: string | null; persona: Persona | null; status: string; human: boolean; auto?: boolean }[]; g: Game; seq: number; version: number; deadline: number | null; created: number; inviteUntil: number; events: NetEv[] | null }
export interface NetProps { view: NetView; names: string[]; onLeave: () => void; onQuit?: () => void }
const netSeats = (v: NetView): Seat[] => v.seats.map((s, i) => i === v.me ? 'you' : s.human ? 'human' : (s.persona ?? 'lola'))
interface Saved { v: 2; seats: Seat[]; g: Game }
const KEY = 'parchis'
const NAMES: Record<Persona, string> = { pipo: 'Pipo', mika: 'Mika', lola: 'Lola' }
import { MOOD_IDS, isMood, type MoodId } from '../../../packages/core/moods.ts'
import { moodSprite } from './moodsprite.tsx'
import { MoodArt } from './moods.tsx'
const BOTS: Persona[] = ['lola', 'pipo', 'mika']
const ZOOM = 1.55
const USER_ZOOM = 1.7
const FX = 2
const dice = cryptoDice()

const valid = (x: unknown): x is Saved => {
  const s = x as Saved
  if (!s || s.v !== 2 || !isGame(s.g) || !Array.isArray(s.seats) || !s.g || ![2, 3, 4].includes(s.g.n) || s.seats.length !== s.g.n || s.seats[0] !== 'you') return false
  const g = s.g
  return Array.isArray(g.pos) && g.pos.length === g.n && g.pos.every(r => Array.isArray(r) && r.length === 4 && r.every(p => Number.isInteger(p) && p >= -1 && p <= META)) &&
    Array.isArray(g.at) && g.at.length === g.n && Array.isArray(g.colors) && g.colors.length === g.n && ['roll', 'move', 'bonus', 'over'].includes(g.phase) && Number.isInteger(g.turn) && g.turn >= 0 && g.turn < g.n
}
const read = (): Saved | null => { try { const x = JSON.parse(storage.get(KEY) ?? 'null'); return valid(x) ? x : null } catch { return null } }
const write = (s: Saved | null) => { try { storage.set(KEY, s ? JSON.stringify(s) : '') } catch {} }
const wait = (ms: number) => new Promise<void>(r => setTimeout(r, ms))
const ease = (u: number) => u * u * (3 - 2 * u)
const dq = () => { try { return matchMedia('(prefers-color-scheme: dark)') } catch { return null } }

interface Mover { c: number; seat: number; piece: number; path: Pt[]; stepMs: number; kind: 'walk' | 'fly' }
interface Cam { s: number; x: number; y: number }

export default function Parchis({ net }: { net?: NetProps } = {}) {
  const { t, locale, me } = useApp()
  const online = !!net
  const [share, setShare] = useState<null | 'ask' | 'busy' | 'done' | 'err' | 'conn'>(null)
  const saved = useRef<Saved | null>(online ? null : read())
  const [seats, setSeats] = useState<Seat[]>(() => net ? netSeats(net.view) : saved.current?.seats ?? ['you', 'lola'])
  const [g, setG] = useState<Game | null>(() => net ? net.view.g : saved.current?.g ?? null)
  const netRef = useRef(net?.view ?? null)
  const seqRef = useRef(net?.view.seq ?? 0)
  const queue = useRef<NetEv[]>([])
  const [qn, setQn] = useState(0)
  const [netErr, setNetErr] = useState('')
  const gRef = useRef(g); gRef.current = g
  const seatsRef = useRef(seats); seatsRef.current = seats
  const [started, setStarted] = useState(false)
  const [paused, setPaused] = useState(false)
  const [quitAsk, setQuitAsk] = useState(false)
  const pausedRef = useRef(false); pausedRef.current = paused
  const [count, setCount] = useState<2 | 3 | 4>(() => (saved.current?.g.n as 2 | 3 | 4) ?? 4)
  const [faces, setFaces] = useState<[number, number]>([5, 5])
  const [sel, setSel] = useState(0)
  const [zoomOn, setZoomOn] = useState(() => storage.get('pchZoom') === '1')
  const [magic, setMagic] = useState(() => !reducedMotion())
  useEffect(() => { if (!magic) return; const a = setTimeout(() => playGame('magic'), 80), b = setTimeout(() => setMagic(false), 1500); return () => { clearTimeout(a); clearTimeout(b) } }, [])
  const zoomRef = useRef(zoomOn); zoomRef.current = zoomOn
  const shownRef = useRef<number[]>([])
  const [rolling, setRolling] = useState(false)
  const [busy, setBusy] = useState(false)
  const busyRef = useRef(false)
  const [note, setNote] = useState('')
  const [help, setHelp] = useState(false)
  const [sound, setSound] = useState(soundEnabled())
  const [blink, setBlink] = useState(false)
  const dark = useRef(!!dq()?.matches)
  const view = useRef<HTMLDivElement>(null)
  const cam = useRef<HTMLDivElement>(null)
  const board = useRef<HTMLCanvasElement>(null)
  const fx = useRef<HTMLCanvasElement>(null)
  const parts = useRef<Particle[]>([])
  const mover = useRef<{ m: Mover; at: Pt; p: ReturnType<typeof pose> } | null>(null)
  const camState = useRef<Cam>({ s: 1, x: B / 2, y: B / 2 })
  const raf = useRef(0)
  const gen = useRef(0)
  const rnd = useRef(Math.random)
  const dieBtn = useRef<HTMLButtonElement>(null)
  const startedRef = useRef(false); startedRef.current = started
  const [mascot, setMascot] = useState<MoodId | null>(() => { const v = storage.get('pchMascot'); return isMood(v) ? v : null })
  const mascotRef = useRef<MoodId | null>(mascot); mascotRef.current = mascot
  const pickMascot = (m: MoodId | null) => { setMascot(m); try { storage.set('pchMascot', m ?? '') } catch {} playParchis('pick') }
  const calm = reducedMotion()

  const noteTimer = useRef<ReturnType<typeof setTimeout>>(undefined)
  const flash = (s: string) => { setNote(s); clearTimeout(noteTimer.current); noteTimer.current = setTimeout(() => setNote(''), 1600) }
  const persist = (x: Game, s = seatsRef.current) => { if (!online) write({ v: 2, seats: s, g: x }) }
  const seatName = (s: number) => { const v = seats[s]; return v === 'you' || !v ? t('pchYou') : v === 'human' ? (net?.names[s] || t('someone')) : NAMES[v] }

  const draw = useCallback(() => {
    const x = gRef.current, cv = board.current, fc = fx.current
    if (!cv || !fc) return
    const c = cv.getContext('2d')!, f = fc.getContext('2d')!
    c.imageSmoothingEnabled = false; f.imageSmoothingEnabled = false
    if (x) setView(x.colors[Math.max(0, seatsRef.current.indexOf('you'))] ?? 0)
    c.drawImage(boardCanvas(dark.current), 0, 0)
    if (x && x.phase !== 'over' && turnOnRef.current) drawHomeFrame(c, x.colors[x.turn]!, turnBlinkRef.current)
    if (x) {
      const toks = layout(x), mv = mover.current
      const legal = !busyRef.current && seatsRef.current[x.turn] === 'you' && (x.phase === 'move' || x.phase === 'bonus') ? shownRef.current : []
      for (const tk of toks) {
        if (mv && mv.m.seat === tk.seat && mv.m.piece === tk.piece) continue
        const hl = tk.seat === x.turn && legal.includes(tk.piece)
        if (hl) drawRing(c, tk.x, tk.y, blinkRef.current ? '#ffd23f' : '#ffffff')
        drawToken(c, tk.c, tk.x, tk.y, false, tk.seat >= 0 && seatsRef.current[tk.seat] === 'you' && mascotRef.current ? moodSprite(mascotRef.current) : null)
      }
    }
    f.clearRect(0, 0, fc.width, fc.height)
    if (x && x.phase !== 'over') {
      const lg = !busyRef.current && seatsRef.current[x.turn] === 'you' && (x.phase === 'move' || x.phase === 'bonus') ? shownRef.current : []
      if (lg.length > 1) for (const tk of layout(x)) if (tk.seat === x.turn && lg.includes(tk.piece)) drawBadge(f, tk.piece + 1, tk.x * FX, tk.y * FX, blinkRef.current, FX)
    }
    const mv = mover.current
    if (mv) {
      const { m, at, p } = mv, w = 17 * FX
      f.fillStyle = 'rgba(23,10,46,.28)'
      f.beginPath(); f.ellipse(at.x * FX, (at.y + 5) * FX, w * .32 * (1 + p.dy / 40), w * .1, 0, 0, Math.PI * 2); f.fill()
      f.save()
      f.translate(Math.round((at.x + p.dx) * FX), Math.round((at.y + p.dy) * FX))
      f.rotate((m.kind === 'fly' ? p.rot : Math.sin(p.rot * Math.PI / 180) * 16) * Math.PI / 180); f.scale(p.sx * FX, p.sy * FX)
      drawToken(f, m.c, 0, 0, false, seatsRef.current[m.seat] === 'you' && mascotRef.current ? moodSprite(mascotRef.current) : null)
      f.restore()
    }
    for (const pt of parts.current) drawParticle(f, pt, FX)
  }, [])
  const blinkRef = useRef(false); blinkRef.current = blink
  const turnBlinkRef = useRef(false), turnOnRef = useRef(false)
  turnOnRef.current = started && !paused
  useEffect(() => {
    if (!started || paused || !g || g.phase === 'over') { turnBlinkRef.current = false; draw(); return }
    const id = setInterval(() => { turnBlinkRef.current = !turnBlinkRef.current; draw() }, 420)
    return () => clearInterval(id)
  }, [started, paused, g?.turn, g?.phase, draw])

  useEffect(() => { void loadSprites().then(draw) }, [draw])
  useEffect(() => { draw() }, [g, blink, busy, draw, started])
  useEffect(() => {
    const m = dq(); if (!m) return
    const f = () => { dark.current = m.matches; draw() }
    m.addEventListener?.('change', f); return () => m.removeEventListener?.('change', f)
  }, [draw])

  const applyCam = () => {
    const el = cam.current, v = view.current
    if (!el || !v) return
    const { s, x, y } = camState.current
    const tx = Math.min(0, Math.max(B - s * B, B / 2 - s * x)), ty = Math.min(0, Math.max(B - s * B, B / 2 - s * y))
    el.style.transform = `translate(${(tx / B * 100).toFixed(3)}%,${(ty / B * 100).toFixed(3)}%) scale(${s.toFixed(4)})`
  }

  const frame = (dt: number) => {
    const ps = parts.current
    for (let i = ps.length - 1; i >= 0; i--) { const p = ps[i]!; p.life -= dt; if (p.life <= 0) { ps.splice(i, 1); continue } p.vy += p.g * dt; p.x += p.vx * dt; p.y += p.vy * dt }
  }
  const push = (p: Particle) => { if (parts.current.length < 180) parts.current.push(p) }

  const animate = (dur: number, tick: (u: number, dt: number) => void, g0: number) => new Promise<void>(res => {
    let t0 = 0, prev = 0
    const loop = (now: number) => {
      if (g0 !== gen.current) { res(); return }
      if (!t0) { t0 = now; prev = now }
      if (pausedRef.current || document.hidden) { t0 += now - prev; prev = now; raf.current = requestAnimationFrame(loop); return }
      const dt = Math.min(.05, (now - prev) / 1000); prev = now
      const u = Math.min(1, (now - t0) / dur)
      frame(dt)
      tick(u, dt)
      applyCam(); draw()
      if (u >= 1) { res(); return }
      raf.current = requestAnimationFrame(loop)
    }
    raf.current = requestAnimationFrame(loop)
  })

  const zoomTo = async (s: number, at: Pt, ms: number, g0: number) => {
    if (calm) { camState.current = { s: 1, x: B / 2, y: B / 2 }; applyCam(); return }
    const a = { ...camState.current }
    await animate(ms, u => { const e = ease(u); camState.current = { s: a.s + (s - a.s) * e, x: a.x + (at.x - a.x) * e, y: a.y + (at.y - a.y) * e } }, g0)
  }

  const runMove = async (m: Mover, g0: number, zoom = true) => {
    if (calm || m.path.length < 2) { mover.current = null; return }
    const start = m.path[0]!
    mover.current = { m, at: start, p: { dx: 0, dy: 0, rot: 0, sx: 1, sy: 1 } }
    if (zoom) await zoomTo(ZOOM, start, 520, g0)
    const hops = m.path.length - 1, total = m.stepMs * hops
    let lastStep = -1
    await animate(total, u => {
      const f = u * hops, k = Math.min(hops - 1, Math.floor(f)), uu = u >= 1 ? 1 : f - k
      const a = m.path[k]!, b = m.path[k + 1]!, e = ease(uu)
      const at = { x: a.x + (b.x - a.x) * e, y: a.y + (b.y - a.y) * e }
      const dir = Math.sign(b.x - a.x) || Math.sign(b.y - a.y) || 1
      const p = m.kind === 'fly' ? { dx: 0, dy: -30 * Math.sin(Math.PI * uu), rot: uu * 540, sx: .9, sy: .9 } : pose(m.c, uu, k, dir)
      mover.current = { m, at, p }
      if (zoom) { const c = camState.current; camState.current = { s: c.s, x: c.x + (at.x - c.x) * .09, y: c.y + (at.y - c.y) * .09 } }
      if (m.kind === 'walk') trail(m.c, at.x, at.y + p.dy, uu, false, push, rnd.current)
      const step = u >= 1 ? hops : k
      if (step !== lastStep) {
        if (lastStep >= 0 && m.kind === 'walk') { trail(m.c, a.x, a.y, 1, true, push, rnd.current); playParchis('hop', m.c, lastStep) }
        lastStep = step
      }
    }, g0)
    const end = m.path[m.path.length - 1]!
    if (m.kind === 'walk') { burst(m.c, end.x, end.y, 14, push, rnd.current); playParchis('land', m.c) }
    mover.current = null
    await animate(220, () => {}, g0)
  }

  const userTarget = (): Pt => {
    const x = gRef.current
    if (!x) return { x: B / 2, y: B / 2 }
    const me = seatsRef.current.indexOf('you'), pieces = x.turn === me && shownRef.current.length ? shownRef.current : x.pos[me]!.map((_, i) => i)
    const pts = layout(x).filter(tk => tk.seat === me && pieces.includes(tk.piece))
    if (!pts.length) return { x: B / 2, y: B / 2 }
    return { x: pts.reduce((a, p) => a + p.x, 0) / pts.length, y: pts.reduce((a, p) => a + p.y, 0) / pts.length }
  }
  const settle = async (g0: number) => {
    await zoomTo(zoomRef.current ? USER_ZOOM : 1, zoomRef.current ? userTarget() : { x: B / 2, y: B / 2 }, 520, g0)
    await animate(Math.max(0, 500), () => {}, g0)
  }

  const pathFor = (x: Game, seat: number, piece: number, to: number): Pt[] => {
    const c = x.colors[seat]!, from = x.pos[seat]![piece]!
    if (from === -1) return [cellCenter(c, -1, piece), cellCenter(c, 0, piece)]
    const out: Pt[] = []
    for (let p = from; p <= to; p++) out.push(cellCenter(c, p, piece))
    return out
  }

  const doPlay = async (tk: number) => {
    const prev = gRef.current, g0 = gen.current
    if (!prev || busyRef.current) return
    busyRef.current = true; setBusy(true)
    const piece = tokenPiece(tk)
    try {
      const next = play(prev, tk), seat = prev.turn, c = prev.colors[seat]!
      const to = next.pos[seat]![piece]!
      const from = prev.pos[seat]![piece]!
      const path = pathFor(prev, seat, piece, to)
      const steps = Math.max(1, path.length - 1)
      if (from === -1) playParchis('exit', c)
      const stepMs = from === -1 ? 520 : Math.max(70, Math.min(seatsRef.current[seat] === 'you' ? 170 : 140, 1500 / steps))
      const captured: { seat: number; piece: number; from: number }[] = []
      for (let s = 0; s < prev.n; s++) for (let i = 0; i < 4; i++) if (s !== seat && prev.pos[s]![i]! >= 0 && next.pos[s]![i] === -1) captured.push({ seat: s, piece: i, from: prev.pos[s]![i]! })
      gRef.current = { ...prev, pos: prev.pos.map((r, s) => s === seat ? next.pos[s]! : r) }
      await runMove({ c, seat, piece, path, stepMs, kind: 'walk' }, g0)
      if (g0 !== gen.current) return
      for (const v of captured) {
        const vc = prev.colors[v.seat]!, at = cellCenter(vc, v.from, v.piece)
        poof(at.x, at.y, push, rnd.current); playParchis('capture')
        const mid = { x: (at.x + B / 2) / 2, y: (at.y + B / 2) / 2 }
        await runMove({ c: vc, seat: v.seat, piece: v.piece, path: [at, mid, cellCenter(vc, -1, v.piece)], stepMs: 360, kind: 'fly' }, g0, false)
        playParchis('home')
      }
      gRef.current = next; setG(next); persist(next)
      if (to === META && next.phase !== 'over') { playParchis('goal', c); burst(c, B / 2, B / 2, 24, push, rnd.current) }
      if (next.phase === 'bonus') { playParchis('bonus'); setNote('') }
      if (next.phase === 'over') {
        burst(c, B / 2, B / 2, 36, push, rnd.current)
        playParchis(seatsRef.current[next.winner] === 'you' ? 'win' : 'lose')
        persist(next)
      }
      await settle(g0)
    } finally { if (g0 === gen.current) { busyRef.current = false; setBusy(false) } }
  }

  const doRoll = async (forced?: [number, number]) => {
    const prev = gRef.current, g0 = gen.current
    if (!prev || prev.phase !== 'roll' || busyRef.current) return
    busyRef.current = true; setBusy(true)
    try {
      const [a, b] = forced ?? [dice(), dice()], c = prev.colors[prev.turn]!
      setRolling(true); playParchis('roll')
      const human = seatsRef.current[prev.turn] === 'you', frames = human && forced === undefined ? 7 : 4
      if (!calm) for (let i = 0; i < frames; i++) { setFaces([1 + Math.floor(Math.random() * 6), 1 + Math.floor(Math.random() * 6)]); await wait(55 + i * 8) }
      if (g0 !== gen.current) return
      setFaces([a, b]); setRolling(false); setSel(0)
      const next = roll(prev, a, b)
      const backs: { piece: number; from: number }[] = []
      for (let i = 0; i < 4; i++) if (prev.pos[prev.turn]![i]! >= 0 && next.pos[prev.turn]![i] === -1) backs.push({ piece: i, from: prev.pos[prev.turn]![i]! })
      if (backs.length) {
        playParchis('penalty'); flash(t('pchThree'))
        for (const b of backs) {
          const at = cellCenter(c, b.from, b.piece)
          poof(at.x, at.y, push, rnd.current)
          await runMove({ c, seat: prev.turn, piece: b.piece, path: [at, { x: (at.x + B / 2) / 2, y: (at.y + B / 2) / 2 }, cellCenter(c, -1, b.piece)], stepMs: 360, kind: 'fly' }, g0, false)
        }
      } else {
        const allHome = prev.pos[prev.turn]!.every(p => p === -1), five = a === 5 || b === 5 || a + b === 5, dbl = a === b
        if (allHome && !five) { playParchis('nomove'); flash(next.turn === prev.turn ? t('pchTries', { n: next.tries }) : t('pchNoFive')) }
        else if (next.phase === 'roll') { playParchis('nomove'); flash(next.turn === prev.turn ? t('pchSix') : t('pchNoMove')); if (dbl) setTimeout(() => playParchis('six'), 200) }
        else if (dbl) { playParchis('six'); flash(t('pchSix')) }
        else setNote('')
      }
      gRef.current = next; setG(next); persist(next)
      await wait(next.turn !== prev.turn ? (human ? 520 : 320) : human ? 220 : 160)
    } finally { if (g0 === gen.current) { busyRef.current = false; setBusy(false) } }
  }

  useEffect(() => {
    if (online || !started || paused || busy || !g || g.phase === 'over' || help) return
    const who = seats[g.turn]
    let cancelled = false
    const run = async () => {
      if (who === 'you') {
        if (g.phase === 'roll') return
        const m = legalMoves(g)
        if (m.length === 1) { await wait(380); if (!cancelled) await doPlay(m[0]!) }
        return
      }
      await wait(g.phase === 'roll' ? (g.tries ? 140 : 320) : 260)
      if (cancelled || pausedRef.current) return
      if (g.phase === 'roll') await doRoll()
      else { const pick = choose(g, who as Persona, Math.random); if (pick >= 0) await doPlay(pick) }
    }
    void run()
    return () => { cancelled = true }
  }, [g, started, paused, busy, seats, help])

  useEffect(() => {
    if (!started || !g || seats[g.turn] !== 'you' || (g.phase !== 'move' && g.phase !== 'bonus') || busy) { setBlink(false); return }
    const id = setInterval(() => setBlink(b => !b), 320)
    return () => clearInterval(id)
  }, [g, started, busy, seats])

  useEffect(() => {
    if (!started || paused) return
    const root = document.documentElement
    root.classList.add('gamelock')
    return () => root.classList.remove('gamelock')
  }, [started, paused])
  useEffect(() => () => { gen.current++; cancelAnimationFrame(raf.current); clearTimeout(noteTimer.current); stopTheme() }, [])

  const begin = (fresh: boolean) => {
    gen.current++
    if (!online && (fresh || !gRef.current)) {
      const s: Seat[] = ['you', ...BOTS.slice(0, count - 1)]
      const ng = newGame(count)
      setSeats(s); seatsRef.current = s; gRef.current = ng; setG(ng); persist(ng, s)
    }
    setNote(''); setStarted(true); setPaused(false); busyRef.current = false; setBusy(false)
    if (soundEnabled()) startTheme()
    playParchis('exit', 0)
    setTimeout(() => { const sec = view.current?.closest('section'); if (sec) scrollTo({ top: sec.getBoundingClientRect().top + scrollY - 8, behavior: calm ? 'auto' : 'smooth' }); dieBtn.current?.focus({ preventScroll: true }) }, 40)
  }
  const restart = () => { if (net) { net.onLeave(); return } gen.current++; mover.current = null; parts.current = []; camState.current = { s: 1, x: B / 2, y: B / 2 }; applyCam(); write(null); saved.current = null; gRef.current = null; setG(null); setStarted(false); setPaused(false); busyRef.current = false; setBusy(false); stopTheme() }
  const quit = () => { if (net) { if (!quitAsk) { setQuitAsk(true); return } setQuitAsk(false); setPaused(false); net.onQuit ? net.onQuit() : net.onLeave(); return } restart() }
  const togglePause = () => { if (!started || g?.phase === 'over') return; setQuitAsk(false); if (pausedRef.current) { setPaused(false); if (soundEnabled()) startTheme() } else { setPaused(true); stopTheme() } }
  const toggleSound = () => { const v = !sound; setSound(v); setSoundEnabled(v); if (!started || paused) return; if (v) startTheme(); else stopTheme() }

  const myTurn = !!g && started && !paused && !busy && seats[g.turn] === 'you'
  const canRoll = myTurn && g!.phase === 'roll'
  const legal = myTurn && (g!.phase === 'move' || g!.phase === 'bonus') ? legalMoves(g!) : []
  const hasUse = (u: number) => legal.some(x => tokenUse(x) === u)
  const selectable = !!g && g.phase === 'move' && g.dice.length === 2 && g.dice[0] !== g.dice[1] && hasUse(0) && hasUse(1)
  const effSel = selectable ? sel : hasUse(0) ? 0 : 1
  const shown = legal.filter(x => tokenUse(x) === USE_BONUS || tokenUse(x) === USE_SUM || tokenUse(x) === effSel)
  const shownPieces = [...new Set(shown.map(tokenPiece))].sort((a, b) => a - b)
  shownRef.current = shownPieces
  const rolledView: number[] = rolling || !g || g.rolled.length !== 2 ? faces : g.rolled
  const dieSlot = (j: number) => {
    if (!g || rolling || g.rolled.length !== 2) return -1
    if (g.dice.length === 2) return j
    if (g.dice.length === 1) { const other = g.rolled[1 - j]!, mine = g.rolled[j]!; return g.dice[0] === mine && (g.dice[0] !== other || j === 1) ? 0 : -1 }
    return -1
  }
  const absorb = (v: NetView) => {
    netRef.current = v
    if (v.events && v.events.length) { queue.current.push(...v.events.filter(e => e.q > seqRef.current && !queue.current.some(x => x.q === e.q))); setQn(n => n + 1) }
    else if (!v.events && v.seq !== seqRef.current) { queue.current = []; seqRef.current = v.seq; gRef.current = v.g; setG(v.g) }
  }
  const send = async (path: string, extra: Record<string, unknown> = {}) => {
    const v0 = netRef.current
    if (!net || !v0 || busyRef.current) return
    busyRef.current = true; setBusy(true); setNetErr('')
    if (path === 'roll') { setRolling(true); playParchis('roll') }
    try { const v = await api<NetView>(`parchis/${v0.id}/${path}`, 'POST', { v: v0.version, ...extra }); setRolling(false); busyRef.current = false; setBusy(false); absorb(v) }
    catch (e) {
      setRolling(false); busyRef.current = false; setBusy(false)
      setNetErr((e as Error).message === 'offline' ? t('pchOffline') : t('pchSync'))
      try { absorb(await api<NetView>(`parchis/${v0.id}`)) } catch {}
    }
  }
  const pick = (piece: number) => {
    const tk = shown.find(x => tokenPiece(x) === piece) ?? legal.find(x => tokenPiece(x) === piece)
    if (tk === undefined) return
    playParchis('pick')
    if (online) void send('move', { piece: tk }); else void doPlay(tk)
  }
  const rollNow = () => { if (online) void send('roll'); else void doRoll() }

  useEffect(() => {
    if (!online || busy || busyRef.current || !started) return
    const e = queue.current.shift()
    if (e) {
      void (async () => { if (e.k === 'r') await doRoll([Math.floor(e.v / 10), e.v % 10]); else await doPlay(e.v); seqRef.current = e.q; setQn(n => n + 1) })()
      return
    }
    const v = netRef.current
    if (v && v.seq === seqRef.current && JSON.stringify(v.g) !== JSON.stringify(gRef.current)) { gRef.current = v.g; setG(v.g) }
  }, [qn, busy, started, online])

  useEffect(() => {
    if (!online || !started || !net) return
    const id = net.view.id
    const tick = async () => {
      if (document.hidden || busyRef.current || queue.current.length || pausedRef.current) return
      const v = netRef.current
      if (!v || v.status === 'over') return
      if (gRef.current && seatsRef.current[gRef.current.turn] === 'you' && v.seq === seqRef.current) return
      try { absorb(await api<NetView>(`parchis/${id}?since=${seqRef.current}`)) } catch {}
    }
    const h = setInterval(() => void tick(), 5000)
    return () => clearInterval(h)
  }, [online, started])

  const lastChange = useRef({ v: -1, at: Date.now() })
  const humans = net ? net.view.seats.filter(x => x.human).length : 0
  const myAuto = !!net && net.view.me >= 0 && !!(netRef.current ?? net.view).seats[net.view.me]?.auto
  const [autoOn, setAutoOn] = useState(myAuto)
  useEffect(() => { setAutoOn(myAuto) }, [myAuto])
  const setAuto = async (on: boolean) => {
    const v0 = netRef.current
    if (!net || !v0) return
    setAutoOn(on)
    try { absorb(await api<NetView>(`parchis/${v0.id}/auto`, 'POST', { on })) } catch { setAutoOn(!on) }
  }
  useEffect(() => {
    if (!online || !started || !net || humans < 2) return
    const id = net.view.id
    const h = setInterval(async () => {
      const v = netRef.current
      if (!v || v.status !== 'play' || document.hidden || busyRef.current || queue.current.length || pausedRef.current) return
      if (lastChange.current.v !== v.version) lastChange.current = { v: v.version, at: Date.now() }
      const g1 = gRef.current
      const st = g1 && g1.phase !== 'over' ? v.seats[g1.turn] : null
      if (!st || !st.human || st.auto || Date.now() - lastChange.current.at < 19000) return
      try { absorb(await api<NetView>(`parchis/${id}/idle`, 'POST', {})) } catch {}
    }, 4000)
    return () => clearInterval(h)
  }, [online, started, humans])

  useEffect(() => {
    const k = (e: KeyboardEvent) => {
      if (!startedRef.current || e.ctrlKey || e.metaKey || e.altKey) return
      const el = e.target as HTMLElement | null
      if (el?.closest('input,textarea,select,[contenteditable]') || document.querySelector('.overlay')) return
      if (e.key === 'p' || e.key === 'P') { if (!e.repeat) { e.preventDefault(); togglePause() } return }
      if ((e.key === ' ' || e.key === 'Enter') && canRoll && !el?.closest('button')) { e.preventDefault(); rollNow(); return }
      const n = Number(e.key)
      if (n >= 1 && n <= 4 && shownPieces.includes(n - 1)) { e.preventDefault(); pick(n - 1) }
      if ((e.key === 'z' || e.key === 'Z') && !e.repeat) { e.preventDefault(); toggleZoom() }
      if ((e.key === 'd' || e.key === 'D') && selectable) { e.preventDefault(); setSel(x => 1 - x) }
    }
    addEventListener('keydown', k)
    return () => removeEventListener('keydown', k)
  })

  const camT = () => {
    const { s: sc, x, y } = camState.current
    return { sc, tx: Math.min(0, Math.max(B - sc * B, B / 2 - sc * x)), ty: Math.min(0, Math.max(B - sc * B, B / 2 - sc * y)) }
  }
  const toggleZoom = () => {
    const v = !zoomRef.current
    zoomRef.current = v; setZoomOn(v); storage.set('pchZoom', v ? '1' : '0'); playParchis('pick')
    if (!busyRef.current) void zoomTo(v ? USER_ZOOM : 1, v ? userTarget() : { x: B / 2, y: B / 2 }, 260, gen.current)
  }
  const shownKey = shownPieces.join(',')
  useEffect(() => { if (zoomOn && started && !busyRef.current) void zoomTo(USER_ZOOM, userTarget(), 260, gen.current) }, [shownKey, started, g?.turn])
  const drag = useRef<{ id: number; x: number; y: number; moved: boolean } | null>(null)
  const down = (e: RPointerEvent<HTMLDivElement>) => { drag.current = { id: e.pointerId, x: e.clientX, y: e.clientY, moved: false }; try { e.currentTarget.setPointerCapture(e.pointerId) } catch {} }
  const moveP = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current, el = view.current
    if (!d || d.id !== e.pointerId || !el || busyRef.current) return
    const dx = e.clientX - d.x, dy = e.clientY - d.y
    if (!d.moved && Math.hypot(dx, dy) < 8) return
    d.moved = true
    const c = camState.current
    if (c.s <= 1.05) return
    const k = B / el.getBoundingClientRect().width / c.s, half = B / (2 * c.s)
    camState.current = { s: c.s, x: Math.min(B - half, Math.max(half, c.x - dx * k)), y: Math.min(B - half, Math.max(half, c.y - dy * k)) }
    d.x = e.clientX; d.y = e.clientY
    applyCam()
  }
  const tap = (e: RPointerEvent<HTMLDivElement>) => {
    const d = drag.current
    drag.current = null
    if (d?.moved || !shown.length || !g || !view.current) return
    const r = view.current.getBoundingClientRect(), { sc, tx, ty } = camT()
    const x = ((e.clientX - r.left) / r.width * B - tx) / sc, y = ((e.clientY - r.top) / r.height * B - ty) / sc
    let best = -1, bd = (15 / Math.max(1, sc * .8)) ** 2
    for (const tk of layout(g)) if (tk.seat === g.turn && shownPieces.includes(tk.piece)) { const dd = (tk.x - x) ** 2 + (tk.y - y) ** 2; if (dd < bd) { bd = dd; best = tk.piece } }
    if (best >= 0) pick(best)
  }

  const turnColor = g ? g.colors[g.turn]! : 0
  const status = !g || (!started && g.phase !== 'over') ? '' : g.phase === 'over' ? (seats[g.winner] === 'you' ? t('pchWin') : t('pchLose', { name: seatName(g.winner) }))
    : netErr || note || (seats[g.turn] === 'you' ? (g.phase === 'roll' ? t('pchYourRoll') : g.phase === 'bonus' ? t('pchBonus', { n: g.bonus }) : shown.some(x => tokenUse(x) === USE_SUM) ? t('pchPickDie', { n: (g.dice[0] ?? 0) + (g.dice[1] ?? 0) }) : t('pchPickDie', { n: g.dice[effSel] ?? 0 })) : seats[g.turn] === 'human' && !busy ? t('pchWaiting', { name: seatName(g.turn) }) : t('pchMachine', { name: seatName(g.turn) }))
  const homeCount = (s: number) => g ? g.pos[s]!.filter(p => p === META).length : 0
  const resumable = !!saved.current && !started && !!g && g.phase !== 'over'
  const finished = !online && !started && !!g && g.phase === 'over'
  const shareText = () => {
    if (!g) return ''
    const meSeat = seats.indexOf('you'), bots = seats.map((v, i) => ({ v, i })).filter(x => x.i !== meSeat)
    const list = (xs: string[]) => { try { return new Intl.ListFormat(locale, { type: 'conjunction' }).format(xs) } catch { return xs.join(', ') } }
    if (g.winner === meSeat) return bots.every(x => x.v !== 'human' && x.v !== 'you') ? t('pchShareWinBots', { names: list(bots.map(x => NAMES[x.v as Persona])) }) : t('pchShareWin')
    const w = seats[g.winner]
    return w && w !== 'human' && w !== 'you' ? t('pchShareLoseBot', { name: NAMES[w] }) : t('pchShareLose')
  }
  const boardImage = () => new Promise<Blob>((res, rej) => {
    const src = board.current
    if (!src) { rej(new Error('asset')); return }
    const S = 1080, cv = document.createElement('canvas'); cv.width = S; cv.height = S
    const c = cv.getContext('2d')!
    c.imageSmoothingEnabled = false
    c.fillStyle = '#170a2e'; c.fillRect(0, 0, S, S)
    c.fillStyle = '#fff1f9'; c.fillRect(18, 18, S - 36, S - 36)
    c.fillStyle = '#170a2e'; c.fillRect(28, 28, S - 56, S - 56)
    c.drawImage(src, 36, 36, S - 72, S - 72)
    cv.toBlob(b => b ? res(b) : rej(new Error('asset')), 'image/png')
  })
  const postShare = async () => {
    setShare('busy')
    try {
      const sh = await import('./share.ts')
      try { await sh.publishImage(shareText(), 'https://mutual.allbut.art/', locale, await boardImage(), t('pchShareAlt'), { width: 1080, height: 1080 }); setShare('done'); playParchis('goal', 0) }
      catch (e) { setShare(e instanceof sh.ShareError && e.code === 'noconn' ? 'conn' : 'err') }
    } catch { setShare('err') }
  }
  const fsx = useFullscreen()
  const connect = async () => { try { const d = await import('./dm.ts'); await d.startConnect(me.did) } catch { setShare('err') } }

  return (
    <section ref={fsx.ref as React.RefObject<HTMLElement>} className={`g2048 pch${fsx.fs ? ' fs' : ''}${started && sound && !paused ? ' live' : ''}${paused ? ' paused' : ''}${magic ? ' magic' : ''}`} aria-label={t('pchTitle')}>
      <div className="g-top p-top">
        <h2 className="sr">{t('pchTitle')}</h2>
        <ul className="p-seats" aria-label={t('pchPlayers')}>
          {(g && (started || online) ? seats : ['you', ...BOTS.slice(0, count - 1)] as Seat[]).map((s, i) => {
            const c = g && (started || online) ? g.colors[i]! : [[0, 2], [0, 1, 2], [0, 1, 2, 3]][count - 2]![i]!
            const on = !!g && started && g.turn === i && g.phase !== 'over'
            return <li key={i} className={on ? 'on' : ''} style={{ ['--tc' as string]: TEAM[c]![0] }} aria-current={on ? 'true' : undefined}>
              <img src={SPRITE_URL[c]} alt="" />
              <span>{s === 'you' ? t('pchYou') : s === 'human' ? (net?.names[i] || t('someone')) : NAMES[s]}</span>
              {started && <b aria-label={t('pchHome', { n: homeCount(i) })}>{homeCount(i)}/4</b>}
            </li>
          })}
        </ul>
      </div>
      <div className="g-frame p-frame">
        {magic && <div className="g-magic" aria-hidden="true">{Array.from({ length: 14 }, (_, k) => <i key={k} style={{ ['--a' as string]: (k * 360 / 14) + 'deg', ['--r' as string]: (80 + (k % 3) * 30) + 'px', ['--d' as string]: (k % 4) * 60 + 'ms' }} />)}</div>}
        <div ref={view} className="p-view" onPointerDown={down} onPointerMove={moveP} onPointerUp={tap} onPointerCancel={() => { drag.current = null }} role="img" aria-label={t('pchBoard')}>
          <div ref={cam} className="p-cam">
            <canvas ref={board} width={B} height={B} className="p-board" />
            <canvas ref={fx} width={B * FX} height={B * FX} className="p-fx" />
            {g && (setView(g.colors[Math.max(0, seats.indexOf('you'))] ?? 0), Array.from({ length: g.n }, (_, s) => { const hc = homeCenter(g.colors[s]!); return <span key={s} className="p-name" aria-hidden="true" style={{ left: `${hc.x / B * 100}%`, top: `${(hc.y + 8) / B * 100}%` }}>{seatName(s)}</span> }))}
          </div>
        </div>
        {online && started && !paused && !!g && g.phase !== 'over' && seats[g.turn] === 'human' && <div className="g-glass g-wait" role="status"><p><b>{t('waitOpp')}</b></p><small>{t('waitOppHint')}</small></div>}
        {started && <button type="button" className={`p-zoom${zoomOn ? ' on' : ''}`} aria-pressed={zoomOn} aria-label={t('pchZoom')} title={t('pchZoom')} onClick={toggleZoom}><img src={buttonUrl(zoomOn ? 'unzoom' : 'zoom', zoomOn, false)} alt="" /></button>}
        {!started && !finished && <div className="g-glass p-intro" role="group" aria-labelledby="p-intro-t">
          <img src={SPRITE_URL[0]} alt="" />
          <p id="p-intro-t">{online ? (g?.phase === 'over' ? status || t('pchOnlineIntro') : t('pchOnlineIntro')) : resumable ? t('pchIntroSaved') : t('pchIntro')}</p>
          <div className="p-mascots" role="radiogroup" aria-label={t('pchMascot')}>
            <button type="button" role="radio" aria-checked={!mascot} className={!mascot ? 'on mdef' : 'mdef'} aria-label={t('pchMascotDef')} title={t('pchMascotDef')} onClick={() => pickMascot(null)}><img src={tokenUrl(0)} alt="" style={{ imageRendering: 'pixelated' }} /></button>
            {MOOD_IDS.map(m => <button key={m} type="button" role="radio" aria-checked={mascot === m} className={mascot === m ? 'on' : ''} aria-label={t(`mood_${m}` as never)} title={t(`mood_${m}` as never)} onClick={() => pickMascot(m)}><MoodArt id={m} /></button>)}
          </div>
          {online ? <button type="button" className="g-play" onClick={() => begin(false)}>{t('gamePlay')}</button> : resumable ? <div className="g-endbtns">
            <button type="button" className="g-play" onClick={() => begin(false)}>{t('gameResume')}</button>
            <button type="button" className="g-play alt" onClick={() => { saved.current = null; gRef.current = null; setG(null); write(null) }}>{t('pchNewGame')}</button>
          </div> : <>
            <div className="p-count" role="radiogroup" aria-label={t('pchPlayers')}>
              {([2, 3, 4] as const).map(n => <button key={n} type="button" role="radio" aria-checked={count === n} className={count === n ? 'on' : ''} onClick={() => { setCount(n); playParchis('pick') }}>{n}</button>)}
            </div>
            <button type="button" className="g-play" onClick={() => begin(true)}>{t('gamePlay')}</button>
          </>}
        </div>}
        {started && paused && g?.phase !== 'over' && <div className="g-glass" role="group" aria-labelledby="p-pause-t">
          <img src={SPRITE_URL[1]} alt="" />
          <p id="p-pause-t"><b>{t('gamePause')}</b></p>
          {quitAsk && <p className="g-small" role="alert">{t('pchLeaveConfirm')}</p>}
          <div className="g-endbtns">
            <button type="button" className="g-play" autoFocus onClick={togglePause}>{t('gameResume')}</button>
            <button type="button" className="g-play alt" onClick={quit}>{t('gameQuit')}</button>
          </div>
        </div>}
        {(started || finished) && g?.phase === 'over' && !busy && !share && <div className="g-glass" role="alertdialog" aria-labelledby="p-end-t">
          <img src={SPRITE_URL[g.colors[g.winner]!]} alt="" />
          <p id="p-end-t"><b>{status}</b></p>
          <div className="g-endbtns">
            <button type="button" className="g-play" autoFocus onClick={() => setShare('ask')}>{t('shareBsky')}</button>
            <button type="button" className="g-play alt" onClick={restart}>{online ? t('pchGames') : t('pchNewGame')}</button>
          </div>
        </div>}
        {share && g && <div className="g-glass g-share" role="dialog" aria-modal="false" aria-labelledby="p-share-t">
          <p id="p-share-t" className="g-quote">{shareText()}</p>
          {share === 'ask' && <><p className="g-small">{t('pchShareHint')}</p><div className="g-endbtns"><button type="button" className="g-play" onClick={() => void postShare()}>{t('shareBsky')}</button><button type="button" className="g-play alt" onClick={() => setShare(null)}>{t('shareNo')}</button></div></>}
          {share === 'busy' && <p className="g-small" role="status">{t('shareBusy')}</p>}
          {share === 'done' && <><p className="g-small" role="status">{t('gameShareDone')}</p><button type="button" className="g-play alt g-x" onClick={() => setShare(null)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></>}
          {share === 'err' && <><p className="g-small" role="alert">{t('gameShareErr')}</p><div className="g-endbtns"><button type="button" className="g-play" onClick={() => void postShare()}>{t('shareRetry')}</button><button type="button" className="g-play alt g-x" onClick={() => setShare(null)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div></>}
          {share === 'conn' && <><p className="g-small" role="alert">{t('gameShareConn')}</p><div className="g-endbtns"><button type="button" className="g-play" onClick={() => void connect()}>{t('gameShareConnect')}</button><button type="button" className="g-play alt g-x" onClick={() => setShare(null)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button></div></>}
        </div>}
        {help && <div className="g-glass p-help" role="dialog" aria-labelledby="p-help-t">
          <p id="p-help-t"><b>{t('pchRulesTitle')}</b></p>
          <p className="g-small">{t('pchRules')}</p>
          <p className="g-small">{t('pchRulesOwn')}</p>
          <button type="button" className="g-play alt g-x" autoFocus onClick={() => setHelp(false)} aria-label={t('close')} title={t('close')}><Icon name="xsq" /></button>
        </div>}
      </div>
      <div className="p-bar">
        <p role="status" aria-live="polite" className="sr">{status}</p>
        {shownPieces.length > 1 ? <div className="p-picks" role="group" aria-label={t('pchPlayers')}>{shownPieces.map(i => <button key={i} type="button" onClick={() => pick(i)} aria-label={t('pchPiece', { n: i + 1 })}>{i + 1}</button>)}</div> : <div className="p-icons">
          {online && humans > 1 && started && g?.phase !== 'over' && <button type="button" className="g-ico" aria-pressed={autoOn} aria-label={t('pchAuto')} title={t('pchAuto')} onClick={() => void setAuto(!autoOn)}><img src={buttonUrl('auto', autoOn, false)} alt="" /></button>}
          <button type="button" className="g-ico" disabled={!started || g?.phase === 'over'} aria-label={paused ? t('gameResume') : t('gamePause')} title={paused ? t('gameResume') : t('gamePause')} onClick={togglePause}><img src={buttonUrl(paused ? 'play' : 'pause', paused, !started || g?.phase === 'over')} alt="" /></button>
          {!online && <button type="button" className="g-ico" disabled={!started || paused} aria-label={t('pchNewGame')} title={t('pchNewGame')} onClick={() => { if (g?.phase === 'over' || confirm(t('gameNewConfirm'))) restart() }}><img src={buttonUrl('newg', false, !started || paused)} alt="" /></button>}
          <button type="button" className="g-ico" aria-label={t('pchRulesTitle')} title={t('pchRulesTitle')} onClick={() => setHelp(h => !h)}><img src={buttonUrl('help', help, false)} alt="" /></button>
          <button type="button" className="g-ico" aria-pressed={fsx.fs} aria-label={t(fsx.fs ? 'fsExit' : 'fsEnter')} title={t(fsx.fs ? 'fsExit' : 'fsEnter')} onClick={fsx.toggle}><img src={buttonUrl(fsx.fs ? 'unfull' : 'full', fsx.fs, false)} alt="" /></button>
          <button type="button" className="g-ico" aria-pressed={sound} aria-label={t('gameSound')} title={t('gameSound')} onClick={toggleSound}><img src={buttonUrl(sound ? 'sound' : 'mute', sound, false)} alt="" /></button>
        </div>}
        <div className="p-gap" />
        {canRoll || rolling ? <button ref={dieBtn} type="button" className={`p-die${canRoll ? ' ready' : ''}${rolling ? ' rolling' : ''}`} style={{ ['--tc' as string]: TEAM[turnColor]![0] }} disabled={!canRoll} aria-label={t('pchRoll')} onClick={rollNow}>
          <img src={dieUrl(rolledView[0]!, turnColor)} alt="" /><img src={dieUrl(rolledView[1]!, turnColor)} alt="" />
        </button> : <div className="p-dice" role="group" aria-label={t('pchDie', { n: `${rolledView[0]} + ${rolledView[1]}` })} style={{ ['--tc' as string]: TEAM[turnColor]![0] }}>
          {[0, 1].map(j => { const slot = dieSlot(j), on = selectable && slot === sel, can = selectable && slot >= 0; return <button key={j} type="button" className={`p-die1${slot < 0 && g?.rolled.length === 2 && g.phase !== 'roll' ? ' used' : ''}${on ? ' on' : ''}`} disabled={!can} aria-pressed={can ? on : undefined} aria-label={t('pchUseDie', { n: rolledView[j]! })} onClick={() => { setSel(slot); playParchis('pick') }}><img src={dieUrl(rolledView[j]!, turnColor)} alt="" /></button> })}
        </div>}
      </div>
    </section>
  )
}
