import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest'

const calls: unknown[][] = []
const load = async () => { vi.resetModules(); return import('../apps/web/src/native.ts') }

beforeEach(() => {
  calls.length = 0
  vi.useFakeTimers(); vi.setSystemTime(1_000_000)
  ;(globalThis as any).window = { MutualNative: { haptic: (k: string) => calls.push(['h', k]), setBadge: (n: number) => calls.push(['b', n]) } }
  vi.stubGlobal('navigator', {})
})
afterEach(() => { vi.useRealTimers(); vi.unstubAllGlobals(); delete (globalThis as any).window })

describe('puente nativo', () => {
  it('detecta la app y envía háptica', async () => {
    const n = await load()
    expect(n.inApp()).toBe(true)
    n.haptic('success')
    expect(calls).toEqual([['h', 'success']])
  })
  it('descarta pulsos casi simultáneos', async () => {
    const n = await load()
    n.haptic('light'); n.haptic('heavy')
    vi.advanceTimersByTime(40); n.haptic('error')
    expect(calls).toEqual([['h', 'light'], ['h', 'error']])
  })
  it('limita y no repite el contador', async () => {
    const n = await load()
    n.setBadge(150); n.setBadge(150); n.setBadge(-3); n.setBadge(NaN)
    expect(calls).toEqual([['b', 99], ['b', 0]])
  })
  it('sin app, usa vibrate si existe y no falla si no', async () => {
    delete (globalThis as any).window.MutualNative
    const vib = vi.fn(); vi.stubGlobal('navigator', { vibrate: vib })
    const n = await load()
    expect(n.inApp()).toBe(false)
    n.haptic('heavy')
    expect(vib).toHaveBeenCalledWith(60)
    vi.stubGlobal('navigator', {})
    vi.advanceTimersByTime(50)
    expect(() => n.haptic('light')).not.toThrow()
  })
})
