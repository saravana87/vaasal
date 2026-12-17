import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import { decodeKolam } from '../kolam/codec'
import { loopCount } from '../kolam/engine'
import { buildTrack } from '../kolam/follow'
import { kolamShape } from '../kolam/geometry'
import { dotCount, edgeEnds, emptyKolam, validEdges } from '../kolam/grid'
import type { Kolam } from '../kolam/grid'
import { homography, project } from '../lib/homography'
import type { Pt } from '../lib/homography'
import { defaultCorners, dotsOnPhoto, referenceDots } from '../lib/photoTrace'
import { useLoop } from '../lib/useLoop'
import { KolamSvg } from './KolamSvg'

// Short moving examples for the help page. They are drawn by the same engine
// as the app, so they always look like the real thing and weigh nothing.

const kolam = (code: string) => decodeKolam(code)!
const points = (list: Pt[]) => list.map(([x, y]) => `${x.toFixed(2)},${y.toFixed(2)}`).join(' ')

/** The board an example plays on, with a caption and a button to see it (again). */
function Demo({ loop, caption, children }: { loop: ReturnType<typeof useLoop>; caption: string; children: ReactNode }) {
  const { t } = useI18n()
  return (
    <div className="demo" ref={loop.box}>
      <div className="ground">{children}</div>
      <div className="demo-bar">
        <span>{caption}</span>
        {!loop.looping && (
          <button type="button" className="link-button" onClick={loop.play}>
            {t('help.show')}
          </button>
        )}
      </div>
    </div>
  )
}

/** A finger going along the faint line from the yellow dot. */
export function LearnDemo() {
  const { t } = useI18n()
  const loop = useLoop(7)
  const k = useMemo(() => kolam('d5-vb0'), [])
  const shape = useMemo(() => kolamShape(k), [k])
  return (
    <Demo loop={loop} caption={t('help.learn.caption')}>
      <KolamSvg
        kolam={k}
        progress={loop.t < 1 ? Math.max(0.001, loop.t) : undefined}
        label={t('help.learn.caption')}
        underlay={shape.paths.map((d, i) => (
          <path key={i} className="learn-guide" d={d} />
        ))}
      />
    </Demo>
  )
}

/** Tapping the gaps one after another, from bare rings to a single line. */
export function DrawDemo() {
  const { t } = useI18n()
  const loop = useLoop(8)
  const goal = useMemo(() => kolam('s3-ez'), [])
  const taps = useMemo(() => validEdges(goal.grid).filter((e) => goal.cross[e]), [goal])
  const done = Math.min(taps.length, Math.floor(loop.t * (taps.length + 1)))
  const now = useMemo(() => {
    const k: Kolam = emptyKolam(goal.grid)
    for (const e of taps.slice(0, done)) k.cross[e] = 1
    return k
  }, [goal, taps, done])
  const lines = loopCount(now)
  const next = loop.t < 1 ? taps[done] : undefined
  const at = next === undefined ? null : edgeEnds(goal.grid, next)
  return (
    <Demo loop={loop} caption={lines === 1 ? t('draw.one') : t('draw.many', { n: lines })}>
      <KolamSvg kolam={now} tint={lines > 1} label={t('draw.canvasLabel', { n: dotCount(goal.grid) })}>
        {at && <circle className="demo-tap" cx={(at.x1 + at.x2) / 2} cy={(at.y1 + at.y2) / 2} r={0.2} />}
      </KolamSvg>
    </Demo>
  )
}

const FLOOR = { width: 120, height: 120 }
/** Where the outer dots of the kolam are in the pretend photo: seen from the side, so it leans. */
const LEANING: Pt[] = [
  [62, 26],
  [98, 56],
  [58, 102],
  [18, 60],
]

/** Four markers finding the outer dots of a photo, then the line being traced. */
export function TraceDemo() {
  const { t } = useI18n()
  const loop = useLoop(9)
  const k = useMemo(() => kolam('d5-vb0'), [])
  const floor = useMemo(() => {
    const h = homography(referenceDots(k.grid), LEANING)!
    return buildTrack(k, 8).points.map((p) => project(h, p))
  }, [k])
  const ease = (x: number) => x * x * (3 - 2 * x)
  const placing = ease(Math.min(1, loop.t / 0.4))
  const tracing = Math.min(1, Math.max(0, (loop.t - 0.5) / 0.45))
  const start = useMemo(() => defaultCorners(k.grid, FLOOR.width, FLOOR.height), [k])
  const corners = start.map((from, i): Pt => [
    from[0] + (LEANING[i][0] - from[0]) * placing,
    from[1] + (LEANING[i][1] - from[1]) * placing,
  ])
  return (
    <Demo loop={loop} caption={t(tracing > 0 ? 'help.trace.caption2' : 'help.trace.caption1')}>
      <svg className="kolam demo-photo" viewBox={`0 0 ${FLOOR.width} ${FLOOR.height}`} role="img" aria-label={t('help.trace.title')}>
        <rect className="demo-floor" width={FLOOR.width} height={FLOOR.height} />
        <polyline className="demo-flour" points={points(floor)} />
        {dotsOnPhoto(k.grid, corners).map(([x, y], i) => (
          <circle key={i} className="demo-dot" cx={x} cy={y} r={1.3} />
        ))}
        {tracing > 0 && (
          <polyline className="demo-trace" points={points(floor.slice(0, Math.max(2, Math.round(floor.length * tracing))))} />
        )}
        {corners.map(([x, y], i) => (
          <circle key={i} className="demo-marker" cx={x} cy={y} r={4.6} />
        ))}
      </svg>
    </Demo>
  )
}

/** What a chat shows when a kolam link is sent. */
export function SendDemo() {
  const { t } = useI18n()
  const k = useMemo(() => kolam('d7-f_89Tv'), [])
  return (
    <div className="demo">
      <div className="demo-link">
        <div className="ground demo-wide">
          <KolamSvg kolam={k} label={t('help.send.caption')} />
        </div>
        <div className="demo-link-words">
          <strong>
            {t('view.title')}: {t('gallery.dotsLabel', { n: dotCount(k.grid) })}, {t('view.oneLine')}
          </strong>
          <span>vaasal.amplify.app</span>
        </div>
      </div>
      <div className="demo-bar">
        <span>{t('help.send.caption')}</span>
      </div>
    </div>
  )
}
