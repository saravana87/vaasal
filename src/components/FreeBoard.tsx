import { useMemo } from 'react'
import { handCurves } from '../kolam/freehand'
import type { Bezier } from '../kolam/geometry'
import { boardSize, emptyKolam } from '../kolam/grid'
import type { Grid, Pt } from '../kolam/grid'
import type { Freehand } from '../lib/useFreehand'
import { KolamSvg } from './KolamSvg'

const at = ([x, y]: Pt) => `${x.toFixed(3)} ${y.toFixed(3)}`

function path(curves: Bezier[], closed: boolean): string {
  if (!curves.length) return ''
  return `M${at(curves[0][0])}${curves.map(([, c1, c2, p]) => `C${at(c1)} ${at(c2)} ${at(p)}`).join('')}${closed ? 'Z' : ''}`
}

/**
 * Bare dots to draw on. The line follows the finger as it is, and turns into a
 * neat kolam line behind it. A yellow dot marks where an open line stops.
 */
export function FreeBoard({ grid, hand, label }: { grid: Grid; hand: Freehand; label: string }) {
  const dots = useMemo(() => emptyKolam(grid), [grid])
  const { lines, kolam, trail, drawing, end } = hand
  const [across, down] = boardSize(grid)
  const curves = lines.map((line) => handCurves(kolam, line.steps))
  // The finger's own way hangs on to the neat line before it.
  const last = drawing && trail && lines[lines.length - 1]
  const hook = last && !last.closed && curves.length ? curves[curves.length - 1].at(-1)?.[3] : undefined

  return (
    <KolamSvg kolam={dots} className="dots-only follow" label={label}>
      {curves.map((c, i) => (
        <path key={i} className="learn-done" d={path(c, lines[i].closed)} />
      ))}
      {trail && trail.length > 0 && <polyline className="learn-done" points={[...(hook ? [hook] : []), ...trail].map(at).join(' ')} />}
      {!drawing && end && (
        <>
          <circle className="learn-pulse" cx={end[0]} cy={end[1]} r={0.2} />
          <circle className="learn-head" cx={end[0]} cy={end[1]} r={0.11} />
        </>
      )}
      {drawing && trail && trail.length > 0 && (
        <circle className="learn-head" cx={trail[trail.length - 1][0]} cy={trail[trail.length - 1][1]} r={0.075} />
      )}
      <rect className="learn-pad" x={-1} y={-1} width={across + 2} height={down + 2} {...hand.touch} />
    </KolamSvg>
  )
}
