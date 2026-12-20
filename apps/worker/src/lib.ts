export interface Env {
  DB: D1Database
  ASSETS: Fetcher
  HOST: string
  DEV_MODE?: string
  TEST_NOW?: string
  ADMIN_DIDS?: string
  CONTACT_EMAIL?: string
  MAX_SWIPES_PER_DAY?: string
  VAPID_PUBLIC?: string
  APPVIEW_URL?: string
  SESSION_ENCRYPTION_KEY: string
  HMAC_SECRET: string
  ATPROTO_CLIENT_PRIVATE_KEY?: string
  VAPID_PRIVATE_JWK?: string
  APNS_KEY?: string
  APNS_KEY_ID?: string
  APNS_TEAM_ID?: string
  APNS_TOPIC?: string
}

export const DAY = 86_400_000
export const isLocalHost = (host: string) => /^(localhost|127\.0\.0\.1)(:\d+)?$/.test(host)
export const baseUrl = (env: Env) => (isLocalHost(env.HOST) ? 'http://' : 'https://') + env.HOST
export const appview = (env: Env) => /^https:\/\/[a-z0-9.-]+$/i.test(env.APPVIEW_URL ?? '') ? env.APPVIEW_URL! : 'https://public.api.bsky.app'
export const isLocal = (env: Env) => isLocalHost(env.HOST)
export const devMode = (env: Env) => env.DEV_MODE === '1' && isLocal(env)
export const clock = (env: Env) => (isLocal(env) && env.TEST_NOW && Number.isFinite(+env.TEST_NOW) ? +env.TEST_NOW : Date.now())
export const num = (v: string | undefined, d: number) => (v !== undefined && v !== '' && Number.isFinite(+v) ? +v : d)

export class HttpError extends Error {
  constructor(public status: number, public code: string) { super(code) }
}
export const fail = (status: number, code: string): never => { throw new HttpError(status, code) }
export const json = (data: unknown, status = 200, headers: HeadersInit = {}) =>
  new Response(JSON.stringify(data), { status, headers: { 'content-type': 'application/json; charset=utf-8', 'cache-control': 'no-store', ...headers } })

const enc = new TextEncoder()
export const b64 = (b: ArrayBuffer | Uint8Array) => btoa(String.fromCharCode(...new Uint8Array(b as ArrayBuffer))).replace(/\+/g, '-').replace(/\//g, '_').replace(/=+$/, '')
const unb64 = (s: string) => Uint8Array.from(atob(s.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))

export const randomId = (bytes = 16) => b64(crypto.getRandomValues(new Uint8Array(bytes)))
export const sha256 = async (s: string) => b64(await crypto.subtle.digest('SHA-256', enc.encode(s)))

const hmacKeys = new Map<string, Promise<CryptoKey>>()
export async function hmac(secret: string, kind: string, a: string, b: string) {
  if (!secret || secret.length < 32) throw new Error('weak_secret')
  let k = hmacKeys.get(secret)
  if (!k) { k = crypto.subtle.importKey('raw', enc.encode(secret), { name: 'HMAC', hash: 'SHA-256' }, false, ['sign']); hmacKeys.set(secret, k) }
  return b64(await crypto.subtle.sign('HMAC', await k, enc.encode(`${kind}|${a}|${b}`)))
}

async function aesKey(secret: string) {
  if (!secret || secret.length < 32) throw new Error('weak_secret')
  return crypto.subtle.importKey('raw', await crypto.subtle.digest('SHA-256', enc.encode(secret)), 'AES-GCM', false, ['encrypt', 'decrypt'])
}
export async function seal(secret: string, plain: string) {
  const iv = crypto.getRandomValues(new Uint8Array(12))
  return b64(iv) + '.' + b64(await crypto.subtle.encrypt({ name: 'AES-GCM', iv }, await aesKey(secret), enc.encode(plain)))
}
export async function open(secret: string, sealed: string) {
  const [iv, data] = sealed.split('.') as [string, string]
  return new TextDecoder().decode(await crypto.subtle.decrypt({ name: 'AES-GCM', iv: unb64(iv) }, await aesKey(secret), unb64(data)))
}

export const all = async <T = Record<string, any>>(db: D1Database, sql: string, ...args: unknown[]) => (await db.prepare(sql).bind(...args).all<T>()).results
export const first = <T = Record<string, any>>(db: D1Database, sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args).first<T>()
export const run = (db: D1Database, sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args).run()
export const stmt = (db: D1Database, sql: string, ...args: unknown[]) => db.prepare(sql).bind(...args)

export async function count(env: Env, key: string, expiresAt: number) {
  const row = await first<{ count: number }>(env.DB, 'INSERT INTO rate_limits(key,count,expires_at) VALUES(?,1,?) ON CONFLICT(key) DO UPDATE SET count=count+1 RETURNING count', key, expiresAt)
  return row!.count
}
export async function limit(env: Env, key: string, max: number, windowMs: number) {
  const slot = Math.floor(Date.now() / windowMs)
  if ((await count(env, `${key}:${slot}`, (slot + 1) * windowMs)) > max) fail(429, 'rate_limited')
}

export async function body(req: Request, max = 8_000): Promise<Record<string, any>> {
  if (+(req.headers.get('content-length') ?? 0) > max * 4) fail(413, 'too_large')
  const text = await req.text()
  if (text.length > max) fail(413, 'too_large')
  if (!text) return {}
  try { const v = JSON.parse(text); if (v && typeof v === 'object' && !Array.isArray(v)) return v } catch {}
  return fail(400, 'bad_request')
}

export async function adminDids(env: Env): Promise<string[]> {
  const fromEnv = String(env.ADMIN_DIDS ?? '').split(',').map(s => s.trim()).filter(Boolean)
  let rows: { did: string }[] = []
  try { rows = await all<{ did: string }>(env.DB, 'SELECT did FROM admins') } catch { rows = [] }
  return [...new Set([...fromEnv, ...rows.map(r => r.did)])]
}
