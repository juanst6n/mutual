export type HapticKind = 'light' | 'medium' | 'heavy' | 'soft' | 'rigid' | 'success' | 'warning' | 'error' | 'selection'

type Bridge = {
  haptic?: (kind: HapticKind) => unknown
  setBadge?: (n: number) => unknown
  share?: (o: { text?: string; url?: string }) => unknown
  setStatusBarHidden?: (hidden: boolean) => unknown
  requestPush?: () => Promise<{ granted?: boolean } | null>
  getPushToken?: () => Promise<{ token?: string } | null>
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

export const canNativePush = () => typeof bridge()?.requestPush === 'function' && typeof bridge()?.getPushToken === 'function'

export async function nativePushToken(): Promise<{ granted: boolean; token: string | null }> {
  try {
    const b = bridge()
    if (!b?.requestPush || !b.getPushToken) return { granted: false, token: null }
    const r = await b.requestPush()
    if (!r?.granted) return { granted: false, token: null }
    for (let i = 0; i < 12; i++) {
      const t = (await b.getPushToken())?.token
      if (typeof t === 'string' && /^[0-9a-f]{64,200}$/i.test(t)) return { granted: true, token: t }
      await new Promise(res => setTimeout(res, 500))
    }
    return { granted: true, token: null }
  } catch { return { granted: false, token: null } }
}

export async function nativePushTokenQuiet(): Promise<string | null> {
  try {
    const t = (await bridge()?.getPushToken?.())?.token
    return typeof t === 'string' && /^[0-9a-f]{64,200}$/i.test(t) ? t : null
  } catch { return null }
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
