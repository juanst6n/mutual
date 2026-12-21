import { reducedMotion, storage } from './app.tsx'
import { haptic, inApp, type HapticKind } from './native.ts'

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
let hold = false
const rest = (ms: number) => { clearTimeout(idle); if (hold) return; idle = setTimeout(() => { try { void ctx?.suspend() } catch {} }, ms) }
export const holdAudio = (on: boolean) => { hold = on; if (on) clearTimeout(idle); else rest(3500) }
export const musicContext = (): AudioContext | null => (unlocked && soundEnabled() ? make() : null)

const waiting: (() => void)[] = []
export const isUnlocked = () => unlocked
export const onUnlock = (f: () => void) => { waiting.push(f) }

const wake = () => {
  try { const s = (navigator as any).audioSession; if (s) s.type = 'ambient' } catch {}
  const a = make()
  if (!a) return
  unlocked = true
  const go = () => {
    try { const src = a.createBufferSource(); src.buffer = a.createBuffer(1, 1, 22050); src.connect(a.destination); src.start(0) } catch {}
    if (a.state === 'running') { rest(400); waiting.splice(0).forEach(f => { try { f() } catch {} }) }
  }
  if (a.state === 'running') go()
  else a.resume().then(go).catch(() => {})
}

export function initSound() {
  const on = () => wake()
  for (const ev of ['touchend', 'pointerup', 'click', 'keydown']) addEventListener(ev, on, { passive: true, capture: true })
  document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible' && ctx && ctx.state !== 'running') void ctx.resume().catch(() => {}) })
  if (inApp()) {
    wake()
    for (const ms of [250, 900, 2500]) setTimeout(wake, ms)
    addEventListener('pageshow', wake)
    document.addEventListener('visibilitychange', () => { if (document.visibilityState === 'visible') wake() })
  }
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
  if (unlocked && !reducedMotion()) haptic('warning')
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

const PENTA = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5, 1568, 1760, 2093, 2349.3]
const feel = (k: HapticKind) => { if (!reducedMotion()) haptic(k) }
const GAME_FEEL: Partial<Record<GameSound, HapticKind>> = { merge: 'light', win: 'success', best: 'success', over: 'error', magic: 'medium' }
const PCH_FEEL: Partial<Record<PchSound, HapticKind>> = { roll: 'light', exit: 'medium', capture: 'heavy', home: 'medium', goal: 'success', bonus: 'medium', six: 'medium', penalty: 'warning', pick: 'selection', nomove: 'warning', win: 'success', lose: 'error' }
const TOPO_FEEL: Partial<Record<TopoSound, HapticKind>> = { ask: 'light', yes: 'selection', no: 'selection', flip: 'light', pick: 'selection', right: 'success', wrong: 'warning', win: 'success', lose: 'error', draw: 'medium', ryes: 'light', rno: 'light', rright: 'medium' }
export type GameSound = 'slide' | 'merge' | 'win' | 'over' | 'best' | 'undo' | 'new' | 'magic'
export function playGame(kind: GameSound, level = 0) {
  const hk = GAME_FEEL[kind]; if (hk) feel(kind === 'merge' && level >= 4 ? 'medium' : hk)
  withAudio(a => {
    try {
      const o = bus(a), t = a.currentTime + 0.01
      if (kind === 'slide') { tone(a, o, 'square', 330, 440, t, 0.05, 0.035); tone(a, o, 'triangle', 660, 880, t + 0.01, 0.06, 0.05) }
      else if (kind === 'merge') {
        const f = PENTA[Math.max(0, Math.min(PENTA.length - 1, level))]!
        marimba(a, o, f, t, 0.2)
        tone(a, o, 'triangle', f * 2, f * 2, t + 0.05, 0.16, 0.07)
        tone(a, o, 'sine', f * 4, f * 4.02, t + 0.09, 0.22, 0.035)
      }
      else if (kind === 'win') { SCORES.mutual(a, o, t); ;[1046.5, 1318.5, 1568, 2093].forEach((f, i) => marimba(a, o, f, t + 0.9 + i * 0.1, 0.16)) }
      else if (kind === 'best') { SCORES.bell(a, o, t) }
      else if (kind === 'over') { ;[659.25, 587.33, 493.88, 392].forEach((f, i) => tone(a, o, 'triangle', f, f * 0.99, t + i * 0.16, 0.34, 0.12)) }
      else if (kind === 'magic') { ;[783.99, 1046.5, 1318.5, 1567.98, 2093, 2637].forEach((f, i) => { tone(a, o, 'sine', f, f * 1.003, t + i * 0.07, 0.5, 0.07); tone(a, o, 'triangle', f * 2, f * 2, t + i * 0.07 + 0.02, 0.18, 0.025) }); tone(a, o, 'sine', 392, 392, t, 0.9, 0.05) }
      else if (kind === 'undo') { tone(a, o, 'triangle', 880, 440, t, 0.14, 0.09) }
      else { ;[523.25, 659.25, 783.99].forEach((f, i) => tone(a, o, 'triangle', f * 0.9, f * 1.1, t + i * 0.06, 0.12, 0.12)) }
    } catch {}
  })
}

export type PchSound = 'roll' | 'hop' | 'land' | 'exit' | 'capture' | 'home' | 'goal' | 'bonus' | 'six' | 'penalty' | 'pick' | 'nomove' | 'win' | 'lose'
const HOP_SCALE = [523.25, 587.33, 659.25, 783.99, 880, 1046.5, 1174.7, 1318.5]
const noise = (a: AudioContext, o: AudioNode, at: number, dur: number, f: number, vol: number) => {
  const n = a.createBufferSource(), nb = a.createBuffer(1, Math.max(1, Math.floor(a.sampleRate * dur)), a.sampleRate), d = nb.getChannelData(0)
  for (let i = 0; i < d.length; i++) d[i] = (Math.random() * 2 - 1) * (1 - i / d.length)
  n.buffer = nb
  const bp = a.createBiquadFilter(), g = a.createGain()
  bp.type = 'bandpass'; bp.frequency.value = f; bp.Q.value = 2
  g.gain.value = vol
  n.connect(bp); bp.connect(g); g.connect(o); n.start(at)
}
export function playParchis(kind: PchSound, who = 0, n = 0) {
  const hk = PCH_FEEL[kind]; if (hk && (who === 0 || kind === 'capture' || kind === 'win' || kind === 'lose')) feel(hk)
  withAudio(a => {
    try {
      const o = bus(a), t = a.currentTime + 0.01
      if (kind === 'roll') {
        let at = t
        for (let i = 0; i < 13; i++) { at += 0.022 + Math.random() * 0.03; noise(a, o, at, 0.012 + Math.random() * 0.01, 3000 + Math.random() * 2400, 0.16 + Math.random() * 0.1) }
        const land = at + 0.09
        ;[0, 0.035].forEach((off, d) => [[0, 1], [0.11, 0.55], [0.19, 0.3], [0.24, 0.16]].forEach(([dt, v]) => { const w = land + off + dt! + d * 0.01; noise(a, o, w, 0.03, 1900 + d * 500, 0.28 * v!); tone(a, o, 'sine', 170 - d * 20, 80, w, 0.06, 0.16 * v!) }))
      }
      else if (kind === 'hop') {
        const f = HOP_SCALE[n % HOP_SCALE.length]!
        if (who === 0) { tone(a, o, 'sine', f, f * 1.5, t, 0.09, 0.16); tone(a, o, 'sine', f * 2, f * 2, t + 0.04, 0.06, 0.05) }
        else if (who === 1) { tone(a, o, 'square', f * 0.5, f * 0.75, t, 0.07, 0.06); tone(a, o, 'triangle', f, f * 1.25, t + 0.02, 0.08, 0.1) }
        else if (who === 2) { tone(a, o, 'triangle', f * 1.5, f * 1.5, t, 0.05, 0.1); tone(a, o, 'sine', f * 3, f * 3.01, t + 0.03, 0.12, 0.04) }
        else { tone(a, o, 'square', f * 0.25, f * 0.25, t, 0.08, 0.07); tone(a, o, 'triangle', f * 0.5, f * 0.6, t + 0.01, 0.1, 0.12) }
      }
      else if (kind === 'land') { const base = [523.25, 587.33, 659.25, 392][who % 4]!;[1, 1.25, 1.5, 2].forEach((m, i) => tone(a, o, 'triangle', base * m, base * m, t + i * 0.045, 0.14, 0.1)) }
      else if (kind === 'exit') { for (let i = 0; i < 6; i++) tone(a, o, 'square', 330 * Math.pow(1.19, i), 330 * Math.pow(1.19, i + 1), t + i * 0.04, 0.05, 0.05);[1046.5, 1568].forEach((f, i) => marimba(a, o, f, t + 0.26 + i * 0.08, 0.15)) }
      else if (kind === 'capture') { noise(a, o, t, 0.12, 900, 0.35); tone(a, o, 'square', 220, 110, t, 0.18, 0.09);[1318.5, 1568, 2093].forEach((f, i) => tone(a, o, 'triangle', f, f, t + 0.12 + i * 0.06, 0.12, 0.08)) }
      else if (kind === 'home') { tone(a, o, 'triangle', 880, 196, t, 0.45, 0.1); tone(a, o, 'sine', 1760, 392, t + 0.02, 0.4, 0.03) }
      else if (kind === 'goal') { ;[783.99, 987.77, 1174.7, 1567.98].forEach((f, i) => marimba(a, o, f, t + i * 0.08, 0.18)); tone(a, o, 'triangle', 2093, 2093, t + 0.34, 0.4, 0.06) }
      else if (kind === 'bonus') { tone(a, o, 'square', 987.77, 987.77, t, 0.06, 0.06); tone(a, o, 'square', 1318.5, 1318.5, t + 0.06, 0.22, 0.06) }
      else if (kind === 'six') { ;[1046.5, 1318.5, 1568, 2093].forEach((f, i) => tone(a, o, 'sine', f, f, t + i * 0.05, 0.16, 0.08)) }
      else if (kind === 'penalty') { for (let i = 0; i < 3; i++) tone(a, o, 'square', 196, 185, t + i * 0.11, 0.09, 0.09); tone(a, o, 'triangle', 392, 130, t + 0.33, 0.4, 0.1) }
      else if (kind === 'pick') { tone(a, o, 'square', 1567.98, 1567.98, t, 0.03, 0.04); tone(a, o, 'square', 2093, 2093, t + 0.035, 0.04, 0.035) }
      else if (kind === 'nomove') { tone(a, o, 'triangle', 330, 330, t, 0.1, 0.09); tone(a, o, 'triangle', 262, 262, t + 0.13, 0.16, 0.09) }
      else if (kind === 'win') { SCORES.mutual(a, o, t);[1046.5, 1318.5, 1568, 2093, 2637].forEach((f, i) => marimba(a, o, f, t + 0.9 + i * 0.09, 0.16)) }
      else { ;[523.25, 493.88, 440, 349.23].forEach((f, i) => tone(a, o, 'triangle', f, f * 0.99, t + i * 0.18, 0.36, 0.11)) }
    } catch {}
  })
}

export type TopoSound = 'ask' | 'yes' | 'no' | 'flip' | 'pick' | 'right' | 'wrong' | 'win' | 'lose' | 'draw' | 'ryes' | 'rno' | 'rright' | 'rwrong' | 'rmiss'
const rivalBell = (a: AudioContext, o: AudioNode, t: number) => { tone(a, o, 'sine', 1174.66, 1174.66, t, 0.22, 0.07); tone(a, o, 'sine', 880, 880, t + 0.1, 0.3, 0.07) }
export function playTopo(kind: TopoSound, n = 0) {
  const hk = TOPO_FEEL[kind]; if (hk) feel(hk)
  withAudio(a => {
    try {
      const o = bus(a), t = a.currentTime + 0.01
      if (kind === 'ask') { tone(a, o, 'square', 660, 990, t, 0.09, 0.06); tone(a, o, 'square', 990, 1320, t + 0.09, 0.08, 0.05) }
      else if (kind === 'yes') { ;[523.25, 783.99, 1046.5].forEach((f, i) => tone(a, o, 'triangle', f, f, t + i * 0.08, 0.16, 0.12)) }
      else if (kind === 'no') { tone(a, o, 'square', 392, 330, t, 0.14, 0.07); tone(a, o, 'square', 330, 247, t + 0.14, 0.2, 0.07) }
      else if (kind === 'flip') { const f = 1400 + (n % 6) * 90; tone(a, o, 'square', f, f * 0.6, t, 0.035, 0.03); noise(a, o, t, 0.02, 3200, 0.06) }
      else if (kind === 'pick') tone(a, o, 'triangle', 880, 1175, t, 0.07, 0.08)
      else if (kind === 'ryes') { rivalBell(a, o, t); ;[392, 493.88, 587.33].forEach((f, i) => tone(a, o, 'sine', f, f, t + 0.32 + i * 0.09, 0.2, 0.13)) }
      else if (kind === 'rno') { rivalBell(a, o, t); tone(a, o, 'sine', 293.66, 246.94, t + 0.32, 0.18, 0.12); tone(a, o, 'sine', 246.94, 196, t + 0.5, 0.26, 0.12) }
      else if (kind === 'rright') { rivalBell(a, o, t); ;[392, 523.25, 659.25, 783.99].forEach((f, i) => tone(a, o, 'sine', f, f * 1.003, t + 0.32 + i * 0.08, 0.2, 0.12)) }
      else if (kind === 'rwrong') { rivalBell(a, o, t); tone(a, o, 'triangle', 196, 123.47, t + 0.32, 0.4, 0.11) }
      else if (kind === 'rmiss') rivalBell(a, o, t)
      else if (kind === 'right') { ;[659.25, 783.99, 987.77, 1318.5].forEach((f, i) => tone(a, o, 'square', f, f, t + i * 0.07, 0.12, 0.06)) }
      else if (kind === 'wrong') { tone(a, o, 'sawtooth', 220, 110, t, 0.32, 0.07) }
      else if (kind === 'win') { ;[523.25, 659.25, 783.99, 1046.5, 1318.5].forEach((f, i) => { tone(a, o, 'square', f, f, t + i * 0.1, 0.16, 0.06); tone(a, o, 'triangle', f / 2, f / 2, t + i * 0.1, 0.2, 0.08) }) }
      else if (kind === 'lose') { ;[392, 349.23, 311.13, 261.63].forEach((f, i) => tone(a, o, 'triangle', f, f * 0.98, t + i * 0.16, 0.24, 0.1)) }
      else { ;[523.25, 659.25, 523.25].forEach((f, i) => tone(a, o, 'triangle', f, f, t + i * 0.12, 0.16, 0.1)) }
    } catch {}
  })
}

const sleigh = (a: AudioContext, o: AudioNode, at: number, vol: number) => {
  for (let k = 0; k < 3; k++) {
    const n = a.createBufferSource(), len = Math.floor(a.sampleRate * 0.09), nb = a.createBuffer(1, len, a.sampleRate), d = nb.getChannelData(0)
    for (let i = 0; i < len; i++) d[i] = (Math.random() * 2 - 1) * Math.pow(1 - i / len, 3)
    n.buffer = nb
    const hp = a.createBiquadFilter(), g = a.createGain()
    hp.type = 'bandpass'; hp.frequency.value = 7200 + k * 1300; hp.Q.value = 6
    g.gain.value = vol
    n.connect(hp); hp.connect(g); g.connect(o); n.start(at + k * 0.022)
  }
  tone(a, o, 'sine', 5274, 5274, at, 0.08, vol * 0.18)
}
const chime = (a: AudioContext, o: AudioNode, f: number, at: number, dur: number) => {
  tone(a, o, 'triangle', f, f, at, dur, 0.13)
  tone(a, o, 'sine', f * 2, f * 2, at, dur * 0.8, 0.05)
  tone(a, o, 'sine', f * 2.76, f * 2.76, at, dur * 0.45, 0.025)
}
export function playJingle() {
  withAudio(a => {
    try {
      const o = bus(a), t = a.currentTime + 0.03, q = 0.105
      const E = 659.25, G = 783.99, C = 523.25, D = 587.33
      const notes: [number, number][] = [[E, 1], [E, 1], [E, 2], [E, 1], [E, 1], [E, 2], [E, 1], [G, 1], [C, 1.5], [D, 0.5], [E, 3]]
      let at = t
      for (const [f, len] of notes) { chime(a, o, f, at, Math.max(0.18, len * q * 1.6)); at += len * q }
      for (let k = 0; k * q * 2 < at - t + 0.1; k++) sleigh(a, o, t + k * q * 2, k % 2 ? 0.18 : 0.26)
      tone(a, o, 'sine', 261.63, 261.63, t, at - t + 0.2, 0.05)
    } catch {}
  })
}
