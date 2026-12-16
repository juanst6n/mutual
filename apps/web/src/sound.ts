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

function bus(a: AudioContext) {
  const comp = a.createDynamicsCompressor()
  const master = a.createGain()
  master.gain.value = 0.5
  comp.connect(master); master.connect(a.destination)
  return comp
}

const SCORES: Record<Exclude<Kind, 'buzz'>, (a: AudioContext, o: AudioNode, t: number) => void> = {
  mutual(a, o, t) {
    const n = [523.25, 659.25, 783.99, 1046.5, 1318.5, 1568]
    n.forEach((f, i) => { tone(a, o, 'square', f, f, t + i * 0.075, 0.16, 0.16); tone(a, o, 'triangle', f * 2, f * 2, t + i * 0.075, 0.2, 0.08) })
    ;[1046.5, 1318.5, 1568, 2093].forEach(f => tone(a, o, 'triangle', f, f, t + 0.5, 0.7, 0.12))
    tone(a, o, 'sine', 1200, 2400, t + 0.5, 0.25, 0.07)
  },
  bell(a, o, t) {
    ;[0, 0.17].forEach((d, i) => {
      const f = i ? 1568 : 1174.7
      tone(a, o, 'sine', f, f, t + d, 0.55, 0.22)
      tone(a, o, 'sine', f * 2.76, f * 2.76, t + d, 0.3, 0.07)
      tone(a, o, 'triangle', f / 2, f / 2, t + d, 0.4, 0.06)
    })
  },
  deck(a, o, t) {
    ;[587.33, 740, 880, 1174.7].forEach((f, i) => tone(a, o, 'triangle', f * 0.9, f * 1.12, t + i * 0.055, 0.1, 0.17))
    tone(a, o, 'square', 1760, 1760, t + 0.24, 0.08, 0.07)
  }
}

export function buzz() {
  try { if (unlocked && !reducedMotion() && 'vibrate' in navigator) navigator.vibrate([70, 45, 70]) } catch {}
  withAudio(a => {
    try {
      const o = bus(a), t = a.currentTime
      ;[0, 0.14].forEach(d => {
        const osc = a.createOscillator(), g = a.createGain(), lfo = a.createOscillator(), lg = a.createGain()
        osc.type = 'sawtooth'; osc.frequency.value = 118
        lfo.frequency.value = 36; lg.gain.value = 0.5
        g.gain.setValueAtTime(0.0001, t + d)
        g.gain.exponentialRampToValueAtTime(0.5, t + d + 0.012)
        g.gain.setValueAtTime(0.5, t + d + 0.09)
        g.gain.exponentialRampToValueAtTime(0.0001, t + d + 0.115)
        lfo.connect(lg); lg.connect(g.gain)
        osc.connect(g); g.connect(o)
        osc.start(t + d); lfo.start(t + d); osc.stop(t + d + 0.14); lfo.stop(t + d + 0.14)
      })
    } catch {}
  })
}

export function playSound(kind: Exclude<Kind, 'buzz'>) {
  withAudio(a => { try { SCORES[kind](a, bus(a), a.currentTime + 0.02) } catch {} })
}
