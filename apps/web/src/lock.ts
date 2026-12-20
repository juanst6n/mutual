import { storage } from './app.tsx'

const KEY = 'lockCred'
const RELOCK_MS = 30000

const b64 = (b: ArrayBuffer) => btoa(String.fromCharCode(...new Uint8Array(b))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = (s: string) => { const t = s.replace(/-/g, '+').replace(/_/g, '/'); const r = atob(t + '='.repeat((4 - (t.length % 4)) % 4)); return Uint8Array.from(r, c => c.charCodeAt(0)) }
type Bio = { biometricInfo?: () => Promise<{ available?: boolean }>; authenticate?: (reason: string) => Promise<{ ok?: boolean; error?: string }>; setLockEnabled?: (on: boolean) => unknown }
const native = (): Bio | undefined => { const b = (window as unknown as { MutualNative?: Bio }).MutualNative; return b?.authenticate && b?.biometricInfo ? b : undefined }
export const syncNativeLock = () => { try { native()?.setLockEnabled?.(lockEnabled()) } catch {} }
const rnd = (n: number) => crypto.getRandomValues(new Uint8Array(n))

export const lockEnabled = () => !!storage.get(KEY)
export const lockRelockMs = RELOCK_MS

export async function lockSupported(): Promise<boolean> {
  try {
    const nb = native()
    if (nb) return !!(await nb.biometricInfo!()).available
    if (!window.isSecureContext || !window.PublicKeyCredential || !navigator.credentials) return false
    return await PublicKeyCredential.isUserVerifyingPlatformAuthenticatorAvailable()
  } catch { return false }
}

export async function lockEnable(label: string, reason = label): Promise<boolean> {
  try {
    const nb = native()
    if (nb) {
      const r = await nb.authenticate!(reason)
      if (!r?.ok) return false
      storage.set(KEY, 'native')
      syncNativeLock()
      return true
    }
    const cred = await navigator.credentials.create({
      publicKey: {
        challenge: rnd(32),
        rp: { name: 'Mutual', id: location.hostname },
        user: { id: rnd(16), name: label, displayName: label },
        pubKeyCredParams: [{ type: 'public-key', alg: -7 }, { type: 'public-key', alg: -257 }],
        authenticatorSelection: { authenticatorAttachment: 'platform', userVerification: 'required', residentKey: 'discouraged' },
        timeout: 60000,
        attestation: 'none'
      }
    }) as PublicKeyCredential | null
    if (!cred) return false
    storage.set(KEY, b64(cred.rawId))
    return true
  } catch { return false }
}

export async function lockVerify(reason = 'Mutual'): Promise<boolean> {
  try {
    const id = storage.get(KEY)
    if (!id) return true
    const nb = native()
    if (nb) return !!(await nb.authenticate!(reason))?.ok
    const r = await navigator.credentials.get({
      publicKey: { challenge: rnd(32), rpId: location.hostname, allowCredentials: [{ type: 'public-key', id: unb64(id) }], userVerification: 'required', timeout: 60000 }
    })
    return !!r
  } catch { return false }
}

export const lockDisable = () => { storage.set(KEY, ''); syncNativeLock() }
