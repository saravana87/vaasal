import { useMemo } from 'react'
import { GRAB } from '../kolam/follow'
import type { Track } from '../kolam/follow'
import { boardSize } from '../kolam/grid'
import type { Kolam } from '../kolam/grid'
import type { Follow, Help } from '../lib/useFollow'
import { KolamSvg } from './KolamSvg'

/** The points from a to b as an SVG polyline. */
function line(track: Track, a: number, b: number): string {
  let out = ''
  for (let i = a; i <= b; i++) out += `${track.points[i][0].toFixed(3)},${track.points[i][1].toFixed(3)} `
  return out
}

interface Props {
  kolam: Kolam
  follow: Follow
  help: Help
  /** Shows the next stretch for a moment, whatever the help level. */
  showWay?: boolean
  /** Read out for the board while it is being drawn. */
  label: string
  /** Read out for the finished kolam. */
  doneLabel: string
}

/**
 * The board a kolam is drawn on by following its line: bare dots, the part
 * already drawn, a yellow dot where the next touch goes, and as much of the
 * way ahead as the help level allows.
 */
export function FollowBoard({ kolam, follow, help, showWay = false, label, doneLabel }: Props) {
  const { track, index, head, current, holding, astray, missed } = follow
  const full = useMemo(() => track.loops.map((l) => line(track, l.first, l.last)), [track])

  if (follow.done) return <KolamSvg kolam={kolam} label={doneLabel} />

  const at = track.points[head]
  const ahead = Math.min(track.loops[current].last, head + track.perArc * 2 + 4)
  const [across, down] = boardSize(kolam.grid)

  return (
    <KolamSvg kolam={kolam} className="dots-only follow" label={label}>
      {help === 'full' && full.map((points, i) => <polyline key={i} className="learn-guide" points={points} />)}
      {(help === 'next' || showWay) && head < ahead && <polyline className="learn-ahead" points={line(track, head, ahead)} />}
      {track.loops.map((l, i) =>
        i < current ? (
          <polyline key={i} className="learn-done" points={full[i]} />
        ) : i === current && index > l.first ? (
          <polyline key={i} className="learn-done" points={line(track, l.first, index)} />
        ) : null,
      )}
      {(!holding || astray) && (
        <circle className={astray || missed ? 'learn-pulse is-calling' : 'learn-pulse'} cx={at[0]} cy={at[1]} r={0.2} />
      )}
      <circle className="learn-head" cx={at[0]} cy={at[1]} r={holding ? 0.075 : 0.11} />
      <g {...follow.touch}>
        <rect className="learn-pad" x={-1} y={-1} width={across + 2} height={down + 2} />
        {/* A touch here always draws. Whether the rest of the board scrolls the page is up to the page. */}
        <circle className="learn-grab" cx={at[0]} cy={at[1]} r={GRAB} />
      </g>
    </KolamSvg>
  )
}
