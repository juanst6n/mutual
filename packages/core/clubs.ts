import { HOBBY_IDS } from './hobbies.ts'
import { isMood } from './moods.ts'

export const CLUB_MAX_MEMBERS = 100
export const CLUB_MAX_OWN = 5
export const CLUB_OFFER_MS = 48 * 3_600_000
export const CLUB_INVITE_MS = 14 * 86_400_000
export const CLUB_GENERAL = 'general'
export type ClubMode = 'presencial' | 'virtual'

const graphemes = (s: string) => { try { return [...new Intl.Segmenter('es', { granularity: 'grapheme' }).segment(s)].length } catch { return [...s].length } }
const clean = (x: unknown) => (typeof x === 'string' ? x.normalize('NFC').replace(/[\u0000-\u001f\u007f\u200b-\u200f\u202a-\u202e\u2066-\u2069]/g, '').replace(/\s+/g, ' ').trim() : '')

export function clubName(x: unknown): string | null {
  const s = clean(x)
  const n = graphemes(s)
  return n >= 3 && n <= 50 ? s : null
}

export function propTitle(x: unknown): string | null {
  const s = clean(x)
  const n = graphemes(s)
  return n >= 3 && n <= 80 ? s : null
}

export function clubCity(x: unknown): string | null {
  const s = clean(x)
  const n = graphemes(s)
  return n >= 2 && n <= 40 ? s : null
}

export const clubHobby = (x: unknown): string | null => (x === CLUB_GENERAL || (typeof x === 'string' && HOBBY_IDS.includes(x)) ? (x as string) : null)
export const clubMode = (x: unknown): ClubMode | null => (x === 'presencial' || x === 'virtual' ? x : null)
export const clubMascot = (x: unknown): string | null => (isMood(x) ? x : null)
export const propDay = (x: unknown): string | null => (typeof x === 'string' && /^\d{4}-\d{2}-\d{2}$/.test(x) && !isNaN(Date.parse(x + 'T00:00:00Z')) ? x : null)

export interface Candidate { did: string; joined_at: number }
export function nextCandidate(members: Candidate[], tried: string[], gone: string): string | null {
  const pool = members.filter(m => m.did !== gone && !tried.includes(m.did))
  pool.sort((a, b) => a.joined_at - b.joined_at || (a.did < b.did ? -1 : a.did > b.did ? 1 : 0))
  return pool[0]?.did ?? null
}

export const parseTried = (s: string | null | undefined): string[] => { try { const v = JSON.parse(s ?? '[]'); return Array.isArray(v) ? v.filter(x => typeof x === 'string') : [] } catch { return [] } }
