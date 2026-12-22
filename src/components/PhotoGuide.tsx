import { useEffect, useRef } from 'react'
import type { ReactNode } from 'react'
import { useI18n } from '../i18n'

const GUIDE_STEPS = 4

/** On a phone, moves the page so this is at the top. On a wide screen, only if it is out of sight. */
function bringUp(el: HTMLElement) {
  const still = window.matchMedia('(prefers-reduced-motion: reduce)').matches
  const phone = window.matchMedia('(max-width: 860px)').matches
  el.scrollIntoView({ block: phone ? 'start' : 'nearest', behavior: still ? 'auto' : 'smooth' })
}

interface Props {
  /** 1 to GUIDE_STEPS. */
  step: number
  title: string
  /** What to do now. */
  todo: string
  /** What will be on the screen when it has worked. */
  expect: string
  /** The options this step needs. */
  children?: ReactNode
  /** The way on and the way back. */
  actions: ReactNode
}

/**
 * One step of tracing a kolam from a photo: what to do, what you will see, and
 * only the options that step needs. It sits above the board, so on a phone the
 * words, the options and the photo are on the screen together.
 */
export function PhotoGuide({ step, title, todo, expect, children, actions }: Props) {
  const { t } = useI18n()
  const box = useRef<HTMLElement | null>(null)

  // A new step starts at its own top, and is read out.
  useEffect(() => {
    const el = box.current
    if (!el) return
    el.focus({ preventScroll: true })
    bringUp(el)
  }, [step])

  const count = t('guide.count', { n: step, of: GUIDE_STEPS })
  return (
    <section className="guide" ref={box} tabIndex={-1} aria-label={`${count}. ${title}`}>
      <div className="guide-marks" aria-hidden="true">
        {Array.from({ length: GUIDE_STEPS }, (_, i) => (
          <i key={i} className={i < step ? 'is-reached' : ''} />
        ))}
      </div>
      <div className="guide-top">
        <h2 className="guide-title">{title}</h2>
        <span className="guide-count">{count}</span>
      </div>
      <p>{todo}</p>
      <p className="guide-expect">
        <strong>{t('guide.expect')}</strong> {expect}
      </p>
      {children}
      <div className="button-row">{actions}</div>
    </section>
  )
}

/** After the last step: the photo is put aside and the kolam is theirs. */
export function PhotoDone({ onBack, onClose }: { onBack: () => void; onClose: () => void }) {
  const { t } = useI18n()
  const box = useRef<HTMLDivElement | null>(null)

  useEffect(() => {
    if (box.current) bringUp(box.current)
  }, [])

  return (
    <div className="notice is-good guide-done" role="status" ref={box}>
      <strong>{t('guide.done')}</strong>
      <span>{t('guide.done.text', { button: t('draw.watch') })}</span>
      <div className="button-row">
        <button type="button" className="btn" onClick={onBack}>
          {t('guide.done.back')}
        </button>
        <button type="button" className="btn" onClick={onClose}>
          {t('guide.done.close')}
        </button>
      </div>
    </div>
  )
}
