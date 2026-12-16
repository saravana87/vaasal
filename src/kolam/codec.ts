// A kolam as a short piece of text, so it can live in a link.
//
// Format: <shape><size>-<bits>
//   shape  s = square, d = diamond (1-3-5-3-1), r = rectangle (r6x4)
//   bits   one bit per gap between dots, base64url, no dots or slashes
// Example: d5-pUqU

import { MAX_SIZE, edgeSlots, edgeValid, emptyKolam, makeGrid, validEdges } from './grid'
import type { Grid, Kolam } from './grid'

const ALPHABET = 'ABCDEFGHIJKLMNOPQRSTUVWXYZabcdefghijklmnopqrstuvwxyz0123456789-_'

function shapeToken(g: Grid): string {
  if (g.kind === 'square') return `s${g.w}`
  if (g.kind === 'diamond') return `d${g.w}`
  return `r${g.w}x${g.h}`
}

export function encodeKolam(k: Kolam): string {
  const edges = validEdges(k.grid)
  let out = ''
  for (let i = 0; i < edges.length; i += 6) {
    let v = 0
    for (let b = 0; b < 6; b++) {
      const e = edges[i + b]
      if (e !== undefined && k.cross[e]) v |= 1 << (5 - b)
    }
    out += ALPHABET[v]
  }
  return `${shapeToken(k.grid)}-${out}`
}

function parseGrid(token: string): Grid | null {
  const m = /^([sdr])(\d{1,2})(?:x(\d{1,2}))?$/.exec(token)
  if (!m) return null
  const w = Number(m[2])
  const h = m[3] ? Number(m[3]) : w
  if (w < 1 || h < 1 || w > MAX_SIZE || h > MAX_SIZE) return null
  if (m[1] === 's' && !m[3]) return makeGrid('square', w)
  if (m[1] === 'd' && !m[3] && w % 2 === 1) return makeGrid('diamond', w)
  if (m[1] === 'r' && m[3]) return makeGrid('rect', w, h)
  return null
}

/** Reads a code back into a kolam. Returns null for anything malformed. */
export function decodeKolam(code: string): Kolam | null {
  const dash = code.indexOf('-')
  if (dash < 0) return null
  const grid = parseGrid(code.slice(0, dash))
  if (!grid) return null
  const body = code.slice(dash + 1)
  const edges = validEdges(grid)
  if (body.length !== Math.ceil(edges.length / 6)) return null
  const k = emptyKolam(grid)
  for (let i = 0; i < body.length; i++) {
    const v = ALPHABET.indexOf(body[i])
    if (v < 0) return null
    for (let b = 0; b < 6; b++) {
      const e = edges[i * 6 + b]
      if (v & (1 << (5 - b))) {
        if (e === undefined) return null // stray bits past the last gap
        k.cross[e] = 1
      }
    }
  }
  return k
}

/** Guards against a kolam whose crossings sit on gaps that do not exist. */
export function isWellFormed(k: Kolam): boolean {
  if (k.cross.length !== edgeSlots(k.grid)) return false
  for (let e = 0; e < k.cross.length; e++) if (k.cross[e] && !edgeValid(k.grid, e)) return false
  return true
}
