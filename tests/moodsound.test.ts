import { describe, expect, it } from 'vitest'
import { MOOD_SOUND } from '../apps/web/src/moodsound.ts'
import { MOOD_IDS } from '../packages/core/moods.ts'

const node = (): any => new Proxy(function () {}, {
  get: (_t, k) => (k === 'value' ? 0 : k === 'then' ? undefined : node()),
  set: () => true,
  apply: () => node()
})
const ctx = (): any => ({
  currentTime: 0, sampleRate: 44100, destination: node(), createStereoPanner: () => node(),
  createGain: () => node(), createOscillator: () => node(), createDynamicsCompressor: () => node(), createBiquadFilter: () => node(),
  createDelay: () => node(), createPeriodicWave: () => ({}), createBufferSource: () => node(),
  createBuffer: (_c: number, n: number) => ({ getChannelData: () => new Float32Array(n) })
})

describe('mood sounds', () => {
  it('has one sound per status', () => { expect(Object.keys(MOOD_SOUND).sort()).toEqual([...MOOD_IDS].sort()) })
  for (const id of MOOD_IDS) it(`${id} plays without throwing`, () => { expect(() => (MOOD_SOUND as any)[id](ctx())).not.toThrow() })
})
