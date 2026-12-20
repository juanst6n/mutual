import { holdAudio, musicContext, onUnlock } from './sound.ts'
import { LOOP_STEPS, STEP_S, playStep } from './theme.ts'

const LEVEL = 0.3
const LOOKAHEAD = 0.32
const TICK_MS = 60

interface Run { ctx: AudioContext; gain: GainNode; comp: DynamicsCompressorNode; step: number; next: number; timer: ReturnType<typeof setInterval> }
let run: Run | null = null
let want = false
let hooked = false

const tick = () => {
  const r = run
  if (!r) return
  if (r.ctx.state !== 'running') { void r.ctx.resume().catch(() => {}); return }
  const now = r.ctx.currentTime
  if (r.next < now - 0.5) r.next = now + 0.05
  while (r.next < now + LOOKAHEAD) {
    try { playStep(r.ctx, r.comp, r.step, r.next) } catch {}
    r.step = (r.step + 1) % LOOP_STEPS
    r.next += STEP_S
  }
}

const begin = () => {
  if (run || !want || document.hidden) return
  const ctx = musicContext()
  if (!ctx) return
  try {
    const comp = ctx.createDynamicsCompressor(), gain = ctx.createGain()
    gain.gain.setValueAtTime(0.0001, ctx.currentTime)
    gain.gain.linearRampToValueAtTime(LEVEL, ctx.currentTime + 1.2)
    comp.connect(gain); gain.connect(ctx.destination)
    holdAudio(true)
    void ctx.resume().catch(() => {})
    run = { ctx, gain, comp, step: 0, next: ctx.currentTime + 0.08, timer: setInterval(tick, TICK_MS) }
    tick()
  } catch { run = null; holdAudio(false) }
}

const FADE_OUT = 2
const end = (fade = FADE_OUT) => {
  const r = run
  run = null
  if (!r) return
  clearInterval(r.timer)
  try {
    const t = r.ctx.currentTime
    r.gain.gain.cancelScheduledValues(t)
    r.gain.gain.setValueAtTime(Math.max(0.0001, r.gain.gain.value), t)
    r.gain.gain.setTargetAtTime(0.0001, t, fade / 4)
  } catch {}
  setTimeout(() => { try { r.gain.disconnect(); r.comp.disconnect() } catch {}; if (!run) holdAudio(false) }, fade * 1000 + 200)
}

export function startTheme() {
  want = true
  if (!hooked) {
    hooked = true
    document.addEventListener('visibilitychange', () => { if (document.hidden) end(0.6); else if (want) begin() })
    onUnlock(() => { if (want) begin() })
  }
  begin()
}
export function stopTheme() { want = false; end() }
export const themePlaying = () => !!run
