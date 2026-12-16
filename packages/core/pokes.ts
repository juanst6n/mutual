export const POKE_PIN_MS = 3 * 24 * 3600 * 1000

export interface PokeRow { did: string; crushMutual?: boolean; pokeOut?: number; pokeIn?: number; pokeFresh?: boolean }

const last = (m: PokeRow) => Math.max(m.pokeOut || 0, m.pokeIn || 0)

export function arrange<T extends PokeRow>(list: readonly T[], now: number): T[] {
  const crush = list.filter(m => m.crushMutual)
  const pokes = list.filter(m => !m.crushMutual && now - last(m) < POKE_PIN_MS && last(m) > 0).sort((a, b) => +!!b.pokeFresh - +!!a.pokeFresh || last(b) - last(a))
  const rest = list.filter(m => !m.crushMutual && !(now - last(m) < POKE_PIN_MS && last(m) > 0))
  return [...crush, ...pokes, ...rest]
}
