export const POKE_PIN_MS = 24 * 3600 * 1000

export interface PokeRow { did: string; crushMutual?: boolean; pokeOut?: number; pokeIn?: number; pokeFresh?: boolean }

const last = (m: PokeRow) => Math.max(m.pokeOut || 0, m.pokeIn || 0)

export function arrange<T extends PokeRow>(list: readonly T[], now: number, since = 0): T[] {
  const pinned = (m: PokeRow) => last(m) > since && now - last(m) < POKE_PIN_MS
  const crush = list.filter(m => m.crushMutual)
  const pokes = list.filter(m => !m.crushMutual && last(m) > 0 && pinned(m)).sort((a, b) => +!!b.pokeFresh - +!!a.pokeFresh || last(b) - last(a))
  const rest = list.filter(m => !m.crushMutual && !(last(m) > 0 && pinned(m)))
  return [...crush, ...pokes, ...rest]
}
