import { useEffect, useMemo, useState } from 'react'
import { FollowBoard } from '../components/FollowBoard'
import { useI18n } from '../i18n'
import { decodeKolam } from '../kolam/codec'
import { dotCount } from '../kolam/grid'
import type { Kolam } from '../kolam/grid'
import { HELPS, useFollow } from '../lib/useFollow'
import type { Help } from '../lib/useFollow'
import { Link } from '../router'

function Practice({ kolam, code }: { kolam: Kolam; code: string }) {
  const { t } = useI18n()
  const follow = useFollow(kolam)
  const [help, setHelp] = useState<Help>('full')
  const [showWay, setShowWay] = useState(false)
  const dots = dotCount(kolam.grid)

  // "Show me the way" fades by itself.
  useEffect(() => {
    if (!showWay) return
    const timer = setTimeout(() => setShowWay(false), 2600)
    return () => clearTimeout(timer)
  }, [showWay])

  const restart = (nextHelp: Help = help) => {
    follow.restart()
    setShowWay(false)
    setHelp(nextHelp)
  }

  const lessHelp = HELPS[HELPS.indexOf(help) + 1]
  const { done, seconds } = follow

  return (
    <main className="shell studio learn">
      <div className="studio-stage">
        <div className={done ? 'ground' : 'ground holds-finger'}>
          <FollowBoard
            kolam={kolam}
            follow={follow}
            help={help}
            showWay={showWay}
            label={t('learn.canvasLabel', { n: dots })}
            doneLabel={t('draw.canvasLabel', { n: dots })}
          />
        </div>
        <div className="stripes" aria-hidden="true" />
        <p className="hint" role="status">
          {done
            ? t('learn.onFloor')
            : follow.astray || follow.missed
              ? t('learn.astray')
              : follow.lifted
                ? t('learn.nextLoop')
                : t('learn.lead')}
        </p>
      </div>

      <div className="studio-panel">
        <h1 className="panel-title">{t('learn.title')}</h1>

        {done ? (
          <>
            <div className="notice is-good" role="status">
              <strong>
                {seconds === null ? t('learn.done') : seconds === 1 ? t('learn.doneOne') : t('learn.doneTime', { s: seconds })}
              </strong>
            </div>
            {lessHelp && (
              <button type="button" className="btn btn-primary btn-wide" onClick={() => restart(lessHelp)}>
                {t('learn.harder')}
              </button>
            )}
            <button type="button" className="btn btn-wide" onClick={() => restart()}>
              {t('learn.restart')}
            </button>
          </>
        ) : (
          <>
            <label className="range-row">
              <span>{t('learn.progress')}</span>
              <progress max={1} value={follow.progress} />
            </label>

            <div className="field">
              <span className="field-label" id="help-label">
                {t('learn.help')}
              </span>
              <div className="segmented segmented-wrap" role="group" aria-labelledby="help-label">
                {HELPS.map((h) => (
                  <button key={h} type="button" aria-pressed={help === h} onClick={() => setHelp(h)}>
                    {t(`learn.help.${h}`)}
                  </button>
                ))}
              </div>
            </div>

            <div className="button-row">
              <button type="button" className="btn" onClick={follow.forward}>
                {t('learn.step')}
              </button>
              <button type="button" className="btn" onClick={follow.back} disabled={follow.index === 0}>
                {t('learn.back')}
              </button>
              {help === 'none' && (
                <button type="button" className="btn" onClick={() => setShowWay(true)}>
                  {t('learn.hint')}
                </button>
              )}
            </div>

            <button type="button" className="btn btn-wide" onClick={() => restart()} disabled={follow.index === 0}>
              {t('learn.restart')}
            </button>
          </>
        )}

        <p>
          <Link to={`/k/${code}`} className="text-link">
            {t('wall.back')}
          </Link>
        </p>
      </div>
    </main>
  )
}

/**
 * /learn/:code — draw a kolam yourself by following its line with a finger.
 * The line only ever moves forward along the real stroke, so what you practise
 * here is the order a hand draws it in.
 */
export function LearnPage({ code }: { code: string }) {
  const { t } = useI18n()
  const kolam = useMemo(() => decodeKolam(code), [code])

  if (!kolam) {
    return (
      <main className="shell prose">
        <h1>{t('view.bad')}</h1>
        <p>{t('view.badHelp')}</p>
        <p>
          <Link to="/draw" className="btn btn-primary">
            {t('home.draw')}
          </Link>
        </p>
      </main>
    )
  }
  return <Practice kolam={kolam} code={code} />
}
