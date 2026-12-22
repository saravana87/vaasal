import { useEffect, useMemo } from 'react'
import type { ReactNode } from 'react'
import { DrawDemo, LearnDemo, SendDemo, TraceDemo } from '../components/Demos'
import { KolamSvg } from '../components/KolamSvg'
import { starters } from '../data/starters'
import { useI18n } from '../i18n'
import type { Key } from '../i18n'
import { decodeKolam, encodeKolam } from '../kolam/codec'
import { dailyKolam, indiaDate } from '../kolam/daily'
import { emptyKolam, hEdge, makeGrid } from '../kolam/grid'
import { Link } from '../router'

/** Tiny examples of the three things a kolam is made of, drawn by the same engine. */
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

function Lesson({ id, title, steps, demo, action }: { id: string; title: string; steps: string[]; demo: ReactNode; action: ReactNode }) {
  return (
    <section className="lesson" id={id}>
      <div className="lesson-words">
        <h2>{title}</h2>
        <ol>
          {steps.map((s) => (
            <li key={s}>{s}</li>
          ))}
        </ol>
        {action}
      </div>
      {demo}
    </section>
  )
}

const TROUBLE = ['line', 'match', 'fit', 'gallery', 'still'] as const
const WHO = ['learn', 'away', 'keep'] as const

/** /help — what Vaasal is for, and how to do each thing in it. */
export function HelpPage() {
  const { t } = useI18n()
  const examples = useExamples()
  const today = useMemo(() => encodeKolam(dailyKolam(indiaDate()).kolam), [])

  // Opened from elsewhere at one lesson, such as /help#trace.
  useEffect(() => {
    const id = window.location.hash.slice(1)
    if (id) document.getElementById(id)?.scrollIntoView()
  }, [])

  return (
    <main className="shell page help">
      <h1>{t('help.title')}</h1>
      <p className="lead">{t('home.what')}</p>

      <section className="who">
        <h2>{t('help.who')}</h2>
        <dl>
          {WHO.map((w) => (
            <div key={w}>
              <dt>{t(`help.who.${w}`)}</dt>
              <dd>{t(`help.who.${w}.text`)}</dd>
            </div>
          ))}
        </dl>
      </section>
      <div className="stripes" aria-hidden="true" />

      <Lesson
        id="learn"
        title={t('help.learn.title')}
        steps={[
          t('help.learn.1', { button: t('learn.open') }),
          t('help.learn.2'),
          t('help.learn.3'),
          t('help.learn.4', { button: t('learn.help.none') }),
        ]}
        demo={<LearnDemo />}
        action={
          <Link to={`/learn/${today}`} className="btn btn-primary">
            {t('help.learn.go')}
          </Link>
        }
      />
      <Lesson
        id="draw"
        title={t('help.draw.title')}
        steps={[
          t('help.draw.1', { button: t('draw.clear') }),
          t('help.draw.2'),
          t('help.draw.3', { button: t('draw.join') }),
          t('help.draw.4', { label: t('draw.symmetry'), button: t('draw.sym.none') }),
        ]}
        demo={<DrawDemo />}
        action={
          <Link to="/draw" className="btn btn-primary">
            {t('home.draw')}
          </Link>
        }
      />
      <Lesson
        id="trace"
        title={t('help.trace.title')}
        steps={[
          t('help.trace.1'),
          t('help.trace.2', { button: t('photo.pick') }),
          t('help.trace.3'),
          t('help.trace.4', { button: t('photo.confirm') }),
          t('help.trace.5', { button: t('guide.finish') }),
          t('help.trace.none', { button: t('photo.sample') }),
        ]}
        demo={<TraceDemo />}
        action={
          <>
            <p className="form-help">{t('photo.private')}</p>
            <Link to="/draw" className="btn btn-primary">
              {t('help.trace.go')}
            </Link>
          </>
        }
      />
      <Lesson
        id="send"
        title={t('help.send.title')}
        steps={[
          t('help.send.1', { a: t('share.whatsapp'), b: t('share.copy') }),
          t('help.send.2'),
          t('help.send.3', { button: t('share.wall') }),
        ]}
        demo={<SendDemo />}
        action={
          <Link to="/gallery" className="btn btn-primary">
            {t('home.galleryLink')}
          </Link>
        }
      />
      <div className="stripes" aria-hidden="true" />

      <section className="section">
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

      <section className="section" id="trouble">
        <h2>{t('help.trouble')}</h2>
        <dl className="trouble">
          {TROUBLE.map((q) => (
            <div key={q}>
              <dt>{t(`help.trouble.${q}` as Key)}</dt>
              <dd>{t(`help.trouble.${q}.text` as Key, { button: t('help.show') })}</dd>
            </div>
          ))}
        </dl>
      </section>
      <p>
        <Link to="/about" className="text-link">
          {t('about.title')}
        </Link>
      </p>
    </main>
  )
}
