import { useCallback, useEffect, useMemo, useState } from 'react'
import type { ChangeEvent, KeyboardEvent } from 'react'
import { KolamSvg } from '../components/KolamSvg'
import { PhotoAligner } from '../components/PhotoAligner'
import { ShareBar } from '../components/ShareBar'
import { starters } from '../data/starters'
import { useI18n } from '../i18n'
import { decodeKolam, encodeKolam } from '../kolam/codec'
import { traceLoops } from '../kolam/engine'
import { cloneKolam, dotCount, edgeEnds, emptyKolam, makeGrid, validEdges } from '../kolam/grid'
import type { Grid, Kolam, ShapeKind } from '../kolam/grid'
import { makeOneStroke, randomKolam } from '../kolam/solver'
import { SYMS, orbit, symAllowed } from '../kolam/symmetry'
import type { Sym } from '../kolam/symmetry'
import { SAMPLE } from '../lib/sample'
import { usePhotoTrace } from '../lib/usePhotoTrace'
import { usePlayer } from '../lib/usePlayer'
import { Link, useRouter } from '../router'

const LIMITS: Record<'diamond' | 'square', { min: number; max: number; step: number }> = {
  diamond: { min: 3, max: 11, step: 2 },
  square: { min: 2, max: 9, step: 1 },
}

function startingKolam(code: string | undefined): Kolam {
  return (code && decodeKolam(code)) || decodeKolam(starters()[2].code)!
}

/** "1-3-5-3-1" for a diamond, "5 × 5" for a square. */
function layoutText(grid: Grid): string {
  if (grid.kind !== 'diamond') return `${grid.w} × ${grid.h}`
  const rows: number[] = []
  for (let n = 1; n <= grid.w; n += 2) rows.push(n)
  return [...rows, ...rows.slice(0, -1).reverse()].join('-')
}

export function DrawPage({ code }: { code?: string }) {
  const { t } = useI18n()
  const { navigate } = useRouter()
  const [kolam, setKolam] = useState<Kolam>(() => startingKolam(code))
  const [sym, setSym] = useState<Sym>('full')
  const [history, setHistory] = useState<Kolam[]>([])
  const [note, setNote] = useState<string | null>(null)
  const [lit, setLit] = useState<number | null>(null)

  const grid = kolam.grid
  const current = encodeKolam(kolam)
  const dots = dotCount(grid)
  const loops = useMemo(() => traceLoops(kolam).length, [kolam])
  const edges = useMemo(() => validEdges(grid), [grid])
  const litGroup = useMemo(() => (lit === null ? [] : orbit(grid, lit, sym)), [grid, lit, sym])
  const player = usePlayer(dots, current, false)
  const watching = player.progress !== undefined
  const trace = usePhotoTrace(grid)
  const aligning = trace.photo !== null && trace.phase === 'align'
  const tracing = trace.photo !== null && trace.phase === 'trace'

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

  // A kolam traced from a photo was seen on a real doorstep. Remember that for
  // this visit, so the "add to the gallery" page can tick the box for you.
  // Our sample picture is not a real doorstep, so it never counts as one.
  useEffect(() => {
    if (!tracing || trace.sample) return
    try {
      sessionStorage.setItem('vaasal.traced', current)
    } catch {
      // Storage can be blocked; the box is simply left for the person to tick.
    }
  }, [tracing, trace.sample, current])

  const commit = useCallback(
    (next: Kolam, message: string | null = null) => {
      setHistory((h) => [...h.slice(-59), kolam])
      setKolam(next)
      setNote(message)
    },
    [kolam],
  )

  const toggle = (e: number) => {
    const next = cloneKolam(kolam)
    const value = kolam.cross[e] ? 0 : 1
    for (const member of orbit(grid, e, sym)) next.cross[member] = value
    commit(next)
  }

  const onGapKey = (event: KeyboardEvent, e: number) => {
    if (event.key === 'Enter' || event.key === ' ') {
      event.preventDefault()
      toggle(e)
    }
  }

  const changeGrid = (kind: ShapeKind, size: number) => {
    const next = makeGrid(kind, size)
    const nextSym = symAllowed(next, sym) ? sym : 'quad'
    setSym(nextSym)
    // With a photo on the board the dots must stay bare, ready to be traced.
    commit(trace.photo ? emptyKolam(next) : randomKolam(next, nextSym))
  }

  const onPhoto = async (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same photo can be chosen again
    if (!file) return
    if (await trace.load(file)) commit(emptyKolam(grid))
  }

  // For anyone with no kolam near them: our practice picture, on the grid it needs.
  const trySample = async () => {
    const onGrid = grid.kind === SAMPLE.kind && grid.w === SAMPLE.size ? grid : makeGrid(SAMPLE.kind, SAMPLE.size)
    let picture: Blob
    try {
      const response = await fetch(SAMPLE.url)
      if (!response.ok) throw new Error(String(response.status))
      picture = await response.blob()
    } catch {
      setNote(t('photo.sampleBad'))
      return
    }
    if (!(await trace.load(picture, onGrid, true))) return
    if (!symAllowed(onGrid, sym)) setSym('quad')
    commit(emptyKolam(onGrid))
  }

  const kind = grid.kind === 'diamond' ? 'diamond' : 'square'
  const limit = LIMITS[kind]

  const switchShape = (to: 'diamond' | 'square') => {
    if (to === kind) return
    // Pick the size that keeps roughly the same number of dots.
    changeGrid(to, to === 'diamond' ? Math.min(9, Math.max(3, grid.w | 1)) : Math.min(7, Math.max(3, grid.w - 1)))
  }

  const join = () => {
    const { kolam: mended, changed, keptSymmetry } = makeOneStroke(kolam, sym)
    if (changed.length === 0) return
    commit(mended, t(keptSymmetry ? 'draw.joined' : 'draw.joinedBroke', { n: changed.length }))
  }

  const markerNames =
    kind === 'diamond'
      ? [t('photo.marker.top'), t('photo.marker.right'), t('photo.marker.bottom'), t('photo.marker.left')]
      : [t('photo.marker.tl'), t('photo.marker.tr'), t('photo.marker.br'), t('photo.marker.bl')]
  const placeMarkers = t(kind === 'diamond' ? 'photo.step2.diamond' : 'photo.step2.square')

  const undo = () => {
    const previous = history[history.length - 1]
    if (!previous) return
    setHistory((h) => h.slice(0, -1))
    setKolam(previous)
    setNote(null)
  }

  return (
    <main className="shell studio">
      <div className="studio-stage">
        {aligning && trace.photo ? (
          <div className="photo-stage">
            <PhotoAligner
              photo={trace.photo}
              corners={trace.corners}
              dots={trace.dots}
              names={markerNames}
              label={t('photo.alignLabel')}
              onChange={trace.setCorners}
            />
          </div>
        ) : (
          <div className={tracing ? 'ground is-tracing' : 'ground'}>
            <KolamSvg
              kolam={kolam}
              tint={loops > 1 && !tracing}
              progress={player.progress}
              label={t('draw.canvasLabel', { n: dots })}
              underlay={
                trace.flat && (
                  <image
                    className="trace-photo"
                    href={trace.flat.url}
                    x={trace.flat.x}
                    y={trace.flat.y}
                    width={trace.flat.width}
                    height={trace.flat.height}
                    opacity={trace.strength}
                    preserveAspectRatio="none"
                  />
                )
              }
            >
              {!watching && (
                <g className="gaps">
                  {edges.map((e) => {
                    const { x1, y1, x2, y2 } = edgeEnds(grid, e)
                    const cx = (x1 + x2) / 2
                    const cy = (y1 + y2) / 2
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
                          onClick={() => toggle(e)}
                          onKeyDown={(event) => onGapKey(event, e)}
                          onPointerEnter={() => setLit(e)}
                          onPointerLeave={() => setLit(null)}
                          onFocus={() => setLit(e)}
                          onBlur={() => setLit(null)}
                        />
                      </g>
                    )
                  })}
                </g>
              )}
            </KolamSvg>
          </div>
        )}
        <div className="stripes" aria-hidden="true" />
        <p className="hint">
          {aligning ? placeMarkers : tracing ? t('photo.traceHint') : t('draw.hint')}{' '}
          {/* Not while a photo is on the board: leaving the page would lose it. */}
          {!trace.photo && (
            <Link to="/help#draw" className="text-link">
              {t('help.link')}
            </Link>
          )}
        </p>
      </div>

      <div className="studio-panel">
        <h1 className="panel-title">{t('draw.title')}</h1>

        {aligning ? (
          <div className="notice">
            <strong>{t('photo.alignTitle')}</strong>
            <ol className="photo-steps">
              <li>{t('photo.step1')}</li>
              <li>{placeMarkers}</li>
              <li>{t('photo.step3')}</li>
            </ol>
          </div>
        ) : (
          <>
            <div className={`status ${loops === 1 ? 'is-one' : 'is-many'}`} role="status">
              <span className="status-mark" aria-hidden="true">
                {loops === 1 ? '✓' : loops}
              </span>
              <div>
                <strong>{loops === 1 ? t('draw.one') : t('draw.many', { n: loops })}</strong>
                <span>{note ?? (loops === 1 ? t('draw.oneNote') : tracing ? t('photo.traceHint') : t('draw.manyNote'))}</span>
              </div>
            </div>

            {loops > 1 && (
              <button type="button" className="btn btn-primary btn-wide" onClick={join}>
                {t('draw.join')}
              </button>
            )}
          </>
        )}

        {!aligning && (
          <div className="field">
            <span className="field-label">{t('photo.title')}</span>
            {tracing ? (
              <>
                <label className="range-row">
                  <span>{t('photo.opacity')}</span>
                  <input
                    type="range"
                    className="scrub"
                    min={0.15}
                    max={1}
                    step={0.05}
                    value={trace.strength}
                    onChange={(event) => trace.setStrength(Number(event.target.value))}
                  />
                </label>
                <div className="button-row">
                  <button type="button" className="btn" onClick={trace.realign}>
                    {t('photo.realign')}
                  </button>
                  <button type="button" className="btn" onClick={trace.remove}>
                    {t('photo.remove')}
                  </button>
                </div>
              </>
            ) : (
              <>
                <label className="btn btn-wide file-button">
                  {t('photo.pick')}
                  <input type="file" accept="image/*" onChange={(event) => void onPhoto(event)} />
                </label>
                <span className="form-help">{t('photo.private')}</span>
                <button type="button" className="btn btn-wide" onClick={() => void trySample()}>
                  {t('photo.sample')}
                </button>
                <span className="form-help">{t('photo.sampleHelp')}</span>
                {trace.failed && (
                  <p className="form-error" role="alert">
                    {t('photo.bad')}
                  </p>
                )}
              </>
            )}
          </div>
        )}

        <div className="field">
          <span className="field-label" id="dots-label">
            {t('draw.dots')}
          </span>
          <div className="segmented" role="group" aria-labelledby="dots-label">
            <button type="button" aria-pressed={kind === 'diamond'} onClick={() => switchShape('diamond')}>
              {t('draw.shape.diamond')}
            </button>
            <button type="button" aria-pressed={kind === 'square'} onClick={() => switchShape('square')}>
              {t('draw.shape.square')}
            </button>
          </div>
        </div>

        <div className="field">
          <span className="field-label">{t('draw.size')}</span>
          <div className="stepper">
            <button
              type="button"
              aria-label={t('draw.smaller')}
              disabled={grid.w <= limit.min}
              onClick={() => changeGrid(kind, grid.w - limit.step)}
            >
              −
            </button>
            <output>{layoutText(grid)}</output>
            <button
              type="button"
              aria-label={t('draw.bigger')}
              disabled={grid.w >= limit.max}
              onClick={() => changeGrid(kind, grid.w + limit.step)}
            >
              +
            </button>
          </div>
        </div>

        {aligning ? (
          <>
            <p className="form-error" role="alert">
              {!trace.usable && t('photo.crossed')}
            </p>
            <button type="button" className="btn btn-primary btn-wide" disabled={!trace.usable} onClick={trace.startTracing}>
              {t('photo.confirm')}
            </button>
            <button type="button" className="btn btn-wide" onClick={trace.remove}>
              {t('photo.remove')}
            </button>
          </>
        ) : (
          <>
            <div className="field">
              <span className="field-label" id="sym-label">
                {t('draw.symmetry')}
              </span>
              <div className="segmented segmented-wrap" role="group" aria-labelledby="sym-label">
                {SYMS.filter((s) => symAllowed(grid, s)).map((s) => (
                  <button key={s} type="button" aria-pressed={sym === s} onClick={() => setSym(s)}>
                    {t(`draw.sym.${s}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="button-row">
              <button type="button" className="btn" onClick={() => commit(randomKolam(grid, sym))}>
                {t('draw.surprise')}
              </button>
              <button type="button" className="btn" onClick={() => commit(emptyKolam(grid))}>
                {t('draw.clear')}
              </button>
              <button type="button" className="btn" onClick={undo} disabled={history.length === 0}>
                {t('draw.undo')}
              </button>
            </div>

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
          </>
        )}
      </div>
    </main>
  )
}
