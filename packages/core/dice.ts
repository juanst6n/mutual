export type Dice = () => number

export function cryptoDice(): Dice {
  const buf = new Uint8Array(1)
  return () => {
    for (;;) {
      crypto.getRandomValues(buf)
      if (buf[0]! < 252) return (buf[0]! % 6) + 1
    }
  }
}

export function seededRandom(seed: number): () => number {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function seededDice(seed: number): Dice {
  const r = seededRandom(seed)
  return () => Math.floor(r() * 6) + 1
}

export function sequenceDice(values: number[]): Dice {
  let i = 0
  return () => {
    if (i >= values.length) throw new Error('dice exhausted')
    return values[i++]!
  }
}
