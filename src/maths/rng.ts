/* Seeded pseudo-random numbers for the maths engine.

   Generators never call Math.random: every choice comes from an Rng built
   from the question's seed, so the same inputs always give the same
   question. mulberry32 is small, fast and well distributed for this use. */

export interface Rng {
  /** A float in [0, 1). */
  next(): number
  /** An integer from lo to hi inclusive. */
  int(lo: number, hi: number): number
  /** A non-zero integer from lo to hi inclusive. */
  nz(lo: number, hi: number): number
  pick<T>(items: readonly T[]): T
  shuffle<T>(items: readonly T[]): T[]
  bool(): boolean
}

/** FNV-1a hash of the parts, as an unsigned 32-bit integer. */
export function hashSeed(...parts: (string | number)[]): number {
  let h = 0x811c9dc5
  const s = parts.join('|')
  for (let i = 0; i < s.length; i++) {
    h ^= s.charCodeAt(i)
    h = Math.imul(h, 0x01000193)
  }
  return h >>> 0
}

export function makeRng(seed: number): Rng {
  let state = seed >>> 0
  const next = (): number => {
    state = (state + 0x6d2b79f5) >>> 0
    let t = state
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
  const int = (lo: number, hi: number): number => lo + Math.floor(next() * (hi - lo + 1))
  return {
    next,
    int,
    nz(lo, hi) {
      for (;;) {
        const v = int(lo, hi)
        if (v !== 0) return v
      }
    },
    pick(items) {
      return items[int(0, items.length - 1)]
    },
    shuffle(items) {
      const out = items.slice()
      for (let i = out.length - 1; i > 0; i--) {
        const j = int(0, i)
        const t = out[i]
        out[i] = out[j]
        out[j] = t
      }
      return out
    },
    bool() {
      return next() < 0.5
    },
  }
}
