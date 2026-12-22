import { useCallback, useEffect, useMemo, useRef, useState } from 'react'
import type { KeyboardEvent, PointerEvent } from 'react'
import { DotOptions } from '../components/DotOptions'
import { KolamSvg } from '../components/KolamSvg'
import { PhotoButton } from '../components/PhotoButton'
import { PhotoDraw } from '../components/PhotoDraw'
import { ShareBar } from '../components/ShareBar'
import { starters } from '../data/starters'
import { useI18n } from '../i18n'
import { decodeKolam, encodeKolam } from '../kolam/codec'
import { traceLoops } from '../kolam/engine'
import { boardSize, dotCount, edgeEnds, edgeMiddle, emptyKolam, validEdges } from '../kolam/grid'
import type { Grid, Kolam } from '../kolam/grid'
import { makeOneStroke, randomKolam } from '../kolam/solver'
import { gapAt, gapsAlong, setGaps } from '../kolam/stroke'
import { SYMS, orbit, symAllowed, symmetryOf } from '../kolam/symmetry'
import type { Sym } from '../kolam/symmetry'
import { boardPoint, pathOf } from '../lib/boardPoint'
import { readPhoto } from '../lib/photo'
import type { PhotoKolam } from '../lib/photo'
import { SAMPLE } from '../lib/sample'
import { usePlayer } from '../lib/usePlayer'
import { Link, useRouter } from '../router'

function startingKolam(code: string | undefined): Kolam {
  return (code && decodeKolam(code)) || decodeKolam(starters()[2].code)!
}

/** A finger on the board: what it is drawing, and the kolam as it was and as it has become. */
interface Stroke {
  /** Crossing or not: set by the first gap it meets, then the same for the whole stroke. */
  value: 0 | 1 | null
  at: [number, number]
  began: Kolam
  now: Kolam
}

/**
 * A kolam drawn from a photo was seen on a real doorstep. Remember that for
 * this visit, so the "add to the gallery" page can tick the box for you.
 */
function rememberDoorstep(code: string) {
  try {
    sessionStorage.setItem('vaasal.traced', code)
  } catch {
    // Storage can be blocked; the box is simply left for the person to tick.
  }
}

export function DrawPage({ code }: { code?: string }) {
  const { t } = useI18n()
  const { navigate } = useRouter()
  const [kolam, setKolam] = useState<Kolam>(() => startingKolam(code))
  const [sym, setSym] = useState<Sym>('full')
  const [history, setHistory] = useState<Kolam[]>([])
  const [note, setNote] = useState<string | null>(null)
  const [lit, setLit] = useState<number | null>(null)
  /** The options are folded away on a phone, so the board stays in view. */
  const [open, setOpen] = useState(false)
  /** The photo being drawn from. `sample` marks our practice picture, which is not a real doorstep. */
  const [photo, setPhoto] = useState<(PhotoKolam & { sample: boolean; opened: number }) | null>(null)
  const [opening, setOpening] = useState(false)
  const [photoNote, setPhotoNote] = useState<string | null>(null)
  const stroke = useRef<Stroke | null>(null)
  const touchedAt = useRef(-Infinity)

  const grid = kolam.grid
  const current = encodeKolam(kolam)
  const dots = dotCount(grid)
  const [across, down] = boardSize(grid)
  const loops = useMemo(() => traceLoops(kolam).length, [kolam])
  const edges = useMemo(() => validEdges(grid), [grid])
  const litGroup = useMemo(() => (lit === null ? [] : orbit(grid, lit, sym)), [grid, lit, sym])
  const player = usePlayer(dots, current, false)
  const watching = player.progress !== undefined

  // Keep the address in step with the drawing, so a reload or a copied
  // address brings back the same kolam.
  useEffect(() => {
    navigate(`/draw/${current}`, { replace: true })
  }, [current, navigate])

  // Back and forward buttons, or a link opened while already on this page.
  useEffect(() => {
    if (!code || code === current) return
    const next = decodeKolam(code)
    if (next) setKolam(next)
    // Only react to the address changing, not to every edit.
    // eslint-disable-next-line react-hooks/exhaustive-deps
  }, [code])

  const commit = useCallback(
    (next: Kolam, message: string | null = null) => {
      setHistory((h) => [...h.slice(-59), kolam])
      setKolam(next)
      setNote(message)
    },
    [kolam],
  )

  const toggle = (e: number) => commit(setGaps(kolam, [e], kolam.cross[e] ? 0 : 1, sym))

  /** Draws the gaps a finger has just met. The whole stroke is one step to undo. */
  const paint = (gaps: number[]) => {
    const s = stroke.current
    if (!s || gaps.length === 0) return
    if (s.value === null) s.value = s.now.cross[gaps[0]] ? 0 : 1
    setLit(gaps[gaps.length - 1])
    const next = setGaps(s.now, gaps, s.value, sym)
    if (next === s.now) return
    if (s.now === s.began) {
      const { began } = s
      setHistory((h) => [...h.slice(-59), began])
      setNote(null)
    }
    s.now = next
    setKolam(next)
  }

  const onTouchDown = (event: PointerEvent<SVGGElement>) => {
    if (!event.isPrimary || event.button !== 0) return
    const at = boardPoint(event.currentTarget, event.clientX, event.clientY)
    if (!at) return
    try {
      event.currentTarget.setPointerCapture(event.pointerId)
    } catch {
      // Not every pointer can be captured; drawing still works while over the board.
    }
    touchedAt.current = performance.now()
    stroke.current = { value: null, at, began: kolam, now: kolam }
    const gap = gapAt(grid, edges, at)
    if (gap !== null) paint([gap])
  }

  const onTouchMove = (event: PointerEvent<SVGGElement>) => {
    if (!event.isPrimary || !stroke.current) return
    for (const e of pathOf(event.nativeEvent)) {
      const to = boardPoint(event.currentTarget, e.clientX, e.clientY)
      if (!to) continue
      paint(gapsAlong(grid, edges, stroke.current.at, to))
      stroke.current.at = to
    }
  }

  const onTouchEnd = () => {
    if (!stroke.current) return
    stroke.current = null
    touchedAt.current = performance.now()
    setLit(null)
  }

  /** A click with no touch or mouse press before it comes from a screen reader. The rest are already drawn. */
  const onGapClick = (e: number) => {
    if (performance.now() - touchedAt.current > 700) toggle(e)
  }

  const onGapKey = (event: KeyboardEvent, e: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggle(e)
    }
  }

  const changeGrid = (next: Grid) => {
    const nextSym = symAllowed(next, sym) ? sym : 'quad'
    setSym(nextSym)
    commit(randomKolam(next, nextSym))
  }

  const lookAt = async (picture: () => Promise<Blob>, sample: boolean) => {
    setPhotoNote(null)
    setOpening(true)
    let file: Blob
    try {
      file = await picture()
    } catch {
      setPhotoNote(t('photo.sampleBad'))
      setOpening(false)
      return
    }
    try {
      setPhoto({ ...(await readPhoto(file)), sample, opened: Date.now() })
    } catch {
      setPhotoNote(t('photo.bad'))
    } finally {
      setOpening(false)
    }
  }

  const onPhoto = (file: File) => void lookAt(async () => file, false)

  // For anyone with no kolam near them: our practice picture.
  const onSample = () =>
    void lookAt(async () => {
      const response = await fetch(SAMPLE.url)
      if (!response.ok) throw new Error(String(response.status))
      return response.blob()
    }, true)

  const onDrawn = (next: Kolam, fromPhoto: boolean) => {
    if (fromPhoto && !photo?.sample) rememberDoorstep(encodeKolam(next))
    commit(next)
    setSym(symmetryOf(next))
  }

  const join = () => {
    const { kolam: mended, changed, keptSymmetry } = makeOneStroke(kolam, sym)
    if (changed.length === 0) return
    commit(mended, t(keptSymmetry ? 'draw.joined' : 'draw.joinedBroke', { n: changed.length }))
  }

  const undo = () => {
    const previous = history[history.length - 1]
    if (!previous) return
    setHistory((h) => h.slice(0, -1))
    setKolam(previous)
    setNote(null)
  }

  if (photo) {
    return (
      <PhotoDraw
        key={photo.opened}
        photo={photo}
        onDone={onDrawn}
        onClose={() => setPhoto(null)}
        another={<PhotoButton className="link-button" label={t('photo.another')} busy={opening} onFile={onPhoto} />}
        note={photoNote}
      />
    )
  }

  return (
    <main className="shell studio draw">
      <div className="studio-top">
        <h1 className="panel-title">{t('draw.title')}</h1>
        <div className="photo-pick">
          <PhotoButton className="btn btn-wide" label={t('photo.pick')} busy={opening} onFile={onPhoto} />
          {photoNote ? (
            <p className="form-error" role="alert">
              {photoNote}
            </p>
          ) : (
            <p className="form-help">
              {t('photo.private')}{' '}
              <button type="button" className="link-button" disabled={opening} onClick={onSample}>
                {t('photo.sample')}
              </button>
            </p>
          )}
        </div>
        <div className="button-row">
          <button
            type="button"
            className="btn options-toggle"
            aria-expanded={open}
            aria-controls="draw-options"
            onClick={() => setOpen((was) => !was)}
          >
            {t('draw.options')} <span aria-hidden="true">{open ? '−' : '+'}</span>
          </button>
          <button type="button" className="btn" onClick={undo} disabled={history.length === 0}>
            {t('draw.undo')}
          </button>
          <button type="button" className="btn" onClick={() => commit(emptyKolam(grid))}>
            {t('draw.clear')}
          </button>
        </div>
        <div id="draw-options" className={open ? 'options is-open' : 'options'}>
          <DotOptions grid={grid} onChange={changeGrid} />
          <div className="field">
            <span className="field-label" id="sym-label">
              {t('draw.symmetry')}
            </span>
            <div className="segmented segmented-wrap" role="group" aria-labelledby="sym-label">
              {SYMS.filter((s) => symAllowed(grid, s)).map((s) => (
                <button key={s} type="button" aria-pressed={sym === s} onClick={() => setSym(s)}>
                  {t(s === 'full' && grid.sides === 6 ? 'draw.sym.full6' : `draw.sym.${s}`)}
                </button>
              ))}
            </div>
          </div>
          <button type="button" className="btn" onClick={() => commit(randomKolam(grid, sym))}>
            {t('draw.surprise')}
          </button>
        </div>
      </div>

      <div className="studio-stage">
        <div className={watching ? 'ground' : 'ground holds-finger'}>
          <KolamSvg kolam={kolam} tint={loops > 1} progress={player.progress} label={t('draw.canvasLabel', { n: dots })}>
            {!watching && (
              <g
                className="gaps"
                onPointerDown={onTouchDown}
                onPointerMove={onTouchMove}
                onPointerUp={onTouchEnd}
                onPointerCancel={onTouchEnd}
              >
                <rect className="gap-pad" x={-1} y={-1} width={across + 2} height={down + 2} />
                {edges.map((e) => {
                  const { x1, y1, x2, y2 } = edgeEnds(grid, e)
                  const [cx, cy] = edgeMiddle(grid, e)
                  const on = kolam.cross[e] === 1
                  const classes = ['gap', on ? 'is-cross' : '', litGroup.includes(e) ? 'is-lit' : ''].join(' ')
                  return (
                    <g key={e} className={classes}>
                      <circle className="gap-ring" cx={cx} cy={cy} r={0.2} />
                      <circle className="gap-mark" cx={cx} cy={cy} r={0.034} />
                      <circle
                        className="gap-hit"
                        cx={cx}
                        cy={cy}
                        r={0.3}
                        tabIndex={0}
                        role="button"
                        aria-pressed={on}
                        aria-label={`${t('draw.gap', { r1: y1 + 1, c1: x1 + 1, r2: y2 + 1, c2: x2 + 1 })}: ${t(on ? 'draw.gapCross' : 'draw.gapTurn')}`}
                        onClick={() => onGapClick(e)}
                        onKeyDown={(event) => onGapKey(event, e)}
                        onPointerEnter={() => setLit(e)}
                        onPointerLeave={() => setLit(null)}
                        // For the keyboard only: after a tap the ring would stay lit.
                        onFocus={(event) => event.currentTarget.matches(':focus-visible') && setLit(e)}
                        onBlur={() => setLit(null)}
                      />
                    </g>
                  )
                })}
              </g>
            )}
          </KolamSvg>
        </div>
        <div className="stripes" aria-hidden="true" />
        <p className="hint">
          {t('draw.hint')}{' '}
          <Link to="/help#draw" className="text-link">
            {t('help.link')}
          </Link>
        </p>
      </div>

      <div className="studio-panel">
        <div className={`status ${loops === 1 ? 'is-one' : 'is-many'}`} role="status">
          <span className="status-mark" aria-hidden="true">
            {loops === 1 ? '✓' : loops}
          </span>
          <div>
            <strong>{loops === 1 ? t('draw.one') : t('draw.many', { n: loops })}</strong>
            <span>{note ?? t(loops === 1 ? 'draw.oneNote' : 'draw.manyNote')}</span>
          </div>
        </div>

        {loops > 1 && (
          <button type="button" className="btn btn-primary btn-wide" onClick={join}>
            {t('draw.join')}
          </button>
        )}
        <div className="button-row button-row-even">
          <button type="button" className="btn" onClick={watching ? player.finish : player.restart}>
            {watching ? t('draw.stop') : t('draw.watch')}
          </button>
          <Link to={`/learn/${current}`} className="btn">
            {t('learn.open')}
          </Link>
        </div>

        <div className="field">
          <span className="field-label">{t('share.title')}</span>
          <ShareBar kolam={kolam} />
        </div>
      </div>
    </main>
  )
}
