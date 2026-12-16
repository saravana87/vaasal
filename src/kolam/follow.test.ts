import { describe, expect, it } from 'vitest'
import { decodeKolam } from './codec'
import { traceLoops } from './engine'
import { advance, buildTrack, isDone, liftToNext, loopAt, stepBack, stepForward } from './follow'
import type { Pt } from './follow'
import { dotCount, emptyKolam, makeGrid } from './grid'

const oneLine = decodeKolam('s7-_c_T_eeu__7f_d')! // 49 dots, a single line
const dotsOnly = emptyKolam(makeGrid('square', 2)) // four separate rings

describe('the track of a kolam', () => {
  it('has every move of every loop, each loop closed', () => {
    for (const k of [oneLine, dotsOnly, decodeKolam('d5-vb0')!]) {
      const track = buildTrack(k, 12)
      const loops = traceLoops(k)
      expect(track.loops).toHaveLength(loops.length)
      // Four moves per dot, twelve points per move, plus one closing point per loop.
      expect(track.points).toHaveLength(dotCount(k.grid) * 4 * 12 + loops.length)
      for (const { first, last } of track.loops) {
        expect(track.points[last][0]).toBeCloseTo(track.points[first][0], 9)
        expect(track.points[last][1]).toBeCloseTo(track.points[first][1], 9)
      }
    }
  })

  it('has no jumps inside a loop, and counts no length for the lift between loops', () => {
    const track = buildTrack(dotsOnly, 12)
    for (const { first, last } of track.loops) {
      for (let i = first + 1; i <= last; i++) {
        const step = Math.hypot(track.points[i][0] - track.points[i - 1][0], track.points[i][1] - track.points[i - 1][1])
        expect(step).toBeLessThan(0.08)
        expect(track.drawn[i] - track.drawn[i - 1]).toBeCloseTo(step, 9)
      }
    }
    expect(track.drawn[track.loops[1].first]).toBe(track.drawn[track.loops[0].last])
    // Four rings of radius 0.39 around four dots.
    expect(track.total).toBeGreaterThan(4 * 2 * Math.PI * 0.39 * 0.995)
    expect(track.total).toBeLessThan(4 * 2 * Math.PI * 0.39 * 1.005)
  })
})

describe('following with a finger', () => {
  const track = buildTrack(oneLine, 12)
  const { last } = track.loops[0]

  it('a finger that stays on the line draws the whole kolam', () => {
    let at = 0
    for (let i = 1; i <= last; i += 3) at = advance(track, at, track.points[i])
    at = advance(track, at, track.points[last])
    expect(at).toBe(last)
    expect(isDone(track, at)).toBe(true)
  })

  it('a finger a little off the line still counts', () => {
    const p = track.points[6]
    expect(advance(track, 0, [p[0] + 0.2, p[1] - 0.2])).toBeGreaterThanOrEqual(6)
  })

  it('a finger somewhere else on the board does nothing', () => {
    expect(advance(track, 0, [track.points[0][0] + 3, track.points[0][1] + 3])).toBe(0)
  })

  it('cannot skip ahead to a later part of the line', () => {
    // Every crossing is passed twice. Find a spot where the line comes back
    // across itself much later, and put the finger on that later point.
    let here = -1
    let later = -1
    for (let a = 0; a < last - 60 && later < 0; a++) {
      for (let b = a + 60; b < last; b++) {
        if (Math.hypot(track.points[b][0] - track.points[a][0], track.points[b][1] - track.points[a][1]) < 0.05) {
          here = a
          later = b
          break
        }
      }
    }
    expect(later).toBeGreaterThan(here + 59)
    const after = advance(track, here, track.points[later])
    expect(after).toBeLessThan(here + 16) // at most the short look-ahead, never the jump
  })

  it('never goes backwards', () => {
    expect(advance(track, 100, track.points[90])).toBeGreaterThanOrEqual(100)
  })
})

describe('more than one loop', () => {
  const track = buildTrack(dotsOnly, 12)

  it('stops at the end of a loop, then lifts to the next', () => {
    const a = track.loops[0]
    let at = a.first
    for (let i = a.first + 1; i <= a.last + 5; i++) at = advance(track, at, track.points[Math.min(i, track.points.length - 1)])
    expect(at).toBe(a.last)
    expect(isDone(track, at)).toBe(false)
    expect(liftToNext(track, at)).toBe(track.loops[1].first)
    expect(liftToNext(track, a.first + 3)).toBe(a.first + 3)
    expect(loopAt(track, track.loops[1].first)).toBe(1)
  })

  it('is done only after the last loop', () => {
    const end = track.loops[3].last
    expect(isDone(track, end - 1)).toBe(false)
    expect(isDone(track, end)).toBe(true)
    expect(liftToNext(track, end)).toBe(end)
  })
})

describe('one move at a time', () => {
  const track = buildTrack(dotsOnly, 12)
  const [a, b] = track.loops

  it('steps forward a whole move, and across to the next loop', () => {
    expect(stepForward(track, a.first)).toBe(a.first + 12)
    expect(stepForward(track, a.first + 5)).toBe(a.first + 12)
    expect(stepForward(track, a.first + 36)).toBe(a.last)
    expect(stepForward(track, a.last)).toBe(b.first)
    const end = track.loops[3].last
    expect(stepForward(track, end)).toBe(end)
  })

  it('steps back a whole move, and back into the loop before', () => {
    expect(stepBack(track, a.first + 12)).toBe(a.first)
    expect(stepBack(track, a.first + 17)).toBe(a.first + 12)
    expect(stepBack(track, a.first)).toBe(a.first)
    expect(stepBack(track, b.first)).toBe(a.last)
    expect(stepBack(track, a.last)).toBe(a.first + 36)
  })

  it('forward then back all the way returns to the start', () => {
    let at = 0
    const visited: number[] = []
    while (!isDone(track, at)) {
      at = stepForward(track, at)
      visited.push(at)
    }
    expect(visited).toHaveLength(4 * 4 + 3) // sixteen moves and three lifts
    for (let i = 0; i < visited.length; i++) at = stepBack(track, at)
    expect(at).toBe(0)
  })
})

describe('a kolam with nothing in it', () => {
  it('does not break', () => {
    const track = buildTrack(emptyKolam(makeGrid('square', 1)))
    expect(track.loops).toHaveLength(1)
    const p: Pt = [5, 5]
    expect(advance(track, 0, p)).toBe(0)
  })
})
