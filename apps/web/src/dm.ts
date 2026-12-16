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
export const isConnected = (did: string) => read() === did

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
  const agent = new OAuthUserAgent(await getSession(did as any, { allowStale: true }))
  const headers: Record<string, string> = { 'atproto-proxy': PROXY }
  if (body !== undefined) headers['content-type'] = 'application/json'
  const r = await agent.handle(path, { method: body === undefined ? 'GET' : 'POST', headers, body: body === undefined ? undefined : JSON.stringify(body) })
  if (!r.ok) throw new Error(String(r.status))
  return r.json()
}

export interface Msg { id: string; text: string; mine: boolean; at: string }
const clean = (m: any, me: string): Msg | null => typeof m?.text === 'string' && typeof m?.id === 'string' ? { id: m.id, text: m.text.slice(0, 3000), mine: m.sender?.did === me, at: String(m.sentAt ?? '') } : null

export async function open(them: string): Promise<{ can: boolean; convo: string | null }> {
  const j = await call(`/xrpc/chat.bsky.convo.getConvoAvailability?members=${encodeURIComponent(them)}`)
  return { can: !!j?.canChat, convo: typeof j?.convo?.id === 'string' ? j.convo.id : null }
}

export async function messages(convo: string, me: string): Promise<Msg[]> {
  const j = await call(`/xrpc/chat.bsky.convo.getMessages?convoId=${encodeURIComponent(convo)}&limit=50`)
  const out = (Array.isArray(j?.messages) ? j.messages : []).map((m: any) => clean(m, me)).filter(Boolean) as Msg[]
  return out.reverse()
}

export async function send(them: string, convo: string | null, text: string): Promise<string> {
  let id = convo
  if (!id) { const c = await call(`/xrpc/chat.bsky.convo.getConvoForMembers?members=${encodeURIComponent(them)}`); id = String(c?.convo?.id ?? ''); if (!id) throw new Error('noconvo') }
  await call('/xrpc/chat.bsky.convo.sendMessage', { convoId: id, message: { text: text.slice(0, 1000) } })
  return id
}

export const markRead = (convo: string) => call('/xrpc/chat.bsky.convo.updateRead', { convoId: convo }).catch(() => {})
