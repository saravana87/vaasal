import { useMemo, useRef, useState } from 'react'
import type { PointerEvent } from 'react'
import type { Step } from '../kolam/engine'
import { GRAB } from '../kolam/follow'
import { endOf, gapsDrawn, handKolam, startWalk, takeBack } from '../kolam/freehand'
import type { HandLine, Walk } from '../kolam/freehand'
import type { Grid, Pt } from '../kolam/grid'
import { boardPoint, pathOf } from './boardPoint'

/** The line under the finger. */
interface Live {
  /** The lines that are not being drawn now. */
  others: HandLine[]
  steps: Step[]
  /** How many of the steps are certain. After those, the finger's own way is shown. */
  certain: number
  trail: Pt[]
}

/**
 * Drawing on bare dots with a finger (or a mouse). The line can be drawn in
 * one go or in pieces: a touch near its end carries on, a touch anywhere else
 * begins another line.
 */
export function useFreehand(grid: Grid) {
  const [lines, setLines] = useState<HandLine[]>([])
  const [live, setLive] = useState<Live | null>(null)
  /** The finger now on the board, and the lines it leaves alone. */
  const stroke = useRef<{ walk: Walk; others: HandLine[] } | null>(null)
  const last = lines[lines.length - 1]

  const shown = useMemo((): HandLine[] => {
    if (!live) return lines
    return live.certain ? [...live.others, { steps: live.steps.slice(0, live.certain), closed: false }] : live.others
  }, [lines, live])
  const kolam = useMemo(() => handKolam(grid, shown), [grid, shown])
  const end = useMemo(() => (last && !last.closed ? endOf(handKolam(grid, lines), last) : null), [grid, lines, last])

  const stop = () => {
    stroke.current = null
    setLive(null)
  }

  const onPointerDown = (event: PointerEvent<SVGElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    const p = boardPoint(event.currentTarget, event.clientX, event.clientY)
    if (!p) return
    try {
      // Keeps the stroke going if the finger slides off the board's edge.
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Not every pointer can be captured; drawing still works without it.
    }
    const before = end && Math.hypot(p[0] - end[0], p[1] - end[1]) <= GRAB ? last : undefined
    const walk = startWalk(grid, gapsDrawn(grid, lines), before)
    walk.to(p)
    const others = before ? lines.slice(0, -1) : lines
    stroke.current = { walk, others }
    setLive({ ...walk.now(), others })
  }

  const onPointerMove = (event: PointerEvent<SVGElement>) => {
    const s = stroke.current
    if (!event.isPrimary || !s) return
    for (const e of pathOf(event.nativeEvent)) {
      const p = boardPoint(event.currentTarget, e.clientX, e.clientY)
      if (p) s.walk.to(p)
    }
    const now = s.walk.now()
    if (now.closed) {
      // Back where it began: the line is whole, and the next one needs a fresh touch.
      setLines([...s.others, { steps: now.steps, closed: true }])
      stop()
    } else {
      setLive({ ...now, others: s.others })
    }
  }

  const onPointerUp = () => {
    const s = stroke.current
    if (!s) return
    const line = s.walk.end()
    if (line) setLines([...s.others, line])
    stop()
  }

  return {
    /** The lines on the board, the one under the finger included as far as it is certain. */
    lines: shown,
    /** The kolam they make so far. */
    kolam,
    /** The finger's own way, where the line is not certain yet. */
    trail: live?.trail ?? null,
    /** Where to carry on. Null when there is no open line. */
    end,
    drawing: live !== null,
    /** True when the last line has come back to where it began. */
    closed: last?.closed ?? false,
    undo: () => setLines(takeBack(lines)),
    clear: () => {
      setLines([])
      stop()
    },
    touch: { onPointerDown, onPointerMove, onPointerUp, onPointerCancel: onPointerUp },
  }
}

export type Freehand = ReturnType<typeof useFreehand>
