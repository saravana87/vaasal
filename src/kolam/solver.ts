// Making a kolam, and mending one into a single unbroken line.

import { cloneKolam, emptyKolam, validEdges } from './grid'
import type { Grid, Kolam } from './grid'
import { loopCount } from './engine'
import { orbit } from './symmetry'
import type { Sym } from './symmetry'

export type Rng = () => number

/** Small seeded generator (mulberry32), so the same seed gives the same kolam. */
export function seededRng(seed: number): Rng {
  let a = seed >>> 0
  return () => {
    a = (a + 0x6d2b79f5) >>> 0
    let t = a
    t = Math.imul(t ^ (t >>> 15), t | 1)
    t ^= t + Math.imul(t ^ (t >>> 7), t | 61)
    return ((t ^ (t >>> 14)) >>> 0) / 4294967296
  }
}

export function hashSeed(text: string): number {
  let h = 2166136261
  for (let i = 0; i < text.length; i++) {
    h ^= text.charCodeAt(i)
    h = Math.imul(h, 16777619)
  }
  return h >>> 0
}

/** The distinct groups of gaps that change together under a symmetry. */
export function orbits(g: Grid, sym: Sym): number[][] {
  const seen = new Set<number>()
  const out: number[][] = []
  for (const e of validEdges(g)) {
    if (seen.has(e)) continue
    const o = orbit(g, e, sym)
    o.forEach((x) => seen.add(x))
    out.push(o)
  }
  return out
}

function flip(k: Kolam, edges: number[]) {
  for (const e of edges) k.cross[e] ^= 1
}

function shuffled<T>(items: T[], rng: Rng): T[] {
  const a = items.slice()
  for (let i = a.length - 1; i > 0; i--) {
    const j = Math.floor(rng() * (i + 1))
    ;[a[i], a[j]] = [a[j], a[i]]
  }
  return a
}

export interface Mended {
  kolam: Kolam
  /** Gaps that were changed. */
  changed: number[]
  /** False when the last few changes had to break the symmetry. */
  keptSymmetry: boolean
}

/**
 * Changes as few gaps as it can find to join every loop into one line.
 *
 * First it only tries changes that keep the symmetry. If the symmetric moves
 * run out it changes single gaps: wherever two different loops pass the same
 * gap, changing that gap always joins them, so this always ends in one line.
 */
export function makeOneStroke(input: Kolam, sym: Sym, rng: Rng = Math.random): Mended {
  const k = cloneKolam(input)
  const changed = new Set<number>()
  let keptSymmetry = true
  let count = loopCount(k)

  const tryGroups = (groups: number[][]): boolean => {
    let best: number[] | null = null
    let bestCount = count
    for (const group of shuffled(groups, rng)) {
      flip(k, group)
      const c = loopCount(k)
      flip(k, group)
      if (c < bestCount) {
        best = group
        bestCount = c
        if (c === 1) break
      }
    }
    if (!best) return false
    flip(k, best)
    for (const e of best) {
      if (changed.has(e)) changed.delete(e)
      else changed.add(e)
    }
    count = bestCount
    return true
  }

  const symmetric = orbits(k.grid, sym)
  const single = validEdges(k.grid).map((e) => [e])
  while (count > 1) {
    if (tryGroups(symmetric)) continue
    if (!tryGroups(single)) break
    keptSymmetry = false
  }
  return { kolam: k, changed: [...changed].sort((a, b) => a - b), keptSymmetry }
}

/**
 * A random symmetric pattern, mended into one line.
 *
 * Mending sometimes has to break the symmetry, so this tries a number of
 * starting patterns and keeps the first whose single line is still symmetric.
 * Some grids have no such pattern; then the first attempt is returned.
 */
export function randomKolam(grid: Grid, sym: Sym, rng: Rng = Math.random, density = 0.62): Kolam {
  const groups = orbits(grid, sym)
  let fallback: Kolam | null = null
  for (let attempt = 0; attempt < 40; attempt++) {
    const k = emptyKolam(grid)
    const d = density + (rng() - 0.5) * 0.3
    for (const group of groups) if (rng() < d) flip(k, group)
    const mended = makeOneStroke(k, sym, rng)
    if (mended.keptSymmetry) return mended.kolam
    fallback ??= mended.kolam
  }
  return fallback!
}
