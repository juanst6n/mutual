import { createContext, useContext, useEffect, useState, type ReactNode } from 'react'
import { LOCALES, pickLocale, type Key, type Locale } from '../../../packages/i18n/index.ts'
import { dict, loadLocale, localeReady } from '../../../packages/i18n/web.ts'
import { pickVias } from '../../../packages/core/deck.ts'
import { chatSetting, type ChatSetting } from '../../../packages/core/chat.ts'
import { canNativePush, nativePushToken, nativePushTokenQuiet } from './native.ts'


export class ApiError extends Error { constructor(public code: string) { super(code) } }

export async function api<T = any>(path: string, method = 'GET', body?: unknown): Promise<T> {
  let r: Response
  try { r = await fetch('/api/' + path, { method, headers: { 'x-mutual': '1', 'content-type': 'application/json' }, body: body === undefined ? undefined : JSON.stringify(body) }) } catch { throw new ApiError('offline') }
  const data: any = await r.json().catch(() => ({ error: r.status === 403 || r.status === 429 || r.status === 503 ? 'blocked' : 'server' }))
  if (!r.ok) throw new ApiError(data.error ?? 'server')
  return data as T
}

export type T = (key: Key, vars?: Record<string, string | number>) => string
export interface Ctx { t: T; locale: Locale; setLocale: (l: Locale) => void; me: any; reload: () => Promise<void>; config: { contact: string; vapid: string; apns?: boolean; dev: boolean; maxSwipes: number; consentVersion?: string }; say: (e: unknown) => void }
export const C = createContext<Ctx>(null!)
export const useApp = () => useContext(C)

export const translator = (locale: Locale): T => (key, vars) => Object.entries(vars ?? {}).reduce((s, [k, v]) => s.replace(`{${k}}`, String(v)), dict(locale)[key] ?? key)

const store = {
  get(k: string): string | null { try { return localStorage.getItem(k) } catch { return mem.get(k) ?? null } },
  set(k: string, v: string) { try { localStorage.setItem(k, v) } catch { mem.set(k, v) } },
  remove(k: string) { try { localStorage.removeItem(k) } catch { mem.delete(k) } }
}
const mem = new Map<string, string>()
export const storage = store

export function useLocale(): [Locale, (l: Locale) => void] {
  const [l, set] = useState<Locale>(() => { const v = store.get('lang'); return LOCALES.includes(v as Locale) ? (v as Locale) : pickLocale(navigator.languages?.length ? navigator.languages : [navigator.language]) })
  const [, bump] = useState(0)
  useEffect(() => { document.documentElement.lang = l; if (!localeReady(l)) loadLocale(l).then(() => bump(x => x + 1), () => {}) }, [l])
  return [l, v => { set(v); store.set('lang', v) }]
}

export function useAction() {
  const { say } = useApp()
  const [busy, set] = useState(false)
  const act = async (fn: () => Promise<unknown>) => { set(true); try { await fn() } catch (e) { say(e) } finally { set(false) } }
  return [busy, act] as const
}

export const madridYm = (ms = Date.now()) => {
  const p = new Intl.DateTimeFormat('en-GB', { timeZone: 'Europe/Madrid', year: 'numeric', month: '2-digit' }).formatToParts(ms)
  return `${p.find(x => x.type === 'year')!.value}-${p.find(x => x.type === 'month')!.value}`
}
export const reducedMotion = () => matchMedia('(prefers-reduced-motion: reduce)').matches

const ICONS: Record<string, ReactNode> = {
  back: <><path d="M9 14 4 9l5-5" /><path d="M4 9h10.5a5.5 5.5 0 0 1 0 11H11" /></>,
  deck: <><rect x="6" y="3" width="13" height="15" rx="3" /><path d="M3 8v9a3 3 0 0 0 3 3h9" /></>,
  matches: <><circle cx="9" cy="12" r="6.5" /><circle cx="15" cy="12" r="6.5" /></>,
  settings: <><path d="M4 7h9M17 7h3M4 17h3M11 17h9" /><circle cx="15" cy="7" r="2" /><circle cx="9" cy="17" r="2" /></>,
  x: <path d="M6 6l12 12M18 6 6 18" />,
  flag: <><path d="M5 21V4" /><path d="M5 4h11l-2 4 2 4H5" /></>,
  xsq: <><rect x="3.5" y="3.5" width="17" height="17" rx="4.5" /><path d="M9 9l6 6M15 9l-6 6" /></>,
  heart: <path d="M12 20s-7-4.4-7-10a4 4 0 0 1 7-2.6A4 4 0 0 1 19 10c0 5.6-7 10-7 10Z" />,
  check: <path d="M5 12.5 10 17.5 19 7" />,
  person: <><circle cx="12" cy="8" r="3.5" /><path d="M5 20a7 7 0 0 1 14 0" /></>,
  globe: <><circle cx="12" cy="12" r="8.5" /><path d="M3.5 12h17M12 3.5c3 3.2 3 13.8 0 17M12 3.5c-3 3.2-3 13.8 0 17" /></>,
  external: <path d="M14 4h6v6M20 4 10 14M18 14v5a1 1 0 0 1-1 1H5a1 1 0 0 1-1-1V7a1 1 0 0 1 1-1h5" />,
  more: <path d="M5 12h.01M12 12h.01M19 12h.01" />,
  chevron: <path d="M9 6l6 6-6 6" />,
  pin: <><path d="M9 3h6l-1 6 3 3H7l3-3-1-6Z" /><path d="M12 12v9" /></>,
  poke: <><path d="M8 11V6a1.5 1.5 0 0 1 3 0v4M11 10V4.5a1.5 1.5 0 0 1 3 0V10M14 10V6a1.5 1.5 0 0 1 3 0v6.5a6.5 6.5 0 0 1-6.5 6.5H10a5 5 0 0 1-4-2l-2-3a1.5 1.5 0 0 1 2.3-1.8L8 14" /></>,
  renew: <><path d="M20 12a8 8 0 0 1-14 5.3M4 12a8 8 0 0 1 14-5.3" /><path d="M18.5 3v4h-4M5.5 21v-4h4" /></>,
  mail: <><rect x="3.5" y="5.5" width="17" height="13" rx="2.5" /><path d="m4.5 7.5 7.5 6 7.5-6" /></>,
  clubs: <><circle cx="8" cy="9" r="3" /><circle cx="16.5" cy="9.5" r="2.5" /><path d="M2.5 19a5.5 5.5 0 0 1 11 0M14 15.2a4.5 4.5 0 0 1 7.5 3.8" /></>,
  link: <><path d="M10 14a5 5 0 0 0 7 0l3-3a5 5 0 0 0-7-7l-1 1" /><path d="M14 10a5 5 0 0 0-7 0l-3 3a5 5 0 0 0 7 7l1-1" /></>,
  plus: <path d="M12 5v14M5 12h14" />,
  spaces: <><circle cx="8" cy="9" r="3" /><circle cx="16.5" cy="9.5" r="2.5" /><path d="M2.5 19a5.5 5.5 0 0 1 11 0M14 15.2a4.5 4.5 0 0 1 7.5 3.8" /></>,
  bell: <><path d="M6 17v-6a6 6 0 0 1 12 0v6l1.5 2h-15L6 17Z" /><path d="M10 21a2 2 0 0 0 4 0" /></>
}
export const Icon = ({ name, filled }: { name: keyof typeof ICONS | string; filled?: boolean }) =>
  <svg className="icon" viewBox="0 0 24 24" aria-hidden="true" fill={filled ? 'currentColor' : 'none'}>{ICONS[name]}</svg>

export const BskyMark = () => <svg className="icon bskymark" viewBox="0 0 24 24" aria-hidden="true" fill="currentColor" stroke="none"><path d="M12 10.8c-1.087-2.114-4.046-6.053-6.798-7.995C2.566.944 1.561 1.266.902 1.565.139 1.908 0 3.08 0 3.768c0 .69.378 5.65.624 6.479.815 2.736 3.713 3.66 6.383 3.364.136-.02.275-.039.415-.056-.138.022-.276.04-.415.056-3.912.58-7.387 2.005-2.83 7.078 5.013 5.19 6.87-1.113 7.823-4.308.953 3.195 2.05 9.271 7.733 4.308 4.267-4.308 1.172-6.498-2.74-7.078a8.741 8.741 0 0 1-.415-.056c.14.017.279.036.415.056 2.67.297 5.568-.628 6.383-3.364.246-.828.624-5.79.624-6.478 0-.69-.139-1.861-.902-2.206-.659-.298-1.664-.62-4.3 1.24C16.046 4.748 13.087 8.687 12 10.8Z" /></svg>

export const Logo = ({ size = 32 }: { size?: number }) => <img src="/icon.svg" alt="" width={size} height={size} />

let myChatP: { did: string; p: Promise<ChatSetting | null> } | null = null
export function myChat(did: string): Promise<ChatSetting | null> {
  if (!myChatP || myChatP.did !== did) myChatP = { did, p: publicProfile(did).then(r => r?.chat ?? null) }
  return myChatP.p.then(v => { if (v === null && myChatP?.did === did) myChatP = null; return v })
}
export async function clubConvos(): Promise<Map<string, string>> {
  try { const d = await api<any>('clubs'); return new Map((Array.isArray(d?.clubs) ? d.clubs : []).filter((c: any) => typeof c?.convoId === 'string' && c.convoId && c.status !== 'suspended').map((c: any) => [String(c.convoId), String(c.name)])) } catch { return new Map() }
}
export const appviewRef = { url: 'https://public.api.bsky.app' }
export async function publicProfile(did: string): Promise<{ name: string; handle: string; avatar: string; chat: ChatSetting } | null> {
  try {
    const r = await fetch(`${appviewRef.url}/xrpc/app.bsky.actor.getProfile?actor=${encodeURIComponent(did)}`, { signal: AbortSignal.timeout(8000) })
    if (!r.ok) return null
    const p: any = await r.json()
    return { name: String(p.displayName || p.handle || ''), handle: String(p.handle || ''), avatar: String(p.avatar || ''), chat: chatSetting(p.associated?.chat?.allowIncoming) }
  } catch { return null }
}

export type Post = { rkey: string; at: string; text: string; sensitive: boolean; images: { thumb: string; alt: string }[]; imageCount: number; extra: '' | 'video' | 'link' | 'quote'; linkTitle: string }
export type PostsResult = { status: 'ok'; posts: Post[] } | { status: 'closed' } | { status: 'error' }
const POSTS_SHOWN = 10
const SHOW_IMAGES = true
export async function fetchPosts(did: string, signal?: AbortSignal): Promise<PostsResult> {
  const ac = new AbortController()
  const timer = setTimeout(() => ac.abort(), 10000)
  signal?.addEventListener('abort', () => ac.abort())
  try {
    const r = await fetch(`${appviewRef.url}/xrpc/app.bsky.feed.getAuthorFeed?actor=${encodeURIComponent(did)}&limit=30&filter=posts_no_replies`, { signal: ac.signal })
    if (r.status >= 500 || r.status === 429) return { status: 'error' }
    if (!r.ok) return { status: 'closed' }
    const j: any = await r.json()
    const feed: any[] = Array.isArray(j?.feed) ? j.feed : []
    const seen = new Set<string>()
    const posts: Post[] = []
    for (const it of feed) {
      if (posts.length >= POSTS_SHOWN) break
      const p = it?.post
      if (!p || typeof p.uri !== 'string' || p.author?.did !== did || seen.has(p.uri)) continue
      if (it.reason && !String(it.reason.$type ?? '').endsWith('reasonPin')) continue
      seen.add(p.uri)
      const labeled = Array.isArray(p.labels) && p.labels.length > 0
      const authorLabeled = Array.isArray(p.author?.labels) && p.author.labels.length > 0
      const e = p.embed
      const et = String(e?.$type ?? '')
      const media = et.startsWith('app.bsky.embed.recordWithMedia') ? e.media : e
      const mt = String(media?.$type ?? '')
      let imgs: { thumb: string; alt: string }[] = []
      let extra: Post['extra'] = ''
      let linkTitle = ''
      if (mt.startsWith('app.bsky.embed.images')) imgs = (Array.isArray(media.images) ? media.images : []).slice(0, 4).map((i: any) => ({ thumb: String(i?.thumb ?? ''), alt: String(i?.alt ?? '').slice(0, 300) })).filter((i: { thumb: string }) => /^https:\/\//.test(i.thumb))
      else if (mt.startsWith('app.bsky.embed.video')) extra = 'video'
      else if (mt.startsWith('app.bsky.embed.external')) { extra = 'link'; linkTitle = String(media.external?.title ?? '').slice(0, 120) }
      if (!extra && et.startsWith('app.bsky.embed.record')) extra = 'quote'
      posts.push({
        rkey: String(p.uri).split('/').pop() ?? '',
        at: String(p.record?.createdAt ?? p.indexedAt ?? ''),
        text: String(p.record?.text ?? '').slice(0, 600),
        sensitive: labeled,
        images: SHOW_IMAGES && !labeled && !authorLabeled ? imgs : [],
        imageCount: imgs.length,
        extra, linkTitle
      })
    }
    return { status: 'ok', posts }
  } catch { return { status: 'error' } } finally { clearTimeout(timer) }
}

export const fmtDate = (ms: number, locale: Locale) => new Intl.DateTimeFormat(locale, { timeZone: 'Europe/Madrid', day: 'numeric', month: 'long', year: 'numeric' }).format(ms)

export type Rel = 'follows' | 'mutual' | 'ifollow' | 'none'
let relData: { did: string; fo: Set<string>; fr: Set<string>; complete: boolean } | null = null
export function relFor(me: string, did: string): Rel | null {
  if (!relData || relData.did !== me) return null
  const a = relData.fo.has(did), b = relData.fr.has(did)
  if (a && b) return 'mutual'
  if (b) return 'follows'
  if (a) return 'ifollow'
  return relData.complete ? 'none' : null
}
export interface Graph { dids: string[]; nf: number; mutuals: string[]; mutualCands: string[]; second: Record<string, string[]> }
let graphCache: { did: string; at: number; graph: Graph } | null = null
const SECOND_VIAS = 15, SECOND_PAGE = 60, SECOND_MAX = 1800

async function neighbours(did: string, kind: 'getFollows' | 'getFollowers'): Promise<string[]> {
  try {
    const r = await fetch(`${appviewRef.url}/xrpc/app.bsky.graph.${kind}?actor=${encodeURIComponent(did)}&limit=${SECOND_PAGE}`, { signal: AbortSignal.timeout(8000) })
    if (!r.ok) return []
    const j: any = await r.json().catch(() => null)
    return ((kind === 'getFollows' ? j?.follows : j?.followers) ?? []).map((p: any) => p?.did).filter((d: unknown): d is string => typeof d === 'string')
  } catch { return [] }
}

async function loadSecond(me: string, follows: string[], first: Set<string>): Promise<Record<string, string[]>> {
  const vias = pickVias(follows, me, madridYm(), SECOND_VIAS)
  const out: Record<string, string[]> = {}
  const seen = new Set<string>()
  let total = 0
  let next = 0
  const worker = async () => {
    while (next < vias.length) {
      const via = vias[next++]
      const [a, b] = await Promise.all([neighbours(via, 'getFollows'), neighbours(via, 'getFollowers')])
      const list: string[] = []
      for (const d of [...a, ...b]) {
        if (d === me || d === via || first.has(d) || seen.has(d) || total >= SECOND_MAX) continue
        seen.add(d); list.push(d); total++
      }
      if (list.length) out[via] = list
    }
  }
  await Promise.all([worker(), worker(), worker(), worker()])
  return out
}

const GRAPH_PAGES = 30
const MAX_SEND = 6000
export async function loadGraph(did: string): Promise<Graph> {
  if (graphCache && graphCache.did === did && Date.now() - graphCache.at < 600_000) return graphCache.graph
  const pageAll = async (kind: 'getFollows' | 'getFollowers') => {
    const out: string[] = []
    let cursor = ''
    for (let page = 0; page < GRAPH_PAGES; page++) {
      let r: Response
      try { r = await fetch(`${appviewRef.url}/xrpc/app.bsky.graph.${kind}?actor=${encodeURIComponent(did)}&limit=100${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, { signal: AbortSignal.timeout(10000) }) } catch { throw new ApiError('graph_unavailable') }
      if (!r.ok) throw new ApiError('graph_unavailable')
      const j: any = await r.json().catch(() => null)
      if (!j) throw new ApiError('graph_unavailable')
      for (const p of (kind === 'getFollows' ? j.follows : j.followers) ?? []) if (typeof p?.did === 'string') out.push(p.did)
      if (!j.cursor) return { list: out, complete: true }
      cursor = j.cursor
    }
    return { list: out, complete: false }
  }
  const [fo, fr] = await Promise.all([pageAll('getFollows'), pageAll('getFollowers')])
  const follows = new Set(fo.list)
  const followers = new Set(fr.list)
  const set = new Set<string>([...follows, ...followers])
  const dids = [...set].slice(0, MAX_SEND)
  const second = await loadSecond(did, [...follows], set).catch(() => ({} as Record<string, string[]>))
  const mutuals = [...follows].filter(d => followers.has(d))
  const mutualCands = fr.complete ? mutuals : [...follows].slice(0, MAX_SEND)
  const graph = { dids, nf: Math.min(follows.size, dids.length), mutuals, mutualCands, second }
  graphCache = { did, at: Date.now(), graph }
  relData = { did, fo: follows, fr: followers, complete: fo.complete && fr.complete }
  return graph
}

export const pushSupported = (c: { vapid: string; apns?: boolean }) => (canNativePush() && !!c.apns) || (!!c.vapid && 'PushManager' in window)

export async function registerNativePush(): Promise<'on' | 'denied' | 'unavailable'> {
  const r = await nativePushToken()
  if (!r.granted) return 'denied'
  if (!r.token) return 'unavailable'
  await api('push/apns', 'PUT', { token: r.token, env: 'production', lang: document.documentElement.lang })
  return 'on'
}

export async function dropNativePush(): Promise<void> {
  try {
    if (!canNativePush()) return
    const token = await nativePushTokenQuiet()
    if (token) await api('push/apns', 'DELETE', { token })
  } catch {}
}

export async function enablePush(vapid: string, apns = false): Promise<'on' | 'denied' | 'unavailable'> {
  if (apns && canNativePush()) return registerNativePush()
  if (!vapid || !('serviceWorker' in navigator) || !('PushManager' in window) || !('Notification' in window)) return 'unavailable'
  if ((await Notification.requestPermission()) !== 'granted') return 'denied'
  const key = Uint8Array.from(atob(vapid.replace(/-/g, '+').replace(/_/g, '/')), c => c.charCodeAt(0))
  const sub = await (await navigator.serviceWorker.ready).pushManager.subscribe({ userVisibleOnly: true, applicationServerKey: key })
  await api('push', 'PUT', { endpoint: sub.endpoint })
  return 'on'
}

export async function testPush(): Promise<{ result: 'ok' | 'gone' | 'error'; status: number; service: string }> {
  return api('push/test', 'POST')
}

export const FEEDBACK_HANDLE = 'mutual.app.leafplaza.eu'
export const feedbackLinks = { bluesky: `https://bsky.app/profile/${FEEDBACK_HANDLE}` }

export interface Person { did: string; handle: string; name: string; avatar: string }
export async function followsPage(did: string, cursor?: string): Promise<{ items: Person[]; cursor?: string }> {
  let r: Response
  try { r = await fetch(`${appviewRef.url}/xrpc/app.bsky.graph.getFollows?actor=${encodeURIComponent(did)}&limit=50${cursor ? `&cursor=${encodeURIComponent(cursor)}` : ''}`, { signal: AbortSignal.timeout(10000) }) } catch { throw new ApiError('graph_unavailable') }
  if (!r.ok) throw new ApiError('graph_unavailable')
  const j: any = await r.json().catch(() => null)
  if (!j || !Array.isArray(j.follows)) throw new ApiError('graph_unavailable')
  return { items: j.follows.filter((p: any) => typeof p?.did === 'string').map((p: any) => ({ did: p.did, handle: String(p.handle ?? ''), name: String(p.displayName || p.handle || ''), avatar: String(p.avatar ?? '') })), cursor: j.cursor }
}
export const pickedKey = (ym: string) => 'picked-' + ym

export interface Profile { name: string; handle: string; avatar: string; bio: string }
export async function profilesFor(dids: string[]): Promise<Map<string, Profile>> {
  const out = new Map<string, Profile>()
  const chunks: string[][] = []
  for (let i = 0; i < dids.length; i += 25) chunks.push(dids.slice(i, i + 25))
  await Promise.all(chunks.map(async ch => {
    try {
      const r = await fetch(`${appviewRef.url}/xrpc/app.bsky.actor.getProfiles?${ch.map(d => 'actors=' + encodeURIComponent(d)).join('&')}`, { signal: AbortSignal.timeout(8000) })
      if (!r.ok) return
      const j: any = await r.json()
      for (const p of Array.isArray(j?.profiles) ? j.profiles : []) if (typeof p?.did === 'string') out.set(p.did, { name: String(p.displayName || p.handle || '').slice(0, 80), handle: String(p.handle ?? '').slice(0, 80), avatar: String(p.avatar ?? ''), bio: String(p.description ?? '').slice(0, 300) })
    } catch {}
  }))
  return out
}

const toPerson = (p: any): Person => ({ did: String(p.did), handle: String(p.handle ?? ''), name: String(p.displayName || p.handle || ''), avatar: String(p.avatar ?? '') })
export async function searchPeople(q: string, signal?: AbortSignal): Promise<Person[]> {
  const term = q.trim().replace(/^@/, '')
  if (term.length < 2) return []
  const get = async (path: string) => { const r = await fetch(`${appviewRef.url}/xrpc/${path}`, { signal: signal ?? AbortSignal.timeout(8000) }); return r.ok ? r.json() : null }
  let out: Person[] = []
  try {
    const j: any = await get(`app.bsky.actor.searchActorsTypeahead?q=${encodeURIComponent(term)}&limit=8`)
    if (j && Array.isArray(j.actors)) out = j.actors.filter((a: any) => typeof a?.did === 'string').map(toPerson)
    if (!out.length && /^[a-z0-9.-]+\.[a-z]{2,}$/i.test(term)) {
      const p: any = await get(`app.bsky.actor.getProfile?actor=${encodeURIComponent(term)}`)
      if (p && typeof p.did === 'string') out = [toPerson(p)]
    }
  } catch { throw new ApiError('graph_unavailable') }
  return out
}
