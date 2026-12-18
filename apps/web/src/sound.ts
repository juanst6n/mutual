import { reducedMotion, storage } from './app.tsx'

type Kind = 'mutual' | 'bell' | 'deck' | 'buzz'

let ctx: AudioContext | null = null
let unlocked = false

export const soundEnabled = () => storage.get('sound') !== '0'
export const setSoundEnabled = (on: boolean) => storage.set('sound', on ? '1' : '0')

const make = (): AudioContext | null => {
  try {
    if (!ctx) { const A = window.AudioContext || (window as any).webkitAudioContext; if (!A) return null; ctx = new A() }
    return ctx
  } catch { return null }
}

const withAudio = (f: (a: AudioContext) => void) => {
  if (!unlocked || !soundEnabled()) return
  const a = make()
  if (!a) return
  if (a.state === 'running') { f(a); rest(3500); return }
  a.resume().then(() => { if (a.state === 'running') { f(a); rest(3500) } }).catch(() => {})
}

let idle: ReturnType<typeof setTimeout> | undefined
const rest = (ms: number) => { clearTimeout(idle); idle = setTimeout(() => { try { void ctx?.suspend() } catch {} }, ms) }

const waiting: (() => void)[] = []
export const isUnlocked = () => unlocked
export const onUnlock = (f: () => void) => { waiting.push(f) }

const wake = () => {
  try { const s = (navigator as any).audioSession; if (s) s.type = 'ambient' } catch {}
  const a = make()
  if (!a) return
  const go = () => {
    try { const src = a.createBufferSource(); src.buffer = a.createBuffer(1, 1, 22050); src.connect(a.destination); src.start(0) } catch {}
    if (a.state === 'running') { rest(400); waiting.splice(0).forEach(f => { try { f() } catch {} }) }
  }
  if (a.state === 'running') go()
  else a.resume().then(go).catch(() => {})
  if (!unlocked) unlocked = true
}

export function initSound() {
  const on = () => wake()
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(ev, on, { passive: true, capture: true })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') void ctx.resume().catch(() => {}) })
}

function tone(a: AudioContext, out: AudioNode, type: OscillatorType, f0: number, f1: number, at: number, dur: number, vol: number) {
  const o = a.createOscillator(), g = a.createGain()
  o.type = type
  o.frequency.setValueAtTime(f0, at)
  if (f1 !== f0) o.frequency.exponentialRampToValueAtTime(f1, at + dur)
  g.gain.setValueAtTime(0.0001, at)
  g.gain.exponentialRampToValueAtTime(vol, at + 0.012)
  g.gain.exponentialRampToValueAtTime(0.0001, at + dur)
  o.connect(g); g.connect(out)
  o.start(at); o.stop(at + dur + 0.03)
}

export function bus(a: AudioContext) {
  const comp = a.createDynamicsCompressor()
  const master = a.createGain()
  master.gain.value = 0.5
  comp.connect(master); master.connect(a.destination)
  return comp
}

const marimba = (a: AudioContext, o: AudioNode, f: number, at: number, vol: number) => {
  tone(a, o, 'sine', f, f, at, 0.42, vol)
  tone(a, o, 'sine', f * 4, f * 4, at, 0.09, vol * 0.35)
  tone(a, o, 'triangle', f * 2, f * 2, at, 0.2, vol * 0.25)
}

export const SCORES: Record<Exclude<Kind, 'buzz'>, (a: AudioContext, o: AudioNode, t: number) => void> = {
  mutual(a, o, t) {
    ;[659.25, 783.99, 987.77, 1318.5].forEach((f, i) => { marimba(a, o, f, t + i * 0.085, 0.22); tone(a, o, 'triangle', f * 2, f * 2, t + i * 0.085, 0.14, 0.05) })
    ;[523.25, 659.25, 783.99, 1046.5].forEach(f => tone(a, o, 'triangle', f, f, t + 0.42, 0.85, 0.11))
    ;[2093, 2637, 3136, 3951].forEach((f, i) => tone(a, o, 'sine', f, f, t + 0.46 + i * 0.07, 0.3, 0.045))
  },
  bell(a, o, t) {
    ;[783.99, 987.77, 1174.7].forEach((f, i) => marimba(a, o, f, t + i * 0.13, 0.2))
    marimba(a, o, 1567.98, t + 0.42, 0.14)
  },
  deck(a, o, t) {
    ;[587.33, 740, 880, 1174.7].forEach((f, i) => tone(a, o, 'triangle', f * 0.9, f * 1.12, t + i * 0.055, 0.1, 0.17))
    tone(a, o, 'square', 1760, 1760, t + 0.24, 0.08, 0.07)
  }
}

export function nudge(a: AudioContext, o: AudioNode, t: number) {
  const osc = a.createOscillator(), g = a.createGain(), tr = a.createOscillator(), tg = a.createGain()
  osc.type = 'square'
  for (let i = 0; i < 9; i++) osc.frequency.setValueAtTime(i % 2 ? 233 : 165, t + i * 0.06)
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(0.3, t + 0.015)
  g.gain.setValueAtTime(0.3, t + 0.46)
  g.gain.exponentialRampToValueAtTime(0.0001, t + 0.56)
  tr.frequency.value = 26; tg.gain.value = 0.12
  tr.connect(tg); tg.connect(g.gain)
  osc.connect(g); g.connect(o)
  osc.start(t); tr.start(t); osc.stop(t + 0.6); tr.stop(t + 0.6)
  const n = a.createBufferSource(), nb = a.createBuffer(1, Math.floor(a.sampleRate * 0.5), a.sampleRate), d = nb.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  n.buffer = nb
  const bp = a.createBiquadFilter(), ng = a.createGain()
  bp.type = 'bandpass'; bp.frequency.value = 2400; bp.Q.value = 1.4
  ng.gain.value = 0.1
  n.connect(bp); bp.connect(ng); ng.connect(o)
  n.start(t)
}

export function buzz() {
  try { if (unlocked && !reducedMotion() && 'vibrate' in navigator) navigator.vibrate([70, 45, 70, 45, 70]) } catch {}
  withAudio(a => { try { nudge(a, bus(a), a.currentTime) } catch {} })
}

export function playSound(kind: Exclude<Kind, 'buzz'>) {
  withAudio(a => { try { SCORES[kind](a, bus(a), a.currentTime + 0.02) } catch {} })
}

export function playMood(id: string) {
  void import('./moodsound.ts').then(m => {
    const f = (m.MOOD_SOUND as Record<string, (a: AudioContext) => void>)[id]
    if (f) withAudio(a => { try { f(a) } catch {} })
  }).catch(() => {})
}
