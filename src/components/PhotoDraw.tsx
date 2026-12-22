import { useEffect, useMemo, useRef, useState } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n'
import type { Key } from '../i18n'
import { encodeKolam } from '../kolam/codec'
import { isCovered } from '../kolam/freehand'
import { dotCount, emptyKolam, makeGrid } from '../kolam/grid'
import type { Grid, Kolam } from '../kolam/grid'
import { randomKolam } from '../kolam/solver'
import { bringUp } from '../lib/bringUp'
import type { PhotoKolam } from '../lib/photo'
import { useFollow } from '../lib/useFollow'
import { useFreehand } from '../lib/useFreehand'
import { usePlayer } from '../lib/usePlayer'
import { DotOptions } from './DotOptions'
import { FollowBoard } from './FollowBoard'
import { FreeBoard } from './FreeBoard'
import { KolamSvg } from './KolamSvg'
import { PhotoPeek } from './PhotoPeek'
import { ShareBar } from './ShareBar'

interface Props {
  photo: PhotoKolam
  /** The kolam is drawn. `fromPhoto` is false when it is one of ours and not the one in the photo. */
  onDone: (kolam: Kolam, fromPhoto: boolean) => void
  onClose: () => void
  /** A button to choose another photo, and what went wrong when that one could not be opened. */
  another: ReactNode
  note: string | null
}

/**
 * Drawing the kolam in a photo: fresh dots, with the photo beside them. When
 * the line in the photo could be read it shows faintly and is followed with a
 * finger, the same as on the Learn page. Otherwise the dots are bare, the hand
 * is free, and the line tidies itself.
 */
export function PhotoDraw({ photo, onDone, onClose, another, note }: Props) {
  const { t } = useI18n()
  const [grid, setGrid] = useState<Grid>(() => photo.grid ?? makeGrid('diamond', 7))
  const [showLine, setShowLine] = useState(photo.line !== null)
  /** A kolam of ours that fits the dots, for a photo with no line to follow. */
  const [ours, setOurs] = useState<Kolam | null>(null)
  const [setting, setSetting] = useState(photo.grid === null)
  /** Set when a button ended the drawing, and not the last bit of line. */
  const [stopped, setStopped] = useState<Kolam | null>(null)
  const box = useRef<HTMLElement | null>(null)

  const seen = grid === photo.grid ? photo.line : null
  const kolam = useMemo(() => seen ?? ours ?? emptyKolam(grid), [seen, ours, grid])
  const follow = useFollow(kolam)
  const hand = useFreehand(grid)
  const dots = dotCount(grid)

  // The last line is closed, or the hand has been everywhere: the kolam is ready.
  const whole = showLine ? (follow.done ? kolam : null) : !hand.drawing && isCovered(grid, hand.lines) ? hand.kolam : null
  const ready = stopped ?? whole
  const player = usePlayer(dots, ready ? encodeKolam(ready) : '', false)
  useEffect(() => {
    if (ready) onDone(ready, showLine ? seen !== null : !photo.bare)
    // Only when it is ready, not when the page hands over a new callback.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [ready])

  // A new screen starts at its own top, and is read out.
  const isReady = ready !== null
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.focus({ preventScroll: true })
    bringUp(el)
  }, [isReady])

  const follows = (line: boolean) => {
    if (line && !seen && !ours) setOurs(randomKolam(grid, 'full'))
    setShowLine(line)
  }
  const nextOfOurs = () => {
    follow.restart()
    setOurs(randomKolam(grid, 'full'))
  }
  const changeDots = (next: Grid) => {
    follow.restart()
    hand.clear()
    setOurs(null)
    setShowLine(false)
    setGrid(next)
  }
  const again = () => {
    // A whole kolam is begun again. One that was ended early is gone on with.
    if (whole && showLine) follow.restart()
    else if (whole) hand.clear()
    setStopped(null)
  }

  const words: Key = ready
    ? 'photo.ready'
    : showLine
      ? seen
        ? 'photo.follow'
        : 'photo.ours'
      : photo.grid === null
        ? 'photo.noDots'
        : photo.bare
          ? 'photo.bare'
          : seen
            ? 'photo.free'
            : 'photo.faint'
  /** With a free hand the photo is what you go by, so it is shown larger. */
  const byEye = !ready && !showLine && !photo.bare
  const begun = hand.lines.length > 0
  const wrong = note && (
    <p className="form-error" role="alert">
      {note}
    </p>
  )

  return (
    <main className="shell studio draw photo-draw">
      <h1 className="sr-only">{t('draw.title')}</h1>
      <section className={byEye ? 'studio-top photo-top is-free' : 'studio-top photo-top'} ref={box} tabIndex={-1} aria-label={t(words)}>
        <PhotoPeek url={photo.url} />
        <div className="photo-words">
          <h2>{t(words)}</h2>
          <p>{t(`${words}.text` as Key)}</p>
        </div>
        {setting && !ready && (
          <div className="photo-dots">
            <DotOptions grid={grid} onChange={changeDots} />
          </div>
        )}
        {!ready && (
          <div className="segmented photo-ways" role="group" aria-label={t('photo.ways')}>
            <button type="button" aria-pressed={showLine} onClick={() => follows(true)}>
              {t(seen ? 'learn.help.full' : 'photo.idea')}
            </button>
            <button type="button" aria-pressed={!showLine} onClick={() => follows(false)}>
              {t('draw.clear')}
            </button>
          </div>
        )}
      </section>

      <div className="studio-stage">
        <div className={ready ? 'ground' : 'ground holds-finger'}>
          {ready ? (
            <KolamSvg kolam={ready} progress={player.progress} label={t('draw.canvasLabel', { n: dots })} />
          ) : showLine ? (
            <FollowBoard
              kolam={kolam}
              follow={follow}
              help="full"
              label={t('learn.canvasLabel', { n: dots })}
              doneLabel={t('draw.canvasLabel', { n: dots })}
            />
          ) : (
            <FreeBoard grid={grid} hand={hand} label={t('learn.canvasLabel', { n: dots })} />
          )}
        </div>
        <div className="stripes" aria-hidden="true" />
        <p className="hint" role="status">
          {t(
            ready
              ? 'learn.onFloor'
              : showLine
                ? follow.astray || follow.missed
                  ? 'learn.astray'
                  : follow.lifted
                    ? 'learn.nextLoop'
                    : 'photo.hint.follow'
                : hand.end
                  ? 'photo.hint.on'
                  : hand.closed
                    ? 'photo.hint.closed'
                    : 'photo.hint.start',
          )}
        </p>
      </div>

      {ready ? (
        <div className="studio-panel">
          <ShareBar kolam={ready} />
          <div className="button-row">
            <button type="button" className="btn" onClick={player.progress === undefined ? player.restart : player.finish}>
              {t(player.progress === undefined ? 'draw.watch' : 'draw.stop')}
            </button>
            <button type="button" className="btn" onClick={again}>
              {t(whole ? 'photo.again' : 'photo.back')}
            </button>
          </div>
          <p className="photo-more">
            <button type="button" className="link-button" onClick={onClose}>
              {t('photo.change')}
            </button>
            {another}
          </p>
          {wrong}
        </div>
      ) : (
        <div className="studio-panel">
          <div className="button-row">
            {showLine ? (
              <>
                <button type="button" className="btn" onClick={() => setStopped(kolam)}>
                  {t('photo.finishForMe')}
                </button>
                <button type="button" className="btn" onClick={follow.back} disabled={follow.index === 0}>
                  {t('learn.back')}
                </button>
                {!seen && (
                  <button type="button" className="btn" onClick={nextOfOurs}>
                    {t('photo.next')}
                  </button>
                )}
              </>
            ) : (
              <>
                <button type="button" className="btn btn-primary" onClick={() => setStopped(hand.kolam)} disabled={!begun}>
                  {t('photo.finish')}
                </button>
                <button type="button" className="btn" onClick={hand.undo} disabled={!begun}>
                  {t('draw.undo')}
                </button>
                <button type="button" className="btn" onClick={hand.clear} disabled={!begun}>
                  {t('learn.restart')}
                </button>
              </>
            )}
          </div>
          <p className="photo-more">
            {!setting && (
              <button type="button" className="link-button" onClick={() => setSetting(true)}>
                {t('photo.dots')}
              </button>
            )}
            {another}
            <button type="button" className="link-button" onClick={onClose}>
              {t('photo.close')}
            </button>
          </p>
          {wrong}
        </div>
      )}
    </main>
  )
}
