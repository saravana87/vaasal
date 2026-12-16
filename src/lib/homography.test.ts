import { describe, expect, it } from 'vitest'
import { homography, isProperQuad, project, warpPixels } from './homography'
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

describe('homography', () => {
  it('takes each of the four points exactly to its partner', () => {
    const h = homography(square, leaning)!
    expect(h).not.toBeNull()
    square.forEach((p, i) => close(project(h, p), leaning[i]))
  })

  it('is the identity when nothing moves', () => {
    const h = homography(square, square)!
    close(project(h, [1.5, 2.25]), [1.5, 2.25])
    close(project(h, [3, 0.5]), [3, 0.5])
  })

  it('handles a plain shift and stretch', () => {
    const to: Pt[] = square.map(([x, y]) => [10 + x * 3, 20 + y * 2])
    const h = homography(square, to)!
    close(project(h, [2, 2]), [16, 24])
  })

  it('keeps straight lines straight under a lean', () => {
    // Dots along one row of the grid must stay on one line in the photo.
    const h = homography(square, leaning)!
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

  it('undoes itself: there and back again', () => {
    const there = homography(square, leaning)!
    const back = homography(leaning, square)!
    close(project(back, project(there, [1, 3])), [1, 3])
  })

  it('refuses points that do not pin a shape down', () => {
    expect(
      homography(square, [
        [0, 0],
        [1, 1],
        [2, 2],
        [3, 3],
      ]),
    ).toBeNull()
    expect(homography(square.slice(0, 3), leaning.slice(0, 3))).toBeNull()
  })
})

describe('marker order', () => {
  it('accepts markers that go once around', () => {
    expect(isProperQuad(square)).toBe(true)
    expect(isProperQuad(leaning)).toBe(true)
    expect(isProperQuad([...square].reverse())).toBe(true)
  })

  it('rejects crossed, dented and flat shapes', () => {
    expect(isProperQuad([square[0], square[2], square[1], square[3]])).toBe(false) // crossed
    expect(isProperQuad([[0, 0], [4, 0], [1, 1], [0, 4]])).toBe(false) // dented
    expect(isProperQuad([[0, 0], [2, 0], [4, 0], [0, 4]])).toBe(false) // three on a line
  })
})

describe('redrawing a picture', () => {
  // A 4 by 4 picture whose red value is its column and green its row, times 10.
  const source = { width: 4, height: 4, data: new Uint8ClampedArray(64) }
  for (let y = 0; y < 4; y++)
    for (let x = 0; x < 4; x++) source.data.set([x * 10, y * 10, 0, 255], (y * 4 + x) * 4)

  it('copies the picture when nothing moves', () => {
    const out = warpPixels(source, homography(square, square)!, 4, 4)
    expect([...out.data]).toEqual([...source.data])
  })

  it('blends between pixels and fills what falls outside', () => {
    // Each new pixel looks half a pixel to the right and half a pixel down.
    const shift = homography(square, square.map(([x, y]) => [x + 0.5, y + 0.5] as Pt))!
    const out = warpPixels(source, shift, 4, 4, [9, 9, 9])
    expect([...out.data.slice(0, 4)]).toEqual([5, 5, 0, 255]) // halfway between columns 0 and 1
    const last = (3 * 4 + 3) * 4
    expect([...out.data.slice(last, last + 4)]).toEqual([9, 9, 9, 255]) // past the edge
  })
})
