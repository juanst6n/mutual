import { HOBBY_IDS } from './hobbies.ts'
import { CITY_BONUS, COUNTRY_BONUS, LANG_BONUS, REGION_BONUS, geoError, sharedLangs } from './geo.ts'

export interface Profile { presencial: boolean; virtual: boolean; hobbies: string[] }

export const compatible = (a: Pick<Profile, 'presencial' | 'virtual'>, b: Pick<Profile, 'presencial' | 'virtual'>) =>
  (a.presencial && b.presencial) || (a.virtual && b.virtual)

export const sharedHobbies = (a: string[], b: string[]) => a.filter(h => b.includes(h))

export function fnv(s: string) {
  let h = 0x811c9dc5
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0 }
  return h
}

export function pickVias(follows: string[], me: string, ym: string, n: number): string[] {
  return follows.slice().sort((a, b) => fnv(`${ym}|${me}|${a}`) - fnv(`${ym}|${me}|${b}`) || (a < b ? -1 : 1)).slice(0, n)
}

export interface RankMe { did: string; hobbies: string[]; langs?: string[]; prefCountries?: string[]; city?: string | null; region?: string | null }
export interface RankCand { did: string; hobbies: string[]; langs?: string[]; country?: string | null; city?: string | null; region?: string | null }

export function rank<T extends RankCand>(me: RankMe, cands: T[], salt: string): T[] {
  const pref = new Set(me.prefCountries ?? [])
  const score = (c: T) => sharedHobbies(me.hobbies, c.hobbies).length
    + (c.country && pref.has(c.country) ? COUNTRY_BONUS : 0)
    + (sharedLangs(me.langs ?? [], c.langs ?? []).length ? LANG_BONUS : 0)
    + (me.city && c.city && me.city === c.city ? CITY_BONUS : me.region && c.region && me.region === c.region ? REGION_BONUS : 0)
  return cands
    .map(c => ({ c, n: score(c), t: fnv(`${salt}|${me.did}|${c.did}`) }))
    .sort((a, b) => b.n - a.n || a.t - b.t || (a.c.did < b.c.did ? -1 : 1))
    .map(x => x.c)
}

export function profileError(input: { presencial?: unknown; virtual?: unknown; hobbies?: unknown; country?: unknown; prefCountries?: unknown; langs?: unknown }): string | null {
  if (input.presencial !== true && input.virtual !== true) return 'bad_mode'
  const h = input.hobbies
  if (!Array.isArray(h) || new Set(h).size !== h.length || h.some(x => typeof x !== 'string' || !HOBBY_IDS.includes(x))) return 'bad_hobbies'
  return geoError(input)
}
