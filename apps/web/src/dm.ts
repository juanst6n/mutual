import { configureOAuth, createAuthorizationUrl, deleteStoredSession, finalizeAuthorization, getSession, OAuthUserAgent } from '@atcute/oauth-browser-client'
import { CompositeDidDocumentResolver, LocalActorResolver, PlcDidDocumentResolver, WebDidDocumentResolver, XrpcHandleResolver } from '@atcute/identity-resolver'

const SCOPE = 'atproto transition:generic transition:chat.bsky'
const PROXY = 'did:web:api.bsky.chat#bsky_chat'
const KEY = 'dmdid'
let ready = false

function setup() {
  if (ready) return
  configureOAuth({
    metadata: { client_id: location.origin + '/dm-client-metadata.json', redirect_uri: location.origin + '/dm/callback' },
    identityResolver: new LocalActorResolver({
      handleResolver: new XrpcHandleResolver({ serviceUrl: 'https://public.api.bsky.app' }),
      didDocumentResolver: new CompositeDidDocumentResolver({ methods: { plc: new PlcDidDocumentResolver(), web: new WebDidDocumentResolver() } })
    })
  })
  ready = true
}

const read = () => { try { return localStorage.getItem(KEY) } catch { return null } }
const forget = () => { try { localStorage.removeItem(KEY) } catch {} }
const dead = (e: unknown) => { const n = (e as Error)?.name ?? '', m = String((e as Error)?.message ?? ''); return n === 'TokenRefreshError' || n === 'TokenRevokedError' || n === 'AuthorizationError' || /invalid_grant|refresh|revoked|expired|session/i.test(m) }
export const isConnected = (did: string) => read() === did
export const sessionDid = read

export async function startConnect(did: string) {
  setup()
  const url = await createAuthorizationUrl({ target: { type: 'account', identifier: did as any }, scope: SCOPE })
  await new Promise(r => setTimeout(r, 200))
  location.assign(url)
}

export async function finishConnect() {
  if (location.pathname !== '/dm/callback') return
  setup()
  const params = new URLSearchParams(location.hash.slice(1))
  history.replaceState(null, '', '/')
  try {
    const { session } = await finalizeAuthorization(params)
    try { localStorage.setItem(KEY, String((session as any).info?.sub ?? '')) } catch {}
  } catch {}
  history.replaceState(null, '', '/#/matches')
}

export async function disconnect() {
  const did = read()
  try { localStorage.removeItem(KEY) } catch {}
  if (!did) return
  setup()
  try { await new OAuthUserAgent(await getSession(did as any, { allowStale: true })).signOut() } catch { try { deleteStoredSession(did as any) } catch {} }
}

async function call(path: string, body?: unknown): Promise<any> {
  const did = read()
  if (!did) throw new Error('noconn')
  setup()
  let agent: OAuthUserAgent
  try { agent = new OAuthUserAgent(await getSession(did as any, { allowStale: true })) } catch { forget(); throw new Error('noconn') }
  const headers: Record<string, string> = { 'atproto-proxy': PROXY }
  if (body !== undefined) headers['content-type'] = 'application/json'
  let r: Response
  try { r = await agent.handle(path, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) }) } catch (e) { if (dead(e)) { forget(); throw new Error('noconn') } throw e }
  if (r.status === 401) { forget(); throw new Error('noconn') }
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

export async function xrpc(path: string, init: { method?: string; headers?: Record<string, string>; body?: string | Blob }): Promise<Response> {
  const did = read()
  if (!did) throw new Error('noconn')
  setup()
  let agent: OAuthUserAgent
  try { agent = new OAuthUserAgent(await getSession(did as any, { allowStale: true })) } catch { forget(); throw new Error('noconn') }
  try {
    const r = await agent.handle(path, init)
    if (r.status === 401) { forget(); throw new Error('noconn') }
    return r
  } catch (e) { if ((e as Error)?.message === 'noconn') throw e; if (dead(e)) { forget(); throw new Error('noconn') } throw e }
}

export interface Reaction { value: string; count: number; mine: boolean }
export interface Msg { id: string; text: string; mine: boolean; at: string; reactions: Reaction[]; from: string }
export const REACTIONS = ['👍', '❤️', '😂', '😮', '😢', '🙏']
export function readReactions(list: unknown, me: string): Reaction[] {
  const by = new Map<string, Reaction>()
  for (const r of Array.isArray(list) ? list : []) {
    const v = typeof r?.value === 'string' ? r.value : ''
    if (!v || v.length > 16) continue
    const e = by.get(v) ?? { value: v, count: 0, mine: false }
    e.count++
    if (r?.sender?.did === me) e.mine = true
    by.set(v, e)
  }
  return [...by.values()].slice(0, 12)
}
const clean = (m: any, me: string): Msg | null => typeof m?.text === 'string' && typeof m?.id === 'string' ? { id: m.id, text: m.text.slice(0, 3000), mine: m.sender?.did === me, at: String(m.sentAt ?? ''), reactions: readReactions(m.reactions, me), from: String(m.sender?.did ?? '') } : null

export async function open(them: string): Promise<{ can: boolean; convo: string | null }> {
  const j = await call(`/xrpc/chat.bsky.convo.getConvoAvailability?members=${encodeURIComponent(them)}`)
  return { can: !!j?.canChat, convo: typeof j?.convo?.id === 'string' ? j.convo.id : null }
}

export async function messages(convo: string, me: string): Promise<Msg[]> {
  const j = await call(`/xrpc/chat.bsky.convo.getMessages?convoId=${encodeURIComponent(convo)}&limit=50`)
  const out = (Array.isArray(j?.messages) ? j.messages : []).map((m: any) => clean(m, me)).filter(Boolean) as Msg[]
  return out.reverse()
}

const URL_RE = /https?:\/\/[^\s<>"']+/g
export const splitUrl = (u: string): [string, string] => { const m = u.match(/^(.*?)([.,;:!?)\]]*)$/s); return [m?.[1] ?? u, m?.[2] ?? ''] }
export function linkFacets(text: string) {
  const enc = new TextEncoder(), out: unknown[] = []
  for (const m of text.matchAll(URL_RE)) {
    const [u] = splitUrl(m[0]); if (u.length < 9) continue
    try { new URL(u) } catch { continue }
    const start = enc.encode(text.slice(0, m.index)).length
    out.push({ index: { byteStart: start, byteEnd: start + enc.encode(u).length }, features: [{ $type: 'app.bsky.richtext.facet#link', uri: u }] })
  }
  return out.length ? out : undefined
}
const body = (text: string) => { const t = text.slice(0, 1000); const facets = linkFacets(t); return facets ? { text: t, facets } : { text: t } }

export async function send(them: string, convo: string | null, text: string): Promise<string> {
  let id = convo
  if (!id) { const c = await call(`/xrpc/chat.bsky.convo.getConvoForMembers?members=${encodeURIComponent(them)}`); id = String(c?.convo?.id ?? ''); if (!id) throw new Error('noconvo') }
  await call('/xrpc/chat.bsky.convo.sendMessage', { convoId: id, message: body(text) })
  return id
}

export async function sendTo(convo: string, text: string): Promise<void> {
  await call('/xrpc/chat.bsky.convo.sendMessage', { convoId: convo, message: body(text) })
}
export const acceptConvo = (convo: string) => call('/xrpc/chat.bsky.convo.acceptConvo', { convoId: convo }).catch(() => {})

export const react = (convo: string, messageId: string, value: string) => call('/xrpc/chat.bsky.convo.addReaction', { convoId: convo, messageId, value })
export const unreact = (convo: string, messageId: string, value: string) => call('/xrpc/chat.bsky.convo.removeReaction', { convoId: convo, messageId, value })

export const READ_EVENT = 'mutual-dm-read'
const announce = (convo: string) => { try { dispatchEvent(new CustomEvent(READ_EVENT, { detail: convo })) } catch {} }
export const markRead = async (convo: string) => { announce(convo); try { await call('/xrpc/chat.bsky.convo.updateRead', { convoId: convo }); announce(convo) } catch {} }

export interface Conv { id: string; did: string; name: string; avatar: string; last: string; unread: number; at: string; group?: boolean }
export async function convos(me: string, allowed: Set<string>, groups: Map<string, string> = new Map()): Promise<Conv[]> {
  const out = new Map<string, Conv>()
  for (const st of ['accepted', 'request']) {
    let j: any
    try { j = await call(`/xrpc/chat.bsky.convo.listConvos?limit=50&status=${st}`) } catch (e) { if (st === 'accepted') throw e; continue }
    for (const c of Array.isArray(j?.convos) ? j.convos : []) {
      const lg = c?.lastMessage
      if (typeof c?.id === 'string' && groups.has(c.id)) { out.set(c.id, { id: c.id, did: '', name: groups.get(c.id)!.slice(0, 80), avatar: '', last: typeof lg?.text === 'string' ? lg.text.slice(0, 120) : '', unread: Number(c.unreadCount) || 0, at: String(lg?.sentAt ?? ''), group: true }); continue }
      const o = (Array.isArray(c?.members) ? c.members : []).find((m: any) => m?.did && m.did !== me)
      if (!o || typeof c?.id !== 'string' || !allowed.has(o.did) || (c.members?.length ?? 0) !== 2) continue
      const lm = c.lastMessage
      out.set(c.id, { id: c.id, did: String(o.did), name: String(o.displayName || o.handle || o.did).slice(0, 80), avatar: typeof o.avatar === 'string' ? o.avatar : '', last: typeof lm?.text === 'string' ? lm.text.slice(0, 120) : '', unread: Number(c.unreadCount) || 0, at: String(lm?.sentAt ?? '') })
    }
  }
  const byDid = new Map<string, Conv>(), res: Conv[] = []
  for (const c of [...out.values()].sort((a, b) => b.at.localeCompare(a.at))) {
    if (c.group || !c.did) { res.push(c); continue }
    const prev = byDid.get(c.did)
    if (prev) { prev.unread += c.unread; continue }
    byDid.set(c.did, c); res.push(c)
  }
  return res
}

export async function pdsHost(): Promise<string> {
  const did = read()
  if (!did) throw new Error('noconn')
  setup()
  let aud: string
  try { aud = (await getSession(did as any, { allowStale: true })).info.aud } catch { throw new Error('noconn') }
  return new URL(aud).host
}

export interface ChatResult<T = any> { ok: boolean; data?: T; error?: string }
async function chat<T = any>(nsid: string, input?: Record<string, unknown>, params?: Record<string, string>): Promise<ChatResult<T>> {
  let r: Response
  try {
    const q = params ? '?' + new URLSearchParams(params).toString() : ''
    const headers: Record<string, string> = { 'atproto-proxy': PROXY }
    if (input) headers['content-type'] = 'application/json'
    r = await xrpc('/xrpc/' + nsid + q, { method: input ? 'POST' : 'GET', headers, body: input ? JSON.stringify(input) : undefined })
  } catch (e) { return { ok: false, error: (e as Error).message === 'noconn' ? 'noconn' : 'network' } }
  let d: any = null
  try { d = await r.json() } catch {}
  return r.ok ? { ok: true, data: d } : { ok: false, error: typeof d?.error === 'string' ? d.error : String(r.status) }
}
export const groupCreate = async (name: string, members: string[] = []) => { const r = await chat('chat.bsky.group.createGroup', { name: name.slice(0, 500), members }); return r.ok ? { ok: true, id: String(r.data?.convo?.id ?? '') } : { ok: false, error: r.error } }
export const groupAdd = (convoId: string, members: string[]) => chat('chat.bsky.group.addMembers', { convoId, members })
export const groupRemove = (convoId: string, members: string[]) => chat('chat.bsky.group.removeMembers', { convoId, members })
export const groupLeave = (convoId: string) => chat('chat.bsky.convo.leaveConvo', { convoId })
export const groupLock = (convoId: string) => chat('chat.bsky.convo.lockConvo', { convoId })
export async function groupMembers(convoId: string): Promise<string[] | null> {
  const out: string[] = []
  let cursor: string | undefined
  for (let i = 0; i < 10; i++) {
    const r = await chat<{ members: { did: string }[]; cursor?: string }>('chat.bsky.convo.getConvoMembers', undefined, { convoId, limit: '100', ...(cursor ? { cursor } : {}) })
    if (!r.ok) return null
    for (const m of r.data?.members ?? []) if (typeof m?.did === 'string') out.push(m.did)
    cursor = r.data?.cursor
    if (!cursor) break
  }
  return out
}

export async function convoInfo(convo: string): Promise<{ unread: number; at: number }> {
  try {
    const j: any = await call(`/xrpc/chat.bsky.convo.getConvo?convoId=${encodeURIComponent(convo)}`)
    const at = Date.parse(j?.convo?.lastMessage?.sentAt ?? '')
    return { unread: Math.max(0, Number(j?.convo?.unreadCount) || 0), at: Number.isFinite(at) ? at : 0 }
  } catch { return { unread: 0, at: 0 } }
}

export async function convoUnread(convo: string): Promise<number> {
  try { const j = await call(`/xrpc/chat.bsky.convo.getConvo?convoId=${encodeURIComponent(convo)}`); return Math.max(0, Number(j?.convo?.unreadCount) || 0) } catch { return 0 }
}

const MOD_SERVICE = 'did:plc:ar7c4by46qjdydhdevvrndac#atproto_labeler'
const RT = 'com.atproto.moderation.defs#'
const REASON_TYPE: Record<string, string> = { acoso: RT + 'reasonRude', amenazas: RT + 'reasonViolation', sexual: RT + 'reasonSexual', suplantacion: RT + 'reasonMisleading', spam: RT + 'reasonSpam', menor: RT + 'reasonViolation', datos_personales: RT + 'reasonOther', discriminacion: RT + 'reasonRude', fraude: RT + 'reasonMisleading', otro: RT + 'reasonOther' }

export async function reportMessage(convoId: string, messageId: string, sender: string, reason: string, detail?: string): Promise<boolean> {
  try {
    const r = await xrpc('/xrpc/com.atproto.moderation.createReport', {
      method: 'POST',
      headers: { 'content-type': 'application/json', 'atproto-proxy': MOD_SERVICE },
      body: JSON.stringify({ reasonType: REASON_TYPE[reason] ?? RT + 'reasonOther', ...(detail ? { reason: detail.slice(0, 1500) } : {}), subject: { $type: 'chat.bsky.convo.defs#messageRef', did: sender, convoId, messageId } })
    })
    return r.ok
  } catch { return false }
}

export async function blockOnBluesky(subject: string): Promise<boolean> {
  const me = read()
  if (!me || !subject.startsWith('did:')) return false
  try {
    const r = await xrpc('/xrpc/com.atproto.repo.createRecord', {
      method: 'POST',
      headers: { 'content-type': 'application/json' },
      body: JSON.stringify({ repo: me, collection: 'app.bsky.graph.block', record: { $type: 'app.bsky.graph.block', subject, createdAt: new Date().toISOString() } })
    })
    return r.ok
  } catch { return false }
}
