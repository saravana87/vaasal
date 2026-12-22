import { describe, expect, it } from 'vitest'
import { decodeKolam, encodeKolam } from './codec'
import { buildTrack } from './follow'
import { endOf, gapsDrawn, handCurves, handKolam, isCovered, startWalk, takeBack } from './freehand'
import type { HandLine } from './freehand'
import { emptyKolam, makeGrid } from './grid'
import type { Grid, Kolam, Pt } from './grid'
import { randomKolam, seededRng } from './solver'

/** The way a finger goes over each line of a kolam: never quite on it, and a little past the start at the end. */
function fingerWays(k: Kolam, shake: number, seed = 1): Pt[][] {
  const { points, loops } = buildTrack(k, 6)
  return loops.map(({ first, last }, n) => {
    const line = points.slice(first, last + 1)
    return [...line, ...line.slice(1, 6)].map(([x, y], i) => [x + shake * Math.sin(i * 0.55 + seed + n), y + shake * Math.cos(i * 0.43 + 2 * seed)])
  })
}

/** Puts the finger down, moves it and lifts it. */
function draw(g: Grid, lines: HandLine[], way: Pt[], carryOn = false): HandLine[] {
  const last = carryOn ? lines[lines.length - 1] : undefined
  const others = carryOn ? lines.slice(0, -1) : lines
  const walk = startWalk(g, gapsDrawn(g, lines), last)
  for (const p of way) {
    walk.to(p)
    const now = walk.now()
    if (now.closed) return [...others, { steps: now.steps, closed: true }]
  }
  const line = walk.end()
  return line ? [...others, line] : others
}

const drawAll = (k: Kolam, shake: number, seed = 1) => fingerWays(k, shake, seed).reduce<HandLine[]>((lines, way) => draw(k.grid, lines, way), [])

describe('drawing with a free hand', () => {
  it('turns a shaky line into the kolam it was meant to be', () => {
    for (let seed = 1; seed <= 12; seed++) {
      const grid = makeGrid((['diamond', 'square', 'hex'] as const)[seed % 3], 5)
      const k = randomKolam(grid, 'quad', seededRng(seed))
      const lines = drawAll(k, 0.12, seed)
      expect(encodeKolam(handKolam(grid, lines)), `seed ${seed}`).toBe(encodeKolam(k))
      expect(lines.every((l) => l.closed)).toBe(true)
      expect(isCovered(grid, lines)).toBe(true)
    }
  })

  it('takes a kolam of several lines, one after the other', () => {
    const k = emptyKolam(makeGrid('square', 2)) // four rings
    const [first, ...rest] = fingerWays(k, 0.05)
    const one = draw(k.grid, [], first)
    expect(one).toHaveLength(1)
    expect(one[0].closed).toBe(true)
    expect(isCovered(k.grid, one)).toBe(false)
    const all = rest.reduce((lines, way) => draw(k.grid, lines, way), one)
    expect(all).toHaveLength(4)
    expect(isCovered(k.grid, all)).toBe(true)
  })

  it('goes on from where the finger was lifted', () => {
    const k = decodeKolam('d7-_77_e_')!
    const [way] = fingerWays(k, 0.08)
    const cut = Math.floor(way.length / 3)
    let lines = draw(k.grid, [], way.slice(0, cut))
    expect(lines[0].closed).toBe(false)
    const end = endOf(handKolam(k.grid, lines), lines[0])
    expect(Math.hypot(end[0] - way[cut - 1][0], end[1] - way[cut - 1][1])).toBeLessThan(0.8)
    lines = draw(k.grid, lines, [end, ...way.slice(cut)], true)
    expect(lines).toHaveLength(1)
    expect(lines[0].closed).toBe(true)
    // What this line went through is as in the kolam.
    gapsDrawn(k.grid, lines).forEach((v, e) => v >= 0 && expect(v, `gap ${e}`).toBe(k.cross[e]))
  })

  it('draws the neat line behind the finger as one unbroken curve', () => {
    const k = decodeKolam('h7-ZA_AmhJekhnQhC5')!
    const lines = drawAll(k, 0.1)
    for (const line of lines) {
      const curves = handCurves(handKolam(k.grid, lines), line.steps)
      curves.forEach(([from], i) => {
        const before = curves[(i + curves.length - 1) % curves.length][3]
        expect(Math.hypot(from[0] - before[0], from[1] - before[1])).toBeLessThan(1e-6)
      })
    }
  })

  it('takes no notice of a tap', () => {
    expect(draw(makeGrid('square', 4), [], [[1.5, 1]])).toEqual([])
  })
})

describe('undo', () => {
  it('goes back to the crossing before, again and again, until nothing is left', () => {
    const k = decodeKolam('d5-vb0')!
    let lines = drawAll(k, 0.05)
    const lengths = [lines[0].steps.length]
    for (let i = 0; i < 60 && lines.length; i++) {
      lines = takeBack(lines)
      if (lines.length) {
        expect(lines[0].closed).toBe(false)
        lengths.push(lines[0].steps.length)
      }
    }
    expect(lines).toEqual([])
    expect(lengths.every((n, i) => i < 2 || n < lengths[i - 1])).toBe(true)
    expect(takeBack([])).toEqual([])
  })
})
