import { generateKeyPairSync, createPublicKey, verify } from 'node:crypto'
import { describe, expect, it, vi, afterEach } from 'vitest'
import { sendPushDetailed, validEndpoint } from '../apps/worker/src/push.ts'

const { privateKey, publicKey } = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const pub = publicKey.export({ format: 'jwk' })
const env: any = {
  VAPID_PRIVATE_JWK: JSON.stringify(privateKey.export({ format: 'jwk' })),
  VAPID_PUBLIC: Buffer.concat([Buffer.from([4]), Buffer.from(pub.x!, 'base64url'), Buffer.from(pub.y!, 'base64url')]).toString('base64url'),
  CONTACT_EMAIL: 'hola@example.org', HOST: 'mutual.example.org'
}
afterEach(() => vi.restoreAllMocks())

describe('envío de avisos', () => {
  it('firma un JWT VAPID válido con la clave pública publicada y usa la urgencia pedida', async () => {
    let seen: { url: string; init: RequestInit } | null = null
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => { seen = { url, init }; return new Response(null, { status: 201 }) })
    const r = await sendPushDetailed(env, 'https://fcm.googleapis.com/fcm/send/abc', 'high')
    expect(r).toEqual({ result: 'ok', status: 201, service: 'google' })
    const h = seen!.init.headers as Record<string, string>
    expect(h.Urgency).toBe('high')
    const m = /^vapid t=([\w-]+)\.([\w-]+)\.([\w-]+), k=([\w-]+)$/.exec(h.Authorization)!
    expect(m[4]).toBe(env.VAPID_PUBLIC)
    const claims = JSON.parse(Buffer.from(m[2]!, 'base64url').toString())
    expect(claims.aud).toBe('https://fcm.googleapis.com')
    expect(claims.sub).toBe('mailto:hola@example.org')
    expect(claims.exp * 1000).toBeGreaterThan(Date.now())
    expect(claims.exp * 1000).toBeLessThanOrEqual(Date.now() + 24 * 3600_000)
    const ok = verify('sha256', Buffer.from(`${m[1]}.${m[2]}`), { key: createPublicKey({ key: pub, format: 'jwk' }), dsaEncoding: 'ieee-p1363' }, Buffer.from(m[3]!, 'base64url'))
    expect(ok).toBe(true)
  })
  it('distingue suscripción caducada de error', async () => {
    vi.stubGlobal('fetch', async () => new Response(null, { status: 410 }))
    expect((await sendPushDetailed(env, 'https://web.push.apple.com/x')).result).toBe('gone')
    vi.stubGlobal('fetch', async () => new Response(null, { status: 403 }))
    expect(await sendPushDetailed(env, 'https://web.push.apple.com/x')).toEqual({ result: 'error', status: 403, service: 'apple' })
  })
  it('rechaza endpoints de servicios desconocidos', () => {
    expect(validEndpoint('https://evil.example.com/x')).toBe(false)
    expect(validEndpoint('https://web.push.apple.com/x')).toBe(true)
  })
})
