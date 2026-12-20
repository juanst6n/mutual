export type HapticKind = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid' | 'success' | 'warning' | 'error' | 'selection'

type Bridge = {
  haptic?: (kind: HapticKind) => unknown
  setBadge?: (n: number) => unknown
  share?: (o: { text?: string; url?: string }) => unknown
  setStatusBarHidden?: (hidden: boolean) => unknown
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

export function setStatusBarHidden(hidden: boolean) {
  try { bridge()?.setStatusBarHidden?.(hidden) } catch {}
}

let shell: boolean | null = null
export function iosShell(): boolean {
  if (shell !== null) return shell
  try {
    if (localStorage.getItem('forceIos') === '1') return (shell = true)
    const standalone = matchMedia('(display-mode: standalone)').matches || (navigator as unknown as { standalone?: boolean }).standalone === true
    const ios = /iPhone|iPad|iPod/.test(navigator.userAgent) || (navigator.platform === 'MacIntel' && navigator.maxTouchPoints > 1)
    shell = inApp() || (standalone && ios)
  } catch { shell = inApp() }
  return shell
}
