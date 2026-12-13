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
