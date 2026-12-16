import { useLayoutEffect, useMemo, useRef } from 'react'
import type { ReactNode } from 'react'
import { kolamShape } from '../kolam/geometry'
import type { Kolam } from '../kolam/grid'

export const LINE_WIDTH = 0.085
export const DOT_RADIUS = 0.058

/** Flour white first; the rest only show while a kolam is still in pieces. All read on the red ground. */
export const LOOP_TINTS = ['#f7f2e7', '#f2b01e', '#17110d', '#bfe6a3', '#a9dcf2', '#f7c1d3', '#dccaf7', '#f9cfa0']

interface Props {
  kolam: Kolam
  /** 0 to 1: how much of the line has been drawn. Leave out for a finished kolam. */
  progress?: number
  /** Give each separate loop its own colour. */
  tint?: boolean
  showDots?: boolean
  label?: string
  className?: string
  /** Extra SVG drawn on top, in the same coordinates (dots are 1 apart). */
  children?: ReactNode
  /** Extra SVG drawn underneath the dots and the line, such as a photo being traced. */
  underlay?: ReactNode
}

export function KolamSvg({
  kolam,
  progress,
  tint = false,
  showDots = true,
  label,
  className,
  children,
  underlay,
}: Props) {
  const shape = useMemo(() => kolamShape(kolam), [kolam])
  const pathEls = useRef<Array<SVGPathElement | null>>([])
  const headEl = useRef<SVGCircleElement | null>(null)
  const lengths = useRef<number[]>([])

  useLayoutEffect(() => {
    lengths.current = shape.paths.map((_, i) => pathEls.current[i]?.getTotalLength() ?? 0)
  }, [shape])

  useLayoutEffect(() => {
    const head = headEl.current
    const drawing = progress !== undefined && progress < 1
    let remaining = drawing ? Math.max(0, progress) * lengths.current.reduce((a, b) => a + b, 0) : 0
    let headAt: DOMPoint | null = null

    shape.paths.forEach((_, i) => {
      const el = pathEls.current[i]
      if (!el) return
      if (!drawing) {
        el.style.strokeDasharray = ''
        el.style.strokeDashoffset = ''
        el.style.visibility = ''
        return
      }
      const len = lengths.current[i]
      const drawn = Math.min(Math.max(remaining, 0), len)
      el.style.strokeDasharray = `${len} ${len}`
      el.style.strokeDashoffset = `${len - drawn}`
      // A fully undrawn path would still show its round cap as a speck.
      el.style.visibility = drawn > 0 ? 'visible' : 'hidden'
      if (remaining > 0 && remaining <= len) headAt = el.getPointAtLength(drawn)
      remaining -= len
    })

    if (head) {
      const at = headAt as DOMPoint | null
      head.style.visibility = at ? 'visible' : 'hidden'
      if (at) {
        head.setAttribute('cx', String(at.x))
        head.setAttribute('cy', String(at.y))
      }
    }
  }, [progress, shape])

  return (
    <svg
      className={className ? `kolam ${className}` : 'kolam'}
      viewBox={shape.viewBox}
      role="img"
      aria-label={label}
      aria-hidden={label ? undefined : true}
    >
      {underlay}
      {showDots && (
        <g className="kolam-dots">
          {shape.dots.map(([x, y]) => (
            <circle key={`${x},${y}`} cx={x} cy={y} r={DOT_RADIUS} />
          ))}
        </g>
      )}
      <g className="kolam-lines" fill="none" strokeWidth={LINE_WIDTH} strokeLinecap="round" strokeLinejoin="round">
        {shape.paths.map((d, i) => (
          <path
            key={i}
            ref={(el) => {
              pathEls.current[i] = el
            }}
            d={d}
            stroke={tint ? LOOP_TINTS[i % LOOP_TINTS.length] : LOOP_TINTS[0]}
          />
        ))}
      </g>
      <circle ref={headEl} className="kolam-head" r={LINE_WIDTH * 1.15} style={{ visibility: 'hidden' }} />
      {children}
    </svg>
  )
}
