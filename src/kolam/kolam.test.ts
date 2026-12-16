import { describe, expect, it } from 'vitest'
import { decodeKolam, encodeKolam, isWellFormed } from './codec'
import { dailyKolam, indiaDate } from './daily'
import { loopCount, traceLoops } from './engine'
import { kolamShape } from './geometry'
import { dotCount, emptyKolam, hEdge, makeGrid, validEdges } from './grid'
import type { Kolam } from './grid'
import { makeOneStroke, orbits, randomKolam, seededRng } from './solver'
import { SYMS, orbit } from './symmetry'

function allCrossings(k: Kolam): Kolam {
  for (const e of validEdges(k.grid)) k.cross[e] = 1
  return k
}

const gcd = (a: number, b: number): number => (b === 0 ? a : gcd(b, a % b))

describe('tracing the line', () => {
  it('draws one small loop around a single dot', () => {
    expect(loopCount(emptyKolam(makeGrid('square', 1)))).toBe(1)
  })

  it('draws a loop per dot when nothing crosses', () => {
    expect(loopCount(emptyKolam(makeGrid('square', 4)))).toBe(16)
    expect(loopCount(emptyKolam(makeGrid('diamond', 5)))).toBe(13)
  })

  it('joins two dots into a figure of eight with one crossing', () => {
    const k = emptyKolam(makeGrid('rect', 2, 1))
    expect(loopCount(k)).toBe(2)
    k.cross[hEdge(k.grid, 0, 0)] = 1
    expect(loopCount(k)).toBe(1)
  })

  // A known result for mirror curves: an m by n block with every gap crossed
  // falls into gcd(m, n) separate loops.
  it('matches the gcd rule for fully crossed rectangles', () => {
    for (let w = 1; w <= 8; w++)
      for (let h = 1; h <= 8; h++)
        expect(loopCount(allCrossings(emptyKolam(makeGrid('rect', w, h)))), `${w}x${h}`).toBe(gcd(w, h))
  })

  it('uses every arc exactly once', () => {
    const k = randomKolam(makeGrid('diamond', 7), 'quad', seededRng(7))
    const steps = traceLoops(k).flat()
    expect(steps.length).toBe(dotCount(k.grid) * 4)
    expect(new Set(steps.map((s) => `${s.x},${s.y},${s.corner}`)).size).toBe(steps.length)
  })

  it('changes the loop count by exactly one when a single gap changes', () => {
    const k = randomKolam(makeGrid('square', 6), 'none', seededRng(3), 0.5)
    for (const e of validEdges(k.grid)) {
      const before = loopCount(k)
      k.cross[e] ^= 1
      expect(Math.abs(loopCount(k) - before)).toBeLessThanOrEqual(1)
      k.cross[e] ^= 1
    }
  })
})

describe('mending into one line', () => {
  it('always ends with a single loop', () => {
    for (let seed = 1; seed <= 40; seed++) {
      const rng = seededRng(seed)
      const kind = seed % 2 ? 'diamond' : 'square'
      const size = kind === 'diamond' ? 3 + 2 * (seed % 4) : 2 + (seed % 6)
      const sym = SYMS[seed % SYMS.length]
      const k = randomKolam(makeGrid(kind, size), sym, rng)
      expect(loopCount(k), `seed ${seed}`).toBe(1)
    }
  })

  it('reports which gaps it changed', () => {
    const start = emptyKolam(makeGrid('square', 3))
    const { kolam, changed } = makeOneStroke(start, 'none', seededRng(1))
    expect(loopCount(kolam)).toBe(1)
    expect(changed.length).toBe(8) // nine loops need eight joins
    for (const e of changed) expect(kolam.cross[e]).toBe(1)
  })

  it('leaves a one-line kolam alone', () => {
    const k = randomKolam(makeGrid('diamond', 5), 'full', seededRng(11))
    expect(makeOneStroke(k, 'full').changed).toEqual([])
  })
})

describe('symmetry', () => {
  it('groups every gap exactly once', () => {
    for (const sym of SYMS) {
      const g = makeGrid('diamond', 7)
      const all = orbits(g, sym).flat()
      expect(all.length).toBe(validEdges(g).length)
      expect(new Set(all).size).toBe(all.length)
    }
  })

  it('gives the same group whichever member you tap', () => {
    const g = makeGrid('square', 5)
    for (const sym of SYMS)
      for (const e of validEdges(g)) for (const other of orbit(g, e, sym)) expect(orbit(g, other, sym)).toEqual(orbit(g, e, sym))
  })

  it('falls back to mirrors on a grid that cannot take a quarter turn', () => {
    const g = makeGrid('rect', 5, 3)
    expect(orbit(g, 0, 'full')).toEqual(orbit(g, 0, 'quad'))
  })
})

describe('codes for links', () => {
  it('round-trips every shape', () => {
    const grids = [makeGrid('square', 1), makeGrid('square', 6), makeGrid('diamond', 9), makeGrid('rect', 7, 3), makeGrid('square', 15)]
    grids.forEach((g, i) => {
      const k = randomKolam(g, 'none', seededRng(i + 1), 0.5)
      const code = encodeKolam(k)
      expect(code).toMatch(/^[sdr][0-9x]+-[A-Za-z0-9_-]*$/)
      const back = decodeKolam(code)
      expect(back).not.toBeNull()
      expect(encodeKolam(back!)).toBe(code)
      expect([...back!.cross]).toEqual([...k.cross])
      expect(isWellFormed(back!)).toBe(true)
    })
  })

  it('rejects anything malformed', () => {
    for (const bad of ['', 'x', 's3', 's3-', 's0-', 's99-AAAA', 'd4-AAAA', 's3-!!', 's3-AAAAAAAA', 'r3-AA', '../etc', 's2-_'])
      expect(decodeKolam(bad), bad).toBeNull()
  })
})

describe('kolam of the day', () => {
  it('is the same for everyone on the same day and is one line', () => {
    const a = dailyKolam('2026-12-16')
    const b = dailyKolam('2026-12-16')
    expect(encodeKolam(a.kolam)).toBe(encodeKolam(b.kolam))
    expect(loopCount(a.kolam)).toBe(1)
  })

  it('changes from day to day', () => {
    const codes = new Set<string>()
    for (let d = 1; d <= 28; d++) codes.add(encodeKolam(dailyKolam(`2027-01-${String(d).padStart(2, '0')}`).kolam))
    expect(codes.size).toBeGreaterThan(20)
  })

  it('uses the date in India', () => {
    expect(indiaDate(new Date('2026-12-16T19:00:00Z'))).toBe('2026-12-17')
    expect(indiaDate(new Date('2026-12-16T12:00:00Z'))).toBe('2026-12-16')
  })
})

describe('drawing', () => {
  it('makes one closed path per loop inside the picture', () => {
    const k = randomKolam(makeGrid('diamond', 5), 'full', seededRng(5))
    const shape = kolamShape(k)
    expect(shape.paths.length).toBe(1)
    expect(shape.paths[0].startsWith('M')).toBe(true)
    expect(shape.paths[0].endsWith('Z')).toBe(true)
    expect(shape.dots.length).toBe(13)
    const numbers = shape.paths[0].match(/-?\d+(\.\d+)?/g)!.map(Number)
    for (const n of numbers) {
      expect(n).toBeGreaterThanOrEqual(-0.5)
      expect(n).toBeLessThanOrEqual(4.5)
    }
  })
})
