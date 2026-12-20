export type HapticKind = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid' | 'success' | 'warning' | 'error' | 'selection'

type Bridge = {
  haptic?: (kind: HapticKind) => unknown
  setBadge?: (n: number) => unknown
  share?: (o: { text?: string; url?: string }) => unknown
}

const bridge = (): Bridge | undefined => (window as unknown as { MutualNative?: Bridge }).MutualNative

export const inApp = () => !!bridge()

let lastAt = 0
export function haptic(kind: HapticKind = 'light') {
  try {
    const b = bridge()
    const now = Date.now()
    if (now - lastAt < 35) return
    lastAt = now
    if (b?.haptic) b.haptic(kind)
    else if ('vibrate' in navigator) navigator.vibrate(kind === 'heavy' || kind === 'error' ? 60 : kind === 'medium' || kind === 'warning' ? 35 : 15)
  } catch {}
}

let lastBadge = -1
export function setBadge(n: number) {
  try {
    const v = Math.max(0, Math.min(99, Math.floor(Number.isFinite(n) ? n : 0)))
    if (v === lastBadge) return
    lastBadge = v
    bridge()?.setBadge?.(v)
  } catch {}
}
