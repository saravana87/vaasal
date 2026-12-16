// The kolam of the day: the same one for everybody, a new one each morning.

import { makeGrid } from './grid'
import type { Kolam } from './grid'
import { hashSeed, randomKolam, seededRng } from './solver'
import type { Sym } from './symmetry'

const LAYOUTS: Array<{ kind: 'diamond' | 'square'; size: number }> = [
  { kind: 'diamond', size: 5 },
  { kind: 'diamond', size: 7 },
  { kind: 'square', size: 4 },
  { kind: 'square', size: 5 },
  { kind: 'diamond', size: 9 },
  { kind: 'square', size: 6 },
]
const SYMMETRIES: Sym[] = ['full', 'quad', 'spin', 'full', 'spin']

/** The calendar date in India, where the day's kolam is drawn at dawn. */
export function indiaDate(now: Date = new Date()): string {
  const ist = new Date(now.getTime() + 5.5 * 60 * 60 * 1000)
  return ist.toISOString().slice(0, 10)
}

export function dailyKolam(date: string = indiaDate()): { kolam: Kolam; sym: Sym } {
  const rng = seededRng(hashSeed(`vaasal:${date}`))
  const layout = LAYOUTS[Math.floor(rng() * LAYOUTS.length)]
  const sym = SYMMETRIES[Math.floor(rng() * SYMMETRIES.length)]
  const grid = makeGrid(layout.kind, layout.size)
  return { kolam: randomKolam(grid, sym, rng), sym }
}
