import { useEffect, useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import { GRAB, advance, buildTrack, isDone, liftToNext, loopAt, stepBack, stepForward } from '../kolam/follow'
import type { Pt } from '../kolam/follow'
import type { Kolam } from '../kolam/grid'

/** full: the whole line shows faintly. next: only a little ahead. none: from memory. */
export type Help = 'full' | 'next' | 'none'
export const HELPS: Help[] = ['full', 'next', 'none']

/** How far from the yellow dot a finger can drift before it is told to come back. */
const ASTRAY = 0.95

/**
 * Drawing a kolam by following its line with a finger (or a mouse).
 * Holds where the person has got to, and the touch handling that moves them
 * along. The line only ever advances along the real stroke.
 */
export function useFollow(kolam: Kolam) {
  const track = useMemo(() => buildTrack(kolam), [kolam])
  const [index, setIndex] = useState(0)
  const [holding, setHolding] = useState(false)
  const [seconds, setSeconds] = useState<number | null>(null)
  const [astray, setAstray] = useState(false)
  const [missed, setMissed] = useState(false)
  const at = useRef(0)
  const finger = useRef(false)
  const startedAt = useRef<number | null>(null)

  // A tap away from the yellow dot: point at the dot for a moment.
  useEffect(() => {
    if (!missed) return
    const timer = setTimeout(() => setMissed(false), 2400)
    return () => clearTimeout(timer)
  }, [missed])

  const done = isDone(track, index)
  // At the end of a loop the hand lifts: the next place to start is the next loop.
  const head = liftToNext(track, index)
  const lifted = head !== index
  const current = loopAt(track, head)

  const goTo = (next: number) => {
    if (next === at.current) return
    if (startedAt.current === null) startedAt.current = performance.now()
    at.current = next
    setIndex(next)
    if (isDone(track, next)) {
      finger.current = false
      setHolding(false)
      setSeconds((was) => was ?? Math.max(1, Math.round((performance.now() - (startedAt.current ?? 0)) / 1000)))
    } else {
      setSeconds(null)
    }
  }

  const restart = () => {
    at.current = 0
    startedAt.current = null
    finger.current = false
    setIndex(0)
    setHolding(false)
    setSeconds(null)
    setAstray(false)
    setMissed(false)
  }

  const toBoard = (target: SVGElement, x: number, y: number): Pt | null => {
    const ctm = target.ownerSVGElement?.getScreenCTM()
    if (!ctm) return null
    const p = new DOMPoint(x, y).matrixTransform(ctm.inverse())
    return [p.x, p.y]
  }

  const follow = (p: Pt) => {
    const from = liftToNext(track, at.current)
    const next = advance(track, from, p)
    if (next === from) return
    goTo(next)
    // Closing a loop ends the stroke: the next one needs a fresh touch.
    if (liftToNext(track, next) !== next) {
      finger.current = false
      setHolding(false)
    }
  }

  const onPointerDown = (event: PointerEvent<SVGElement>) => {
    if (isDone(track, at.current)) return
    const p = toBoard(event.currentTarget, event.clientX, event.clientY)
    if (!p) return
    const start = track.points[liftToNext(track, at.current)]
    if (Math.hypot(p[0] - start[0], p[1] - start[1]) > GRAB) return
    try {
      // Keeps the stroke going if the finger slides off the board's edge.
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Not every pointer can be captured; following still works without it.
    }
    finger.current = true
    setHolding(true)
    setMissed(false)
    follow(p)
  }

  const onPointerMove = (event: PointerEvent<SVGElement>) => {
    if (!finger.current) return
    // A quick finger moves a long way between two frames. The browser keeps
    // the places in between, and the line needs them to keep up.
    const between = event.nativeEvent.getCoalescedEvents?.() ?? []
    let p: Pt | null = null
    for (const e of between.length ? between : [event.nativeEvent]) {
      if (!finger.current) return
      p = toBoard(event.currentTarget, e.clientX, e.clientY)
      if (p) follow(p)
    }
    if (p && finger.current) {
      const here = track.points[at.current]
      setAstray(Math.hypot(p[0] - here[0], p[1] - here[1]) > ASTRAY)
    }
  }

  const onPointerUp = () => {
    finger.current = false
    setHolding(false)
    setAstray(false)
  }

  return {
    track,
    /** The point the person has reached. */
    index,
    /** Where the next touch must land: `index`, or the start of the next loop. */
    head,
    /** True between loops: one line is closed and the next not yet begun. */
    lifted,
    /** Which loop is being drawn. */
    current,
    done,
    holding,
    /** True while the finger is down but has left the line. */
    astray: holding && astray,
    /** True for a moment after a tap that was not on the yellow dot. */
    missed,
    /** How long the whole kolam took, once it is done. */
    seconds,
    /** 0 to 1: how much of the line is drawn. */
    progress: track.total ? track.drawn[index] / track.total : 0,
    restart,
    forward: () => goTo(stepForward(track, at.current)),
    back: () => goTo(stepBack(track, at.current)),
    /** For the patch around the yellow dot, where a stroke begins. */
    grab: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
    /** For the rest of the board. A swipe there scrolls the page as usual. */
    miss: () => setMissed(true),
  }
}

export type Follow = ReturnType<typeof useFollow>
