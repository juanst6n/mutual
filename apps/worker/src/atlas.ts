export const ATLAS_BASE = 'https://nearyou.atls.city'
const KEY = /^[a-z]{2}(-[a-z0-9]{1,6})?-[a-z0-9-]{1,60}$/
const REGION = /^[a-z]{2}-[a-z0-9]{1,6}$/

export interface AtlasCity { key: string; region: string | null; name: string }

export function parseAtlas(j: any): AtlasCity | null {
  if (!j || j.located !== true) return null
  const p = j.primary
  if (!p || p.source !== 'atlas' || p.location_type !== 'city') return null
  const key = typeof p.location_key === 'string' ? p.location_key.toLowerCase() : ''
  if (!KEY.test(key)) return null
  const rk = typeof p.region_key === 'string' ? p.region_key.toLowerCase() : ''
  const name = typeof p.location_name === 'string' ? p.location_name.trim().slice(0, 60) : ''
  if (!name) return null
  return { key, region: REGION.test(rk) && key.startsWith(rk + '-') ? rk : null, name }
}

export async function atlasCity(did: string, fetcher: typeof fetch = fetch): Promise<AtlasCity | null> {
  if (!did.startsWith('did:plc:') && !did.startsWith('did:web:')) return null
  const r = await fetcher(`${ATLAS_BASE}/api/v1/users/${encodeURIComponent(did)}/location`, { headers: { accept: 'application/json', 'user-agent': 'Mutual (+https://mutual.allbut.art)' }, signal: AbortSignal.timeout(6000) })
  if (r.status === 404) return null
  if (!r.ok) throw new Error('atlas_http_' + r.status)
  const t = await r.text()
  if (t.length > 40_000) throw new Error('atlas_too_big')
  return parseAtlas(JSON.parse(t))
}
