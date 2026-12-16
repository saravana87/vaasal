// Starter patterns for the gallery.
//
// These are made by the generator from fixed seeds, so they are the same for
// everyone and each is one unbroken line. They are labelled as generated:
// kolams from real doorsteps are kept separately.

import { encodeKolam } from '../kolam/codec'
import { makeGrid } from '../kolam/grid'
import type { ShapeKind } from '../kolam/grid'
import { randomKolam, seededRng } from '../kolam/solver'
import type { Sym } from '../kolam/symmetry'

interface Recipe {
  kind: ShapeKind
  size: number
  sym: Sym
  seed: number
}

const RECIPES: Recipe[] = [
  { kind: 'diamond', size: 3, sym: 'full', seed: 2 },
  { kind: 'square', size: 3, sym: 'spin', seed: 5 },
  { kind: 'diamond', size: 5, sym: 'full', seed: 11 },
  { kind: 'square', size: 4, sym: 'spin', seed: 4 },
  { kind: 'diamond', size: 5, sym: 'spin', seed: 23 },
  { kind: 'square', size: 5, sym: 'full', seed: 8 },
  { kind: 'diamond', size: 7, sym: 'full', seed: 31 },
  { kind: 'square', size: 6, sym: 'quad', seed: 14 },
  { kind: 'diamond', size: 7, sym: 'spin', seed: 9 },
  { kind: 'square', size: 7, sym: 'full', seed: 3 },
  { kind: 'diamond', size: 9, sym: 'full', seed: 17 },
  { kind: 'diamond', size: 9, sym: 'quad', seed: 6 },
]

export interface Starter {
  code: string
  sym: Sym
}

let cache: Starter[] | null = null

export function starters(): Starter[] {
  if (!cache)
    cache = RECIPES.map((r) => ({
      code: encodeKolam(randomKolam(makeGrid(r.kind, r.size), r.sym, seededRng(r.seed))),
      sym: r.sym,
    }))
  return cache
}
