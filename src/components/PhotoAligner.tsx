import { useRef } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import type { Pt } from '../lib/homography'

interface Props {
  photo: { url: string; width: number; height: number }
  /** The four markers, in photo pixels. */
  corners: Pt[]
  /** Where the grid's dots fall on the photo right now. Empty when the markers cannot be used. */
  dots: Pt[]
  /** What each marker stands for, read out to screen readers. */
  names: string[]
  label: string
  onChange: (next: Pt[]) => void
}

/**
 * The photo with four markers to drag onto the kolam's outer dots. As they
 * move, the whole grid of dots is shown where it would land, so a good fit is
 * easy to see: every yellow dot sits on a flour dot.
 */
export function PhotoAligner({ photo, corners, dots, names, label, onChange }: Props) {
  const svg = useRef<SVGSVGElement | null>(null)
  const drag = useRef<{ index: number; dx: number; dy: number } | null>(null)
  const unit = Math.max(photo.width, photo.height)
  const ring = unit * 0.026

  const toPhoto = (event: PointerEvent): Pt => {
    const ctm = svg.current?.getScreenCTM()
    if (!ctm) return [0, 0]
    const p = new DOMPoint(event.clientX, event.clientY).matrixTransform(ctm.inverse())
    return [p.x, p.y]
  }

  const move = (index: number, to: Pt) => {
    const next = corners.map((c): Pt => [c[0], c[1]])
    next[index] = [Math.min(photo.width, Math.max(0, to[0])), Math.min(photo.height, Math.max(0, to[1]))]
    onChange(next)
  }

  const onDown = (event: PointerEvent<SVGGElement>, index: number) => {
    const [x, y] = toPhoto(event)
    // Remember where on the marker it was picked up, so it does not jump
    // under the finger and its centre stays in view.
    drag.current = { index, dx: corners[index][0] - x, dy: corners[index][1] - y }
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Not every pointer can be captured; dragging still works while over the marker.
    }
    event.preventDefault()
  }

  const onMove = (event: PointerEvent<SVGGElement>) => {
    const d = drag.current
    if (!d) return
    const [x, y] = toPhoto(event)
    move(d.index, [x + d.dx, y + d.dy])
  }

  const onUp = () => {
    drag.current = null
  }

  const onKey = (event: KeyboardEvent, index: number) => {
    const step = unit * (event.shiftKey ? 0.02 : 0.004)
    const by: Record<string, Pt> = {
      ArrowLeft: [-step, 0],
      ArrowRight: [step, 0],
      ArrowUp: [0, -step],
      ArrowDown: [0, step],
    }
    const delta = by[event.key]
    if (!delta) return
    event.preventDefault()
    move(index, [corners[index][0] + delta[0], corners[index][1] + delta[1]])
  }

  return (
    <svg
      ref={svg}
      className="aligner"
      viewBox={`0 0 ${photo.width} ${photo.height}`}
      role="group"
      aria-label={label}
    >
      <image href={photo.url} width={photo.width} height={photo.height} />
      <polygon
        className={dots.length ? 'aligner-outline' : 'aligner-outline is-bad'}
        points={corners.map((c) => c.join(',')).join(' ')}
        strokeWidth={unit * 0.004}
      />
      {dots.map(([x, y], i) => (
        <circle key={i} className="aligner-dot" cx={x} cy={y} r={unit * 0.007} />
      ))}
      {corners.map(([x, y], i) => (
        <g
          key={i}
          className="aligner-marker"
          tabIndex={0}
          role="button"
          aria-label={names[i]}
          onPointerDown={(event) => onDown(event, i)}
          onPointerMove={onMove}
          onPointerUp={onUp}
          onPointerCancel={onUp}
          onKeyDown={(event) => onKey(event, i)}
        >
          <circle className="aligner-hit" cx={x} cy={y} r={ring * 2.4} />
          <circle className="aligner-ring" cx={x} cy={y} r={ring} strokeWidth={unit * 0.006} />
          <path
            className="aligner-cross"
            d={`M${x - ring * 0.55} ${y}H${x + ring * 0.55}M${x} ${y - ring * 0.55}V${y + ring * 0.55}`}
            strokeWidth={unit * 0.003}
          />
        </g>
      ))}
    </svg>
  )
}
