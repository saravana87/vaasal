import { useMemo } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import { decodeKolam } from '../kolam/codec'
import { loopCount } from '../kolam/engine'
import { buildTrack } from '../kolam/follow'
import { kolamShape } from '../kolam/geometry'
import { dotCount, edgeMiddle, emptyKolam, validEdges } from '../kolam/grid'
import type { Kolam } from '../kolam/grid'
import { fitHomography, project } from '../lib/homography'
import type { Pt } from '../lib/homography'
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
  const at = next === undefined ? null : edgeMiddle(goal.grid, next)
  return (
    <Demo loop={loop} caption={lines === 1 ? t('draw.one') : t('draw.many', { n: lines })}>
      <KolamSvg kolam={now} tint={lines > 1} label={t('draw.canvasLabel', { n: dotCount(goal.grid) })}>
        {at && <circle className="demo-tap" cx={at[0]} cy={at[1]} r={0.2} />}
      </KolamSvg>
    </Demo>
  )
}

const FLOOR = 120
/** Where the four tips of the kolam are in the pretend photo: seen from the side, so it leans. */
const TIPS: Pt[] = [
  [2, 0],
  [4, 2],
  [2, 4],
  [0, 2],
]
const LEANING: Pt[] = [
  [62, 26],
  [98, 56],
  [58, 102],
  [18, 60],
]

/** A photo of a kolam, then its dots come up fresh and the line is followed. */
export function TraceDemo() {
  const { t } = useI18n()
  const loop = useLoop(9)
  const k = useMemo(() => kolam('d5-vb0'), [])
  const shape = useMemo(() => kolamShape(k), [k])
  const photo = useMemo(() => {
    const lean = fitHomography(TIPS, LEANING)!
    return { line: buildTrack(k, 8).points.map((p) => project(lean, p)), dots: shape.dots.map((p) => project(lean, p)) }
  }, [k, shape])
  const between = (from: number, to: number) => Math.min(1, Math.max(0, (loop.t - from) / (to - from)))
  const away = between(0.24, 0.32)
  const drawn = between(0.38, 0.95)
  return (
    <Demo loop={loop} caption={t(away > 0.5 ? 'help.trace.caption2' : 'help.trace.caption1')}>
      <KolamSvg
        kolam={k}
        progress={drawn < 1 ? Math.max(0.001, drawn) : undefined}
        label={t('help.trace.title')}
        underlay={shape.paths.map((d, i) => (
          <path key={i} className="learn-guide" d={d} />
        ))}
      />
      {away < 1 && (
        <svg className="demo-photo" viewBox={`0 0 ${FLOOR} ${FLOOR}`} aria-hidden="true" style={{ opacity: 1 - away }}>
          <rect className="demo-floor" width={FLOOR} height={FLOOR} />
          <polyline className="demo-flour" points={points(photo.line)} />
          {photo.dots.map(([x, y], i) => (
            <circle key={i} className="demo-grain" cx={x} cy={y} r={1.3} />
          ))}
        </svg>
      )}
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
