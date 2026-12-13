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

export const pushReady = (env: Env) => !!(env.VAPID_PRIVATE_JWK && env.VAPID_PUBLIC)

export type PushUrgency = 'very-low' | 'low' | 'normal' | 'high'
export interface PushResult { result: 'ok' | 'gone' | 'error'; status: number; service: string }

export const pushService = (endpoint: string) => {
  try {
    const h = new URL(endpoint).hostname
    return /apple/.test(h) ? 'apple' : /mozilla/.test(h) ? 'mozilla' : /windows/.test(h) ? 'windows' : /googleapis/.test(h) ? 'google' : 'otro'
  } catch { return 'otro' }
}

export async function sendPushDetailed(env: Env, endpoint: string, urgency: PushUrgency = 'normal'): Promise<PushResult> {
  const service = pushService(endpoint)
  if (!pushReady(env) || !validEndpoint(endpoint)) return { result: 'error', status: 0, service }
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
