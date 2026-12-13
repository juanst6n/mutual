import { HOBBY_IDS } from './hobbies.ts'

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

export function rank<T extends { did: string; hobbies: string[] }>(me: { did: string; hobbies: string[] }, cands: T[], salt: string): T[] {
  return cands
    .map(c => ({ c, n: sharedHobbies(me.hobbies, c.hobbies).length, t: fnv(`${salt}|${me.did}|${c.did}`) }))
    .sort((a, b) => b.n - a.n || a.t - b.t || (a.c.did < b.c.did ? -1 : 1))
    .map(x => x.c)
}

export function profileError(input: { presencial?: unknown; virtual?: unknown; hobbies?: unknown }): string | null {
  if (input.presencial !== true && input.virtual !== true) return 'bad_mode'
  const h = input.hobbies
  if (!Array.isArray(h) || new Set(h).size !== h.length || h.some(x => typeof x !== 'string' || !HOBBY_IDS.includes(x))) return 'bad_hobbies'
  return null
}
