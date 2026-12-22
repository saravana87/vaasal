import { useId } from 'react'
import { useI18n } from '../i18n'
import { makeGrid } from '../kolam/grid'
import type { Grid } from '../kolam/grid'

type Shape = 'diamond' | 'square' | 'hex'
const SHAPES: Shape[] = ['diamond', 'square', 'hex']
const LIMITS: Record<Shape, { min: number; max: number; step: number }> = {
  diamond: { min: 3, max: 11, step: 2 },
  square: { min: 2, max: 9, step: 1 },
  hex: { min: 3, max: 9, step: 2 },
}

/** How many dots are in each row, such as "1-3-5-3-1", or "5 × 5" when every row is the same. */
function layoutText(grid: Grid): string {
  if (grid.kind !== 'diamond' && grid.kind !== 'hex') return `${grid.w} × ${grid.h}`
  const rows = Array.from({ length: grid.h }, (_, y) => grid.dots.subarray(y * grid.w, (y + 1) * grid.w).reduce((n, d) => n + d, 0))
  return rows.join('-')
}

/** Choosing the dots: their shape, and how many. */
export function DotOptions({ grid, onChange }: { grid: Grid; onChange: (next: Grid) => void }) {
  const { t } = useI18n()
  const id = useId()
  const shape: Shape = grid.kind === 'rect' ? 'square' : grid.kind
  const limit = LIMITS[shape]

  const switchTo = (to: Shape) => {
    if (to === shape) return
    // Pick the size that keeps roughly the same number of dots.
    const size = to === 'square' ? grid.w - 1 : shape === 'square' ? grid.w | 1 : to === 'hex' ? grid.w - 2 : grid.w + 2
    onChange(makeGrid(to, Math.min(to === 'square' ? 7 : 9, Math.max(3, size))))
  }

  return (
    <>
      <div className="field">
        <span className="field-label" id={id}>
          {t('draw.dots')}
        </span>
        <div className="segmented" role="group" aria-labelledby={id}>
          {SHAPES.map((s) => (
            <button key={s} type="button" aria-pressed={shape === s} onClick={() => switchTo(s)}>
              {t(`draw.shape.${s}`)}
            </button>
          ))}
        </div>
      </div>
      <div className="field">
        <span className="field-label">{t('draw.size')}</span>
        <div className="stepper">
          <button
            type="button"
            aria-label={t('draw.smaller')}
            disabled={grid.w <= limit.min}
            onClick={() => onChange(makeGrid(shape, grid.w - limit.step))}
          >
            −
          </button>
          <output>{layoutText(grid)}</output>
          <button
            type="button"
            aria-label={t('draw.bigger')}
            disabled={grid.w >= limit.max}
            onClick={() => onChange(makeGrid(shape, grid.w + limit.step))}
          >
            +
          </button>
        </div>
      </div>
    </>
  )
}
