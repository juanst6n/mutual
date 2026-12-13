export const DEFAULT_APPVIEW = 'https://public.api.bsky.app'
const BATCH = 25

export async function relatedDids(me: string, others: string[], fetcher: typeof fetch = fetch, appview = DEFAULT_APPVIEW, mode: 'any' | 'following' | 'both' = 'any'): Promise<Set<string>> {
  const ok = new Set<string>()
  for (let i = 0; i < others.length; i += BATCH) {
    const chunk = others.slice(i, i + BATCH)
    const q = new URLSearchParams()
    q.set('actor', me)
    for (const d of chunk) q.append('others', d)
    const r = await fetcher(`${appview}/xrpc/app.bsky.graph.getRelationships?${q}`, { signal: AbortSignal.timeout(8000) })
    if (!r.ok) throw new Error('graph_http_' + r.status)
    const j = (await r.json()) as { relationships?: { did?: string; following?: string; followedBy?: string }[] }
    for (const x of j.relationships ?? []) if (x.did && chunk.includes(x.did) && (mode === 'following' ? x.following : mode === 'both' ? x.following && x.followedBy : (x.following || x.followedBy))) ok.add(x.did)
  }
  return ok
}

export async function verifyCandidates(me: string, direct: string[], second: Map<string, string>, fetcher: typeof fetch = fetch, appview = DEFAULT_APPVIEW, mutualOnly = false): Promise<Set<string>> {
  if (mutualOnly) return direct.length ? relatedDids(me, direct, fetcher, appview, 'both') : new Set<string>()
  const verified = direct.length ? await relatedDids(me, direct, fetcher, appview) : new Set<string>()
  const vias = [...new Set(second.values())]
  if (!vias.length) return verified
  const okVias = await relatedDids(me, vias, fetcher, appview, 'following')
  await Promise.all([...okVias].map(async via => {
    const cands = [...second.entries()].filter(([, v]) => v === via).map(([d]) => d)
    for (const d of await relatedDids(via, cands, fetcher, appview)) verified.add(d)
  }))
  return verified
}
