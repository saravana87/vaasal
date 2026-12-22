// Straightening a photo taken at an angle.
//
// A doorstep kolam is photographed standing up, so its square of dots looks
// like a leaning four-sided shape. Four dots and their places on the board are
// enough to work out the one transform (a homography) that lays the board over
// the photo. With more dots the answer is steadier.

export type Pt = [number, number]

/** A 3 by 3 matrix in row order. The last entry is always 1. */
export type Matrix = number[]

/** Solves a square set of equations, each row ending in its right hand side. Null when there is no one answer. */
function solve(a: number[][]): number[] | null {
  const size = a.length
  for (let col = 0; col < size; col++) {
    let pivot = col
    for (let row = col + 1; row < size; row++) if (Math.abs(a[row][col]) > Math.abs(a[pivot][col])) pivot = row
    if (Math.abs(a[pivot][col]) < 1e-9) return null
    ;[a[col], a[pivot]] = [a[pivot], a[col]]
    for (let row = 0; row < size; row++) {
      if (row === col) continue
      const factor = a[row][col] / a[col][col]
      if (factor === 0) continue
      for (let k = col; k <= size; k++) a[row][k] -= factor * a[col][k]
    }
  }
  const x = a.map((row, i) => row[size] / row[i])
  return x.every(Number.isFinite) ? x : null
}

/** Two transforms one after the other: first `n`, then `m`. */
export function compose(m: Matrix, n: Matrix): Matrix {
  const out: number[] = []
  for (let row = 0; row < 3; row++) {
    for (let col = 0; col < 3; col++) out.push(m[row * 3] * n[col] + m[row * 3 + 1] * n[col + 3] + m[row * 3 + 2] * n[col + 6])
  }
  return out.map((v) => v / out[8])
}

/** Moves points so that they lie around zero, about one apart. The sums stay accurate that way. */
function settle(points: Pt[]): { points: Pt[]; to: Matrix; back: Matrix } {
  const n = points.length
  const cx = points.reduce((s, p) => s + p[0], 0) / n
  const cy = points.reduce((s, p) => s + p[1], 0) / n
  const size = Math.sqrt(points.reduce((s, p) => s + (p[0] - cx) ** 2 + (p[1] - cy) ** 2, 0) / n) || 1
  return {
    points: points.map(([x, y]) => [(x - cx) / size, (y - cy) / size]),
    to: [1 / size, 0, -cx / size, 0, 1 / size, -cy / size, 0, 0, 1],
    back: [size, 0, cx, 0, size, cy, 0, 0, 1],
  }
}

/**
 * The transform that takes the `from` points as near as it can to the `to`
 * points. Four pairs or more; dots placed by hand are never quite in line, so
 * with more than four the small errors are shared out. Null when the points do
 * not pin one down, for example when they all lie on a line.
 */
export function fitHomography(from: Pt[], to: Pt[]): Matrix | null {
  if (from.length < 4 || from.length !== to.length) return null
  const f = settle(from)
  const t = settle(to)
  const sums = Array.from({ length: 8 }, () => new Array<number>(9).fill(0))
  const add = (row: number[]) => {
    for (let i = 0; i < 8; i++) for (let j = 0; j < 9; j++) sums[i][j] += row[i] * row[j]
  }
  for (let i = 0; i < from.length; i++) {
    const [x, y] = f.points[i]
    const [u, v] = t.points[i]
    add([x, y, 1, 0, 0, 0, -u * x, -u * y, u])
    add([0, 0, 0, x, y, 1, -v * x, -v * y, v])
  }
  // A slight pull towards "seen from straight above", so that a handful of
  // uneven dots is not taken for a steep slant.
  if (from.length > 4) for (const i of [6, 7]) sums[i][i] += 0.004 * from.length
  const h = solve(sums)
  return h && compose(t.back, compose([...h, 1], f.to))
}

/** Where a point lands under a transform. */
export function project(h: Matrix, [x, y]: Pt): Pt {
  const w = h[6] * x + h[7] * y + h[8]
  return [(h[0] * x + h[1] * y + h[2]) / w, (h[3] * x + h[4] * y + h[5]) / w]
}

export interface Pixels {
  data: Uint8ClampedArray
  width: number
  height: number
}

/**
 * Redraws a picture through a transform. `outToSource` says, for each pixel of
 * the new picture, where in the old one its colour comes from. Pixels that
 * fall outside the old picture take the `fill` colour.
 */
export function warpPixels(
  source: Pixels,
  outToSource: Matrix,
  width: number,
  height: number,
  fill: [number, number, number] = [0, 0, 0],
): Pixels {
  const out = new Uint8ClampedArray(width * height * 4)
  const { data, width: sw, height: sh } = source
  const h = outToSource
  for (let y = 0; y < height; y++) {
    for (let x = 0; x < width; x++) {
      const w = h[6] * x + h[7] * y + h[8]
      const sx = (h[0] * x + h[1] * y + h[2]) / w
      const sy = (h[3] * x + h[4] * y + h[5]) / w
      const o = (y * width + x) * 4
      out[o + 3] = 255
      if (!(sx >= 0 && sy >= 0 && sx <= sw - 1 && sy <= sh - 1)) {
        out[o] = fill[0]
        out[o + 1] = fill[1]
        out[o + 2] = fill[2]
        continue
      }
      // Blend the four nearest pixels so the result is not blocky.
      const x0 = Math.floor(sx)
      const y0 = Math.floor(sy)
      const x1 = Math.min(x0 + 1, sw - 1)
      const y1 = Math.min(y0 + 1, sh - 1)
      const fx = sx - x0
      const fy = sy - y0
      const i00 = (y0 * sw + x0) * 4
      const i10 = (y0 * sw + x1) * 4
      const i01 = (y1 * sw + x0) * 4
      const i11 = (y1 * sw + x1) * 4
      for (let c = 0; c < 3; c++) {
        const top = data[i00 + c] * (1 - fx) + data[i10 + c] * fx
        const bottom = data[i01 + c] * (1 - fx) + data[i11 + c] * fx
        out[o + c] = top * (1 - fy) + bottom * fy
      }
    }
  }
  return { data: out, width, height }
}
