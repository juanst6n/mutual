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

import { apnsReady, sendApns, validApnsToken, webPushReady } from '../apps/worker/src/push.ts'
import { PUSH_LANGS, PUSH_TEXT, pushMessage } from '../apps/worker/src/pushtext.ts'

const apnsPair = generateKeyPairSync('ec', { namedCurve: 'P-256' })
const apnsEnv: any = {
  APNS_KEY: apnsPair.privateKey.export({ format: 'pem', type: 'pkcs8' }).toString(),
  APNS_KEY_ID: 'ABC123DEFG', APNS_TEAM_ID: 'F4K8496WY3', APNS_TOPIC: 'art.allbut.mutual.app', HOST: 'mutual.example.org'
}
const TOKEN = 'ab'.repeat(32)

describe('avisos de la app iPhone (APNs)', () => {
  it('sin clave no está listo y el aviso web sigue independiente', () => {
    expect(apnsReady({ HOST: 'x' } as any)).toBe(false)
    expect(apnsReady(apnsEnv)).toBe(true)
    expect(webPushReady(apnsEnv)).toBe(false)
  })
  it('valida el token del dispositivo', () => {
    expect(validApnsToken(TOKEN)).toBe(true)
    expect(validApnsToken('xyz')).toBe(false)
    expect(validApnsToken('ab'.repeat(300))).toBe(false)
    expect(validApnsToken(12)).toBe(false)
  })
  it('firma el JWT ES256 con la clave y envía las cabeceras y el cuerpo esperados', async () => {
    let seen: { url: string; init: RequestInit } | null = null
    vi.stubGlobal('fetch', async (url: string, init: RequestInit) => { seen = { url, init }; return new Response(null, { status: 200 }) })
    const r = await sendApns(apnsEnv, TOKEN, 'production', pushMessage({ kind: 'poke' }, 'en'), 'high')
    expect(r).toMatchObject({ result: 'ok', status: 200, service: 'apns', env: 'production' })
    expect(seen!.url).toBe(`https://api.push.apple.com/3/device/${TOKEN}`)
    const h = seen!.init.headers as Record<string, string>
    expect(h['apns-topic']).toBe('art.allbut.mutual.app')
    expect(h['apns-push-type']).toBe('alert')
    expect(h['apns-priority']).toBe('10')
    const m = /^bearer ([\w-]+)\.([\w-]+)\.([\w-]+)$/.exec(h.authorization)!
    expect(JSON.parse(Buffer.from(m[1]!, 'base64url').toString())).toEqual({ alg: 'ES256', kid: 'ABC123DEFG' })
    expect(JSON.parse(Buffer.from(m[2]!, 'base64url').toString())).toMatchObject({ iss: 'F4K8496WY3' })
    const ok = verify('sha256', Buffer.from(`${m[1]}.${m[2]}`), { key: apnsPair.publicKey, dsaEncoding: 'ieee-p1363' }, Buffer.from(m[3]!, 'base64url'))
    expect(ok).toBe(true)
    const body = JSON.parse(seen!.init.body as string)
    expect(body).toEqual({ aps: { alert: { title: 'Someone sent you a nudge' }, sound: 'default' }, url: '/#/matches' })
  })
  it('usa el servidor de pruebas cuando el token es de sandbox', async () => {
    let url = ''
    vi.stubGlobal('fetch', async (u: string) => { url = u; return new Response(null, { status: 200 }) })
    await sendApns(apnsEnv, TOKEN, 'sandbox', pushMessage({}, 'es'))
    expect(url.startsWith('https://api.sandbox.push.apple.com/3/device/')).toBe(true)
  })
  it('si Apple dice BadDeviceToken prueba el otro entorno y devuelve el que funcionó', async () => {
    const urls: string[] = []
    vi.stubGlobal('fetch', async (u: string) => {
      urls.push(u)
      return u.includes('sandbox') ? new Response(null, { status: 200 }) : new Response(JSON.stringify({ reason: 'BadDeviceToken' }), { status: 400 })
    })
    const r = await sendApns(apnsEnv, TOKEN, 'production', pushMessage({}, 'es'))
    expect(r).toMatchObject({ result: 'ok', env: 'sandbox' })
    expect(urls.length).toBe(2)
  })
  it('marca el token como caducado con 410 y no reintenta con otros errores', async () => {
    vi.stubGlobal('fetch', async () => new Response(JSON.stringify({ reason: 'Unregistered' }), { status: 410 }))
    expect((await sendApns(apnsEnv, TOKEN, 'production', pushMessage({}, 'es'))).result).toBe('gone')
    let n = 0
    vi.stubGlobal('fetch', async () => { n++; return new Response(JSON.stringify({ reason: 'TooManyRequests' }), { status: 429 }) })
    expect((await sendApns(apnsEnv, TOKEN, 'production', pushMessage({}, 'es'))).result).toBe('error')
    expect(n).toBe(1)
  })
  it('no envía nada si falta la clave o el token es inválido', async () => {
    let n = 0
    vi.stubGlobal('fetch', async () => { n++; return new Response(null, { status: 200 }) })
    expect((await sendApns({ HOST: 'x' } as any, TOKEN, 'production', pushMessage({}, 'es'))).result).toBe('error')
    expect((await sendApns(apnsEnv, 'zz', 'production', pushMessage({}, 'es'))).result).toBe('error')
    expect(n).toBe(0)
  })
  it('los textos existen en los ocho idiomas y el aviso no lleva nombres', () => {
    expect(PUSH_LANGS.length).toBe(8)
    for (const l of PUSH_LANGS) for (const k of ['tp', 'pc', 'vf', 'ro', 'pk', 'rt', 'rb', 'rl', 'rp', 'pe', 'acc'] as const) expect(PUSH_TEXT[l][k].length).toBeGreaterThan(5)
    expect(pushMessage({ kind: 'renew', last: true }, 'de')).toMatchObject({ url: '/#/settings', title: PUSH_TEXT.de.rt, body: PUSH_TEXT.de.rl })
    expect(pushMessage({ kind: 'renew' }, 'xx')).toMatchObject({ title: PUSH_TEXT.es.ro })
    expect(pushMessage({ kind: 'acc', url: '/#/parchis/abc' }, 'fr').url).toBe('/#/parchis/abc')
    expect(pushMessage({ kind: 'acc', url: 'https://evil.example' }, 'fr').url).toBe('/#/matches')
    expect(pushMessage({}, 'it').title).toBe(PUSH_TEXT.it.pe)
  })
})
