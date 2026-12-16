export const SEED_VERIFIERS: readonly string[] = [
  'eurosky.social', 'france-atmosphe.re', 'belgium-atmosphe.re', 'spain-atmosphe.re', 'atproto.nl', 'ireland.mu.social',
  'italiatmosphe.re', 'er-verifier.demokratiloftet.no', 'volteuropa.org', 'medsky.network', 'npmx.dev', 'stewardshiplab.org',
  'newsmastfoundation.org', 'cpesr.fr', 'philosophy.eurosky.social', 'nodeconf.eu', 'kriptiesfundacion.org', 'nevi.nl'
]

export const normHandle = (h: unknown): string | null => {
  if (typeof h !== 'string') return null
  const s = h.trim().replace(/^@/, '').toLowerCase()
  return s.length <= 253 && /^([a-z0-9]([a-z0-9-]{0,61}[a-z0-9])?\.)+[a-z]([a-z0-9-]{0,61}[a-z0-9])?$/.test(s) ? s : null
}

export const parseVerification = (rec: unknown): { subject: string; uri: string } | null => {
  const r = rec as { uri?: unknown; value?: { $type?: unknown; subject?: unknown } } | null
  if (!r || typeof r.uri !== 'string' || r.uri.length > 300 || !r.value) return null
  if (r.value.$type !== 'app.bsky.graph.verification') return null
  const s = r.value.subject
  return typeof s === 'string' && s.length <= 80 && /^did:(plc|web):[a-zA-Z0-9._:%-]+$/.test(s) ? { subject: s, uri: r.uri } : null
}

export const safePds = (u: unknown): string | null => {
  if (typeof u !== 'string') return null
  const m = /^https:\/\/([a-z0-9]([a-z0-9-]*[a-z0-9])?(\.[a-z0-9]([a-z0-9-]*[a-z0-9])?)+)(:\d{1,5})?\/?$/i.exec(u)
  if (!m || /^\d+(\.\d+){3}$/.test(m[1]!)) return null
  return `https://${m[1]!.toLowerCase()}${m[5] ?? ''}`
}

export const MU_ROOT_DID = 'did:plc:ooensn4mr5mhznzypvxelfa3'
export const MU_LIST_URI = 'at://did:plc:ooensn4mr5mhznzypvxelfa3/app.bsky.graph.list/3mogaw2g4an23'

export const parseListSubject = (rec: unknown): string | null => {
  const r = rec as { value?: { $type?: unknown; list?: unknown; subject?: unknown } } | null
  if (!r?.value || r.value.$type !== 'app.bsky.graph.listitem' || r.value.list !== MU_LIST_URI) return null
  const s = r.value.subject
  return typeof s === 'string' && s.length <= 80 && /^did:(plc|web):[a-zA-Z0-9._:%-]+$/.test(s) ? s : null
}

export const bskyCheck = (v: unknown): { label: string; handle: string } | null => {
  const x = v as { verifiedStatus?: unknown; verifications?: unknown } | null
  if (!x || x.verifiedStatus !== 'valid' || !Array.isArray(x.verifications)) return null
  const i = (x.verifications as any[]).find(e => e && e.isValid === true && typeof e.issuerHandle === 'string')
  return i ? { label: String(i.issuerDisplayName || i.issuerHandle).slice(0, 60), handle: String(i.issuerHandle).slice(0, 80) } : null
}
