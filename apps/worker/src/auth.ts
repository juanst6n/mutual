import { OAuthClient, MemoryStore, type StateStore, type ClientAssertionPrivateJwk } from '@atcute/oauth-node-client'
import { CompositeDidDocumentResolver, CompositeHandleResolver, DohJsonHandleResolver, LocalActorResolver, PlcDidDocumentResolver, WebDidDocumentResolver, WellKnownHandleResolver } from '@atcute/identity-resolver'
import { DAY, baseUrl, first, isLocal, open, randomId, run, seal, sha256, type Env } from './lib.ts'

const didResolver = new CompositeDidDocumentResolver({ methods: { plc: new PlcDidDocumentResolver(), web: new WebDidDocumentResolver() } })
const handleResolver = new CompositeHandleResolver({
  methods: { dns: new DohJsonHandleResolver({ dohUrl: 'https://cloudflare-dns.com/dns-query' }), http: new WellKnownHandleResolver() }
})

function stateStore(env: Env): StateStore {
  return {
    async get(key) {
      const r = await first<{ value_enc: string; expires_at: number }>(env.DB, 'SELECT value_enc,expires_at FROM oauth_states WHERE key=?', key)
      return r && r.expires_at > Date.now() ? JSON.parse(await open(env.SESSION_ENCRYPTION_KEY, r.value_enc)) : undefined
    },
    async set(key, value) {
      await run(env.DB, 'INSERT OR REPLACE INTO oauth_states VALUES(?,?,?)', key, await seal(env.SESSION_ENCRYPTION_KEY, JSON.stringify(value)), Date.now() + 600_000)
    },
    async delete(key) { await run(env.DB, 'DELETE FROM oauth_states WHERE key=?', key) },
    async clear() { await run(env.DB, 'DELETE FROM oauth_states') }
  }
}

export function oauthClient(env: Env): OAuthClient {
  const base = baseUrl(env)
  const stores = { sessions: new MemoryStore<any, any>(), states: stateStore(env) }
  const actorResolver = new LocalActorResolver({ handleResolver, didDocumentResolver: didResolver })
  if (isLocal(env)) {
    return new OAuthClient({ metadata: { redirect_uris: [base.replace('localhost', '127.0.0.1') + '/api/auth/callback'], scope: 'atproto' }, actorResolver, stores })
  }
  const common = { client_id: base + '/client-metadata.json', client_name: 'Mutual', client_uri: base, redirect_uris: [base + '/api/auth/callback'], scope: 'atproto' }
  if (env.ATPROTO_CLIENT_PRIVATE_KEY) {
    return new OAuthClient({ metadata: { ...common, jwks_uri: base + '/jwks.json' }, keyset: [JSON.parse(env.ATPROTO_CLIENT_PRIVATE_KEY) as ClientAssertionPrivateJwk], actorResolver, stores })
  }
  return new OAuthClient({ metadata: common, actorResolver, stores })
}

export async function createSession(env: Env, did: string) {
  const token = randomId(32)
  await run(env.DB, 'INSERT INTO sessions VALUES(?,?,?)', await sha256(token), did, Date.now() + 7 * DAY)
  const secure = isLocal(env) ? '' : ' Secure;'
  return `mutual_session=${token}; HttpOnly;${secure} SameSite=Lax; Path=/; Max-Age=${7 * 86400}`
}

export interface Me { did: string; token_hash: string; admin: boolean }

export async function currentUser(env: Env, req: Request): Promise<Me | null> {
  const token = /(?:^|;\s*)mutual_session=([\w-]+)/.exec(req.headers.get('cookie') ?? '')?.[1]
  if (!token) return null
  const hash = await sha256(token)
  const row = await first<{ did: string }>(env.DB, 'SELECT did FROM sessions WHERE token_hash=? AND expires_at>?', hash, Date.now())
  if (!row) return null
  return { did: row.did, token_hash: hash, admin: (env.ADMIN_DIDS ?? '').split(',').filter(Boolean).includes(row.did) }
}
