import { describe, expect, it } from 'vitest'
import { compose, fitHomography, project, warpPixels } from './homography'
import type { Pt } from './homography'

const square: Pt[] = [
  [0, 0],
  [4, 0],
  [4, 4],
  [0, 4],
]
// A square of dots as a phone sees it from standing height: far edge shorter.
const leaning: Pt[] = [
  [310, 220],
  [705, 240],
  [860, 690],
  [140, 655],
]

const close = (a: Pt, b: Pt, digits = 6) => {
  expect(a[0]).toBeCloseTo(b[0], digits)
  expect(a[1]).toBeCloseTo(b[1], digits)
}

describe('laying the board over a photo', () => {
  it('takes each of four points exactly to its partner', () => {
    const h = fitHomography(square, leaning)!
    square.forEach((p, i) => close(project(h, p), leaning[i]))
  })

  it('is the identity when nothing moves', () => {
    const h = fitHomography(square, square)!
    close(project(h, [1.5, 2.25]), [1.5, 2.25])
  })

  it('handles a plain shift and stretch', () => {
    const h = fitHomography(
      square,
      square.map(([x, y]) => [10 + x * 3, 20 + y * 2]),
    )!
    close(project(h, [2, 2]), [16, 24])
  })

  it('keeps straight lines straight under a lean', () => {
    // Dots along one row of the grid must stay on one line in the photo.
    const h = fitHomography(square, leaning)!
    const row = [0, 1, 2, 3, 4].map((x) => project(h, [x, 2]))
    const [a, , , , e] = row
    for (const p of row) {
      const off = (e[0] - a[0]) * (p[1] - a[1]) - (e[1] - a[1]) * (p[0] - a[0])
      expect(Math.abs(off)).toBeLessThan(1e-6)
    }
    // And the far end of the row is more squeezed than the near end.
    const top = [0, 1].map((x) => project(h, [x, 0]))
    const bottom = [0, 1].map((x) => project(h, [x, 4]))
    expect(bottom[1][0] - bottom[0][0]).toBeGreaterThan(top[1][0] - top[0][0])
  })

  it('shares out small errors when there are many dots, as hands never put them quite in line', () => {
    const lean = fitHomography(square, leaning)!
    const board: Pt[] = []
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) board.push([x, y])
    // Each dot is off by up to four pixels, a different way each time.
    const seen = board.map((p, i): Pt => {
      const [x, y] = project(lean, p)
      return [x + 4 * Math.sin(i * 2.4), y + 4 * Math.cos(i * 1.7)]
    })
    const h = fitHomography(board, seen)!
    for (const p of board) {
      const [x, y] = project(lean, p)
      const [u, v] = project(h, p)
      expect(Math.hypot(x - u, y - v)).toBeLessThan(6)
    }
  })

  it('refuses points that do not pin a shape down', () => {
    const line: Pt[] = [
      [0, 0],
      [1, 1],
      [2, 2],
      [3, 3],
    ]
    expect(fitHomography(line, square)).toBeNull()
    expect(fitHomography(square.slice(0, 3), leaning.slice(0, 3))).toBeNull()
  })

  it('joins two moves into one, the second one first', () => {
    const lean = fitHomography(square, leaning)!
    const half = [0.5, 0, 3, 0, 0.5, 7, 0, 0, 1]
    const [x, y] = project(lean, [1, 3])
    close(project(compose(half, lean), [1, 3]), [x / 2 + 3, y / 2 + 7])
    // There and back again.
    close(project(compose(fitHomography(leaning, square)!, lean), [1, 3]), [1, 3])
  })
})

describe('redrawing a picture', () => {
  // A 4 by 4 picture whose red value is its column and green its row, times 10.
  const source = { width: 4, height: 4, data: new Uint8ClampedArray(64) }
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) source.data.set([x * 10, y * 10, 0, 255], (y * 4 + x) * 4)

  it('copies the picture when nothing moves', () => {
    const out = warpPixels(source, [1, 0, 0, 0, 1, 0, 0, 0, 1], 4, 4)
    expect([...out.data]).toEqual([...source.data])
  })

  it('blends between pixels and fills what falls outside', () => {
    // Each new pixel looks half a pixel to the right and half a pixel down.
    const out = warpPixels(source, [1, 0, 0.5, 0, 1, 0.5, 0, 0, 1], 4, 4, [9, 9, 9])
    expect([...out.data.slice(0, 4)]).toEqual([5, 5, 0, 255]) // halfway between columns 0 and 1
    const last = (3 * 4 + 3) * 4
    expect([...out.data.slice(last, last + 4)]).toEqual([9, 9, 9, 255]) // past the edge
  })
})
