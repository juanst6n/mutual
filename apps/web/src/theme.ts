export const BPM = 106.67
export const STEPS_PER_BAR = 16
export const BARS = 8
export const LOOP_STEPS = STEPS_PER_BAR * BARS
export const STEP_S = 60 / BPM / 4

export type Inst = 'pad' | 'chip' | 'bass' | 'lead' | 'kick' | 'snare' | 'hat' | 'ohat' | 'clap' | 'tamb' | 'tom'
export interface Ev { inst: Inst; notes: number[]; len: number; vol: number }

const E = [64, 68, 71], B5 = [63, 66, 71], CS = [64, 68, 73], A = [64, 69, 73], FS = [66, 69, 73]
const LOOP: [number[], number][] = [[E, 40], [B5, 35], [CS, 37], [A, 33]]
const chordAt = (bar: number): [number[], number] => bar === 6 ? [FS, 42] : LOOP[bar % 4]!
const STABS = [0, 3, 6, 8, 11, 14]
const BASS: [number, number][] = [[0, 0], [3, 0], [6, 12], [8, 0], [10, 0], [12, 12], [14, 7]]
const KICK = 'X.....x.X.......', SNARE = '....X.......X...', HAT = 'x.x.x.xox.x.x.xo'
const CLAP = '....X.......X...', TAMB = '.x.x.x.x.x.x.x.x', TOM = '............xxXX'
const vel = (c: string | undefined) => c === 'X' ? 1 : c === 'x' ? .7 : c === '.' || c === undefined ? 0 : .25

export function events(step: number): Ev[] {
  const s = ((Math.floor(step) % LOOP_STEPS) + LOOP_STEPS) % LOOP_STEPS
  const bar = s >> 4, st = s & 15
  const up = bar >= 4
  const lvl = up ? 1.05 : .9
  const [C, R] = chordAt(bar)
  const out: Ev[] = []
  if (st === 0) out.push({ inst: 'pad', notes: C, len: 16, vol: .22 * lvl })
  if (STABS.includes(st)) out.push({ inst: 'chip', notes: C, len: 1, vol: .34 * lvl * (st % 8 === 0 ? 1 : .8) })
  const b = BASS.find(x => x[0] === st)
  if (b) out.push({ inst: 'bass', notes: [R + b[1]], len: 2, vol: .55 * lvl })
  const k = vel(KICK[st]); if (k) out.push({ inst: 'kick', notes: [], len: 1, vol: .8 * lvl * k })
  const sn = vel(SNARE[st]); if (sn) out.push({ inst: 'snare', notes: [], len: 1, vol: .62 * lvl * sn })
  const h = vel(HAT[st]); if (h) out.push({ inst: HAT[st] === 'o' ? 'ohat' : 'hat', notes: [], len: 1, vol: .3 * lvl * h })
  if (up) {
    const cl = vel(CLAP[st]); if (cl) out.push({ inst: 'clap', notes: [], len: 1, vol: .45 * cl })
    const tb = vel(TAMB[st]); if (tb) out.push({ inst: 'tamb', notes: [], len: 1, vol: .22 * tb })
    if (st === 0 || st === 8) out.push({ inst: 'lead', notes: C.map(x => x + 12), len: 2, vol: .16 })
  }
  if (bar === 7) { const t = vel(TOM[st]); if (t) out.push({ inst: 'tom', notes: [], len: 1, vol: .4 * t }) }
  return out
}

const mtof = (m: number) => 440 * Math.pow(2, (m - 69) / 12)
const noises = new WeakMap<BaseAudioContext, AudioBuffer>()
const noise = (a: BaseAudioContext) => {
  let n = noises.get(a)
  if (!n) {
    n = a.createBuffer(1, a.sampleRate, a.sampleRate)
    const d = n.getChannelData(0)
    let x = 22222
    for (let i = 0; i < d.length; i++) { x = (x * 1664525 + 1013904223) >>> 0; d[i] = (x / 4294967296) * 2 - 1 }
    noises.set(a, n)
  }
  return n
}

function env(a: BaseAudioContext, out: AudioNode, t: number, peak: number, att: number, hold: number, rel: number) {
  const g = a.createGain()
  g.gain.setValueAtTime(0.0001, t)
  g.gain.exponentialRampToValueAtTime(Math.max(0.0002, peak), t + att)
  g.gain.setValueAtTime(Math.max(0.0002, peak), t + att + hold)
  g.gain.exponentialRampToValueAtTime(0.0001, t + att + hold + rel)
  g.connect(out)
  return g
}
function osc(a: BaseAudioContext, g: AudioNode, type: OscillatorType, f: number, t: number, dur: number, detune = 0) {
  const o = a.createOscillator()
  o.type = type; o.frequency.setValueAtTime(f, t); o.detune.value = detune
  o.connect(g); o.start(t); o.stop(t + dur + 0.05)
  return o
}
function hit(a: BaseAudioContext, out: AudioNode, t: number, vol: number, dur: number, type: BiquadFilterType, freq: number, q = 1, offset = 0) {
  const s = a.createBufferSource(), f = a.createBiquadFilter()
  s.buffer = noise(a); f.type = type; f.frequency.value = freq; f.Q.value = q
  const g = env(a, out, t, vol, 0.002, 0, dur)
  s.connect(f); f.connect(g); s.start(t, offset); s.stop(t + dur + 0.05)
}

export function voice(a: BaseAudioContext, out: AudioNode, e: Ev, t: number, stepS = STEP_S) {
  const len = e.len * stepS
  switch (e.inst) {
    case 'pad': for (const m of e.notes) { const g = env(a, out, t, e.vol / 3, 0.09, Math.max(0, len - 0.35), 0.26); osc(a, g, 'triangle', mtof(m), t, len + 0.4, -6); osc(a, g, 'sine', mtof(m), t, len + 0.4, 6) } break
    case 'chip': case 'lead': for (const m of e.notes) { const g = env(a, out, t, e.vol / 3, 0.004, Math.max(0, len * 0.55), len * 0.35 + 0.04); osc(a, g, 'square', mtof(m), t, len + 0.1) } break
    case 'bass': { const f = mtof(e.notes[0]!), lp = a.createBiquadFilter(); lp.type = 'lowpass'; lp.frequency.setValueAtTime(900, t); lp.frequency.exponentialRampToValueAtTime(260, t + len); const g = env(a, out, t, e.vol, 0.006, Math.max(0, len * 0.6), len * 0.3 + 0.05); lp.connect(g); osc(a, lp, 'sawtooth', f, t, len + 0.1); osc(a, g, 'sine', f, t, len + 0.1); break }
    case 'kick': { const g = env(a, out, t, e.vol, 0.002, 0.02, 0.2), o = osc(a, g, 'sine', 150, t, 0.25); o.frequency.exponentialRampToValueAtTime(42, t + 0.13); break }
    case 'snare': { hit(a, out, t, e.vol * 0.7, 0.16, 'bandpass', 1900, 0.8, 0.1); const g = env(a, out, t, e.vol * 0.5, 0.002, 0, 0.1); osc(a, g, 'triangle', 190, t, 0.12); break }
    case 'hat': hit(a, out, t, e.vol, 0.045, 'highpass', 7500, 0.7, 0.3); break
    case 'ohat': hit(a, out, t, e.vol, 0.16, 'highpass', 7000, 0.7, 0.5); break
    case 'clap': for (let i = 0; i < 3; i++) hit(a, out, t + i * 0.011, e.vol * (i === 2 ? 1 : 0.6), i === 2 ? 0.13 : 0.02, 'bandpass', 1500, 1.1, 0.2 + i * 0.1); break
    case 'tamb': hit(a, out, t, e.vol, 0.06, 'bandpass', 6000, 1.4, 0.7); break
    case 'tom': { const g = env(a, out, t, e.vol, 0.003, 0.02, 0.2), o = osc(a, g, 'sine', 210, t, 0.25); o.frequency.exponentialRampToValueAtTime(115, t + 0.18); break }
  }
}

export function playStep(a: BaseAudioContext, out: AudioNode, step: number, t: number) {
  for (const e of events(step)) voice(a, out, e, t)
}
