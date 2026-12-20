import { b64, type Env } from './lib.ts'

const HOSTS = [/^fcm\.googleapis\.com$/, /^updates\.push\.services\.mozilla\.com$/, /(^|\.)push\.apple\.com$/, /(^|\.)notify\.windows\.com$/]

export function validEndpoint(s: unknown): s is string {
  if (typeof s !== 'string' || s.length > 700) return false
  try {
    const u = new URL(s)
    return u.protocol === 'https:' && !u.port && !u.username && !u.password && HOSTS.some(r => r.test(u.hostname))
  } catch { return false }
}

const enc = new TextEncoder()
const part = (o: unknown) => b64(enc.encode(JSON.stringify(o)))

async function vapidJwt(env: Env, aud: string) {
  const key = await crypto.subtle.importKey('jwk', JSON.parse(env.VAPID_PRIVATE_JWK!), { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const input = `${part({ typ: 'JWT', alg: 'ES256' })}.${part({ aud, exp: Math.floor(Date.now() / 1000) + 12 * 3600, sub: env.CONTACT_EMAIL ? `mailto:${env.CONTACT_EMAIL}` : `https://${env.HOST}` })}`
  return `${input}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(input)))}`
}

export const webPushReady = (env: Env) => !!(env.VAPID_PRIVATE_JWK && env.VAPID_PUBLIC)
export const apnsReady = (env: Env) => !!(env.APNS_KEY && env.APNS_KEY_ID && env.APNS_TEAM_ID && env.APNS_TOPIC)
export const pushReady = (env: Env) => webPushReady(env) || apnsReady(env)

export type PushUrgency = 'very-low' | 'low' | 'normal' | 'high'
export interface PushResult { result: 'ok' | 'gone' | 'error'; status: number; service: string; env?: ApnsEnv }

export const pushService = (endpoint: string) => {
  try {
    const h = new URL(endpoint).hostname
    return /apple/.test(h) ? 'apple' : /mozilla/.test(h) ? 'mozilla' : /windows/.test(h) ? 'windows' : /googleapis/.test(h) ? 'google' : 'otro'
  } catch { return 'otro' }
}

export async function sendPushDetailed(env: Env, endpoint: string, urgency: PushUrgency = 'normal'): Promise<PushResult> {
  const service = pushService(endpoint)
  if (!webPushReady(env) || !validEndpoint(endpoint)) return { result: 'error', status: 0, service }
  try {
    const r = await fetch(endpoint, {
      method: 'POST', body: '', redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: { TTL: '43200', Urgency: urgency, Authorization: `vapid t=${await vapidJwt(env, new URL(endpoint).origin)}, k=${env.VAPID_PUBLIC}` }
    })
    const result = r.status === 404 || r.status === 410 ? 'gone' : r.ok ? 'ok' : 'error'
    if (result !== 'ok') console.log('push_status', service, r.status)
    return { result, status: r.status, service }
  } catch (e) {
    console.log('push_failed', service, (e as Error).name)
    return { result: 'error', status: 0, service }
  }
}

export async function sendPush(env: Env, endpoint: string, urgency: PushUrgency = 'normal'): Promise<'ok' | 'gone' | 'error'> {
  return (await sendPushDetailed(env, endpoint, urgency)).result
}

export type ApnsEnv = 'production' | 'sandbox'
export const validApnsToken = (s: unknown): s is string => typeof s === 'string' && /^[0-9a-f]{64,200}$/i.test(s)

let jwtCache: { id: string; at: number; value: string } | null = null

async function apnsJwt(env: Env): Promise<string> {
  const id = `${env.APNS_KEY_ID}:${env.APNS_TEAM_ID}`
  const now = Math.floor(Date.now() / 1000)
  if (jwtCache && jwtCache.id === id && now - jwtCache.at < 40 * 60) return jwtCache.value
  const pem = env.APNS_KEY!.replace(/\\n/g, '\n').replace(/-----(BEGIN|END) PRIVATE KEY-----/g, '').replace(/\s+/g, '')
  const der = Uint8Array.from(atob(pem), c => c.charCodeAt(0))
  const key = await crypto.subtle.importKey('pkcs8', der, { name: 'ECDSA', namedCurve: 'P-256' }, false, ['sign'])
  const input = `${part({ alg: 'ES256', kid: env.APNS_KEY_ID })}.${part({ iss: env.APNS_TEAM_ID, iat: now })}`
  const value = `${input}.${b64(await crypto.subtle.sign({ name: 'ECDSA', hash: 'SHA-256' }, key, enc.encode(input)))}`
  jwtCache = { id, at: now, value }
  return value
}

export interface ApnsPayload { title: string; body?: string; url: string }

async function apnsOnce(env: Env, token: string, apnsEnv: ApnsEnv, msg: ApnsPayload, urgency: PushUrgency): Promise<PushResult & { reason: string }> {
  const host = apnsEnv === 'sandbox' ? 'api.sandbox.push.apple.com' : 'api.push.apple.com'
  try {
    const r = await fetch(`https://${host}/3/device/${token}`, {
      method: 'POST', redirect: 'manual', signal: AbortSignal.timeout(8000),
      headers: {
        authorization: `bearer ${await apnsJwt(env)}`,
        'apns-topic': env.APNS_TOPIC!,
        'apns-push-type': 'alert',
        'apns-priority': urgency === 'high' ? '10' : '5',
        'apns-expiration': String(Math.floor(Date.now() / 1000) + 43200),
        'content-type': 'application/json'
      },
      body: JSON.stringify({ aps: { alert: msg.body ? { title: msg.title, body: msg.body } : { title: msg.title }, sound: 'default' }, url: msg.url })
    })
    let reason = ''
    if (!r.ok) { try { reason = String(((await r.json()) as { reason?: string }).reason ?? '') } catch {} }
    const result = r.status === 410 || reason === 'Unregistered' ? 'gone' : r.ok ? 'ok' : 'error'
    if (result !== 'ok') console.log('push_status apns', r.status, reason)
    if (r.status === 403 && /ProviderToken/.test(reason)) jwtCache = null
    return { result, status: r.status, service: 'apns', env: apnsEnv, reason }
  } catch (e) {
    console.log('push_failed apns', (e as Error).name)
    return { result: 'error', status: 0, service: 'apns', env: apnsEnv, reason: '' }
  }
}

export async function sendApns(env: Env, token: string, apnsEnv: ApnsEnv, msg: ApnsPayload, urgency: PushUrgency = 'normal'): Promise<PushResult> {
  if (!apnsReady(env) || !validApnsToken(token)) return { result: 'error', status: 0, service: 'apns', env: apnsEnv }
  const first = await apnsOnce(env, token, apnsEnv, msg, urgency)
  if (first.status === 400 && first.reason === 'BadDeviceToken') {
    const other: ApnsEnv = apnsEnv === 'production' ? 'sandbox' : 'production'
    const second = await apnsOnce(env, token, other, msg, urgency)
    if (second.result !== 'error' || second.status !== 400) return second
  }
  return first
}
