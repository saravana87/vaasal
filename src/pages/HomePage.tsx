import { useMemo } from 'react'
import { FollowBoard } from '../components/FollowBoard'
import { KolamCard } from '../components/KolamCard'
import { KolamSvg } from '../components/KolamSvg'
import { starters } from '../data/starters'
import { useI18n } from '../i18n'
import { decodeKolam, encodeKolam } from '../kolam/codec'
import { dailyKolam, indiaDate } from '../kolam/daily'
import { dotCount, emptyKolam, hEdge, makeGrid } from '../kolam/grid'
import { dateParts, seasonOf } from '../lib/season'
import { useFollow } from '../lib/useFollow'
import { Link } from '../router'

/** Tiny live examples for the three steps, drawn by the same engine. */
function useExamples() {
  return useMemo(() => {
    const dots = emptyKolam(makeGrid('diamond', 3))
    const curl = emptyKolam(makeGrid('rect', 2, 1))
    const cross = emptyKolam(makeGrid('rect', 2, 1))
    cross.cross[hEdge(cross.grid, 0, 0)] = 1
    const one = decodeKolam(starters()[0].code)!
    return { dots, curl, cross, one }
  }, [])
}

/**
 * The opening screen is the doorstep itself: today's kolam on the red ground,
 * with a yellow dot where a finger goes. A visitor is drawing within seconds,
 * before reading anything about what the site is.
 */
export function HomePage() {
  const { t, lang } = useI18n()
  const date = indiaDate()
  const today = useMemo(() => dailyKolam(date).kolam, [date])
  const code = encodeKolam(today)
  const dots = dotCount(today.grid)
  const follow = useFollow(today)
  const examples = useExamples()
  // A page built ahead of time is read on later days, so it carries no date.
  const day = typeof window === 'undefined' ? null : dateParts(date, lang)
  const season = seasonOf(date)
  const { done, seconds } = follow

  return (
    <main>
      <section className="doorway">
        <div className="shell doorway-grid">
          <div className="doorway-side">
            {day && (
              <p className="datebox">
                <span className="datebox-day">{day.day}</span>
                <span className="datebox-rest">
                  {season && <span className="datebox-season">{t(`season.${season}`)}</span>}
                  <span>{day.month}</span>
                  <span>{day.weekday}</span>
                </span>
              </p>
            )}
            <h1>{t('home.today')}</h1>
            <p className="doorway-say" role="status">
              {!done
                ? follow.lifted
                  ? t('learn.nextLoop')
                  : t('home.follow')
                : seconds === null
                  ? t('learn.done')
                  : seconds === 1
                    ? t('learn.doneOne')
                    : t('learn.doneTime', { s: seconds })}
            </p>
            <p className="doorway-what">{done ? t('learn.onFloor') : t('home.what')}</p>
            <div className="button-row">
              {done ? (
                <>
                  <Link to={`/k/${code}`} className="btn btn-primary btn-large">
                    {t('home.send')}
                  </Link>
                  <Link to={`/learn/${code}`} className="btn btn-large">
                    {t('home.practise')}
                  </Link>
                </>
              ) : (
                <Link to={`/k/${code}`} className="btn btn-large">
                  {t('home.replay')}
                </Link>
              )}
              <Link to="/draw" className="btn btn-large">
                {t('home.draw')}
              </Link>
            </div>
          </div>
          <div className="doorway-board">
            <div className="ground">
              <FollowBoard
                kolam={today}
                follow={follow}
                help="full"
                label={t('learn.canvasLabel', { n: dots })}
                doneLabel={t('home.today')}
              />
            </div>
          </div>
        </div>
      </section>
      <div className="stripes" aria-hidden="true" />

      <section className="shell section">
        <h2>{t('home.how')}</h2>
        <ol className="steps">
          <li>
            <div className="ground ground-small dots-only">
              <KolamSvg kolam={examples.dots} />
            </div>
            <h3>{t('home.step1.title')}</h3>
            <p>{t('home.step1.text')}</p>
          </li>
          <li>
            <div className="ground ground-small ground-split">
              <KolamSvg kolam={examples.cross} />
              <KolamSvg kolam={examples.curl} />
            </div>
            <h3>{t('home.step2.title')}</h3>
            <p>{t('home.step2.text')}</p>
          </li>
          <li>
            <div className="ground ground-small">
              <KolamSvg kolam={examples.one} />
            </div>
            <h3>{t('home.step3.title')}</h3>
            <p>{t('home.step3.text')}</p>
          </li>
        </ol>
      </section>

      <section className="shell section">
        <div className="section-head">
          <h2>{t('home.galleryTitle')}</h2>
          <Link to="/gallery" className="text-link">
            {t('home.galleryLink')}
          </Link>
        </div>
        <div className="cards">
          {starters()
            .slice(2, 8)
            .map((s) => (
              <KolamCard key={s.code} code={s.code} />
            ))}
        </div>
      </section>
    </main>
  )
}
