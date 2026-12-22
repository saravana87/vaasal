import { describe, expect, it } from 'vitest'
import { decodeKolam, encodeKolam } from '../kolam/codec'
import { boardSize, hasDot, place } from '../kolam/grid'
import type { Kolam } from '../kolam/grid'
import { seededRng } from '../kolam/solver'
import { project } from './homography'
import type { Pixels, Pt } from './homography'
import { madeUpPhoto } from './madeUpPhoto'
import type { Scene } from './madeUpPhoto'
import { layFlat, seeKolam } from './photo'

const RED: Scene['floor'] = [140, 40, 28]
const CEMENT: Scene['floor'] = [110, 104, 98]
const WHITE: Scene['flour'] = [240, 240, 232]

/** The board seen by somebody standing in front of it: the far side is shorter, and it is turned a little. */
function standing(k: Kolam, width: number, height: number): Pt[] {
  const [across, down] = boardSize(k.grid)
  const s = (Math.min(width, height) * 0.78) / (Math.max(across, down) + 1)
  const at = (x: number, y: number): Pt => {
    const px = (x - across / 2) * s
    const py = (y - down / 2) * s * 0.88
    const depth = 1 - (0.12 * py) / (height / 2)
    return [width / 2 + (px * 0.997 - py * 0.07) / depth, height / 2 + (px * 0.07 + py * 0.997) / depth]
  }
  return [at(0, 0), at(across, 0), at(across, down), at(0, down)]
}

function photoOf(k: Kolam, scene: Partial<Scene> = {}): Pixels {
  const width = scene.width ?? 480
  const height = scene.height ?? 560
  return madeUpPhoto(k, { width, height, corners: standing(k, width, height), floor: CEMENT, flour: WHITE, shade: 0.25, grain: 20, wobble: 0.03, worn: 0.2, ...scene })
}

// A diamond, a square, six sides, and a diamond with four flowers in it.
const CODES = ['d7-_77_e_', 's5-9obq7vU', 'h7-ZA_AmhJekhnQhC5', 'd9-wM5zA6JdukUJAAk']

describe('a photo of a kolam', () => {
  for (const code of CODES) {
    it(`gives back ${code}, its dots and its line`, () => {
      const k = decodeKolam(code)!
      expect(encodeKolam(k)).toBe(code)
      const seen = seeKolam(photoOf(k, { floor: code.startsWith('s') ? RED : CEMENT }))
      expect(seen.grid && [seen.grid.kind, seen.grid.w]).toEqual([k.grid.kind, k.grid.w])
      expect(seen.line && encodeKolam(seen.line)).toBe(code)
      expect(seen.bare).toBe(false)
    })
  }

  it('knows where the dots are in the photo, also when it works on a smaller copy of it', () => {
    const k = decodeKolam('d5-vb0')!
    const photo = photoOf(k, { width: 1000, height: 1100, grain: 8, wobble: 0 })
    const { toPhoto } = seeKolam(photo)
    const corners = standing(k, 1000, 1100)
    const [across, down] = boardSize(k.grid)
    ;[
      [0, 0],
      [across, 0],
      [across, down],
      [0, down],
    ].forEach((p, i) => {
      const [x, y] = project(toPhoto!, p as Pt)
      expect(Math.hypot(x - corners[i][0], y - corners[i][1])).toBeLessThan(12)
    })
  })

  it('can be laid flat, so that it lies the same way as the board', () => {
    const k = decodeKolam('d5-vb0')!
    const photo = photoOf(k, { dotsOnly: true, grain: 0, shade: 0, wobble: 0 })
    const { grid, toPhoto } = seeKolam(photo)
    const flat = layFlat(photo, grid!, toPhoto!)
    const scale = flat.width / (boardSize(k.grid)[0] + 1.9)
    const at = (x: number, y: number) => flat.data[(Math.round((y + 0.95) * scale) * flat.width + Math.round((x + 0.95) * scale)) * 4]
    for (let y = 0; y < 5; y++) for (let x = 0; x < 5; x++) if (hasDot(k.grid, x, y)) expect(at(...place(k.grid, x, y)), `dot ${x},${y}`).toBeGreaterThan(200)
    expect(at(2.5, 2.5)).toBeLessThan(130)
  })
})

describe('a photo of dots alone', () => {
  for (const code of ['d7-_77_e_', 'h7-ZA_AmhJekhnQhC5']) {
    it(`gives the dots of ${code.split('-')[0]} and says that there is no line`, () => {
      const k = decodeKolam(code)!
      const seen = seeKolam(photoOf(k, { dotsOnly: true }))
      expect(seen.grid && [seen.grid.kind, seen.grid.w]).toEqual([k.grid.kind, k.grid.w])
      expect(seen.line).toBeNull()
      expect(seen.bare).toBe(true)
    })
  }
})

describe('a picture with no kolam', () => {
  const nothing = { grid: null, toPhoto: null, line: null, bare: false }
  const floor = (paint: (x: number, y: number) => number): Pixels => {
    const [width, height] = [480, 560]
    const data = new Uint8ClampedArray(width * height * 4).fill(255)
    for (let i = 0; i < width * height; i++) data.fill(paint(i % width, Math.floor(i / width)), i * 4, i * 4 + 3)
    return { data, width, height }
  }

  it('says so for a bare floor', () => {
    expect(seeKolam(floor(() => 120))).toEqual(nothing)
  })

  it('says so for a floor full of specks, though a few of them always lie in rows', () => {
    for (const seed of [1, 2, 3]) {
      const rng = seededRng(seed)
      const specks = Array.from({ length: 60 * seed }, () => [rng() * 480, rng() * 560, 2 + rng() * 5])
      expect(seeKolam(floor((x, y) => (specks.some(([sx, sy, r]) => Math.hypot(x - sx, y - sy) < r) ? 235 : 110 + rng() * 30))), `seed ${seed}`).toEqual(nothing)
    }
  })

  it('says so for floor tiles', () => {
    expect(seeKolam(floor((x, y) => (x % 80 < 4 || y % 80 < 4 ? 70 : 180)))).toEqual(nothing)
  })
})
