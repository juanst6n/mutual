import { describe, expect, it } from 'vitest'
import { clock, devMode, isLocal } from '../apps/worker/src/lib.ts'

const env = (o: Record<string, string>) => ({ HOST: 'localhost:8787', ...o }) as any

describe('modo de desarrollo', () => {
  it('está apagado por defecto', () => { expect(devMode(env({}))).toBe(false); expect(devMode(env({ DEV_MODE: '0' }))).toBe(false) })
  it('se enciende solo en local', () => { expect(devMode(env({ DEV_MODE: '1' }))).toBe(true) })
  it('es imposible en un host público aunque DEV_MODE valga 1', () => {
    for (const h of ['mutual-swipe.example.workers.dev', 'app.allbut.art', 'localhost.evil.com', 'evil.com:8787']) {
      expect(isLocal(env({ HOST: h }))).toBe(false)
      expect(devMode(env({ HOST: h, DEV_MODE: '1' }))).toBe(false)
    }
  })
  it('TEST_NOW solo se respeta en local', () => {
    expect(clock(env({ TEST_NOW: '1000' }))).toBe(1000)
    const real = clock(env({ HOST: 'app.allbut.art', TEST_NOW: '1000' }))
    expect(real).toBeGreaterThan(1_700_000_000_000)
  })
})
