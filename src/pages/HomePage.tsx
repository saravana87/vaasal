import { useMemo } from 'react'
import { FollowBoard } from '../components/FollowBoard'
import { KolamCard } from '../components/KolamCard'
import { starters } from '../data/starters'
import { useI18n } from '../i18n'
import { encodeKolam } from '../kolam/codec'
import { dailyKolam, indiaDate } from '../kolam/daily'
import { dotCount } from '../kolam/grid'
import { dateParts, seasonOf } from '../lib/season'
import { useFollow } from '../lib/useFollow'
import { Link } from '../router'

const DOINGS = ['learn', 'draw', 'trace', 'send'] as const

/**
 * The opening screen says what Vaasal is for in a few plain sentences, then
 * hands over today's kolam on the red ground, with a yellow dot where a finger
 * goes.
 */
export function HomePage() {
  const { t, lang } = useI18n()
  const date = indiaDate()
  const today = useMemo(() => dailyKolam(date).kolam, [date])
  const code = encodeKolam(today)
  const dots = dotCount(today.grid)
  const follow = useFollow(today)
  // A page built ahead of time is read on later days, so it carries no date.
  const day = typeof window === 'undefined' ? null : dateParts(date, lang)
  const season = seasonOf(date)
  const { done, seconds } = follow

  return (
    <main>
      <section className="doorway">
        <div className="shell doorway-grid">
          <div className="doorway-side">
            <h1>{t('home.title')}</h1>
            <p className="doorway-what">{t('home.what')}</p>
            <p className="datebox">
              {day && <span className="datebox-day">{day.day}</span>}
              <span className="datebox-rest">
                <span>{t('home.today')}</span>
                {day && (
                  <span>
                    {day.month}, {day.weekday}
                  </span>
                )}
              </span>
              {day && season && <span className="datebox-season">{t(`season.${season}`)}</span>}
            </p>
            <p className="doorway-say" role="status">
              {!done
                ? follow.astray || follow.missed
                  ? t('learn.astray')
                  : follow.lifted
                    ? t('learn.nextLoop')
                    : t('home.follow')
                : `${seconds === null ? t('learn.done') : seconds === 1 ? t('learn.doneOne') : t('learn.doneTime', { s: seconds })} ${t('learn.onFloor')}`}
            </p>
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
                <>
                  <Link to="/help" className="btn btn-primary btn-large">
                    {t('home.help')}
                  </Link>
                  <Link to={`/k/${code}`} className="btn btn-large">
                    {t('home.replay')}
                  </Link>
                </>
              )}
            </div>
          </div>
          <div className="doorway-board">
            {/* Someone only passing by can still scroll here. Once the line is begun, the board holds the finger. */}
            <div className={follow.index > 0 && !done ? 'ground holds-finger' : 'ground'}>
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
        <h2>{t('home.do')}</h2>
        <ul className="doings">
          {DOINGS.map((d) => (
            <li key={d}>
              <h3>{t(`home.do.${d}`)}</h3>
              <p>{t(`home.do.${d}.text`)}</p>
              <Link to={`/help#${d}`} className="text-link">
                {t('home.do.how')}
              </Link>
            </li>
          ))}
        </ul>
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
