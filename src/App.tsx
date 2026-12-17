import { Thoranam } from './components/Thoranam'
import { I18nProvider, useI18n } from './i18n'
import { REPO_URL } from './lib/links'
import { SessionProvider } from './lib/session'
import { AboutPage } from './pages/AboutPage'
import { DrawPage } from './pages/DrawPage'
import { GalleryPage } from './pages/GalleryPage'
import { HelpPage } from './pages/HelpPage'
import { HomePage } from './pages/HomePage'
import { LearnPage } from './pages/LearnPage'
import { PublishPage } from './pages/PublishPage'
import { ViewPage } from './pages/ViewPage'
import { Link, RouterProvider, matchPath, useRouter } from './router'

/** The top of the doorway: the leaf garland, the name, and the ways in. */
function Header() {
  const { t, lang, setLang } = useI18n()
  const { path } = useRouter()
  const inDraw = path.startsWith('/draw')
  return (
    <header className="top">
      <Thoranam />
      <div className="shell topbar">
        <Link to="/" className="brand" aria-label={t('brand.name')}>
          <span className="brand-ta" lang="ta">
            வாசல்
          </span>
          <span className="brand-en">Vaasal</span>
        </Link>
        {/* On a phone this row is fixed to the bottom of the screen. */}
        <nav className="nav-blocks" aria-label="Main">
          <Link to="/">{t('nav.home')}</Link>
          <Link to="/draw" aria-current={inDraw ? 'page' : undefined}>
            {t('nav.draw')}
          </Link>
          <Link to="/gallery">{t('nav.gallery')}</Link>
          <Link to="/help">{t('nav.help')}</Link>
        </nav>
        <button
          type="button"
          className="lang"
          lang={lang === 'en' ? 'ta' : 'en'}
          aria-label={t('lang.switchLabel')}
          onClick={() => setLang(lang === 'en' ? 'ta' : 'en')}
        >
          {t('lang.switch')}
        </button>
      </div>
    </header>
  )
}

function Routes() {
  const { path } = useRouter()
  const { t } = useI18n()
  if (path === '/') return <HomePage />
  if (path === '/draw') return <DrawPage />
  const draw = matchPath('/draw/:code', path)
  if (draw) return <DrawPage code={draw.code} />
  const view = matchPath('/k/:code', path)
  if (view) return <ViewPage code={view.code} />
  const learn = matchPath('/learn/:code', path)
  if (learn) return <LearnPage key={learn.code} code={learn.code} />
  const publish = matchPath('/publish/:code', path)
  if (publish) return <PublishPage code={publish.code} />
  if (path === '/gallery') return <GalleryPage />
  if (path === '/help') return <HelpPage />
  if (path === '/about') return <AboutPage />
  return (
    <main className="shell prose">
      <h1>{t('notfound.title')}</h1>
      <p>
        <Link to="/" className="btn btn-primary">
          {t('notfound.back')}
        </Link>
      </p>
    </main>
  )
}

function Footer() {
  const { t } = useI18n()
  return (
    <footer className="foot">
      <div className="stripes" aria-hidden="true" />
      <div className="shell foot-bar">
        <span>
          {t('footer.line')}{' '}
          <Link className="text-link" to="/about">
            {t('nav.about')}
          </Link>{' '}
          <a className="text-link" href={REPO_URL}>
            {t('footer.code')}
          </a>
        </span>
        <span>{t('brand.meaning')}</span>
      </div>
    </footer>
  )
}

/** `path` is only given when a page is built ahead of time (src/entry-server.tsx). */
export default function App({ path }: { path?: string }) {
  return (
    <I18nProvider>
      <RouterProvider initialPath={path}>
        <SessionProvider>
          <Header />
          <Routes />
          <Footer />
        </SessionProvider>
      </RouterProvider>
    </I18nProvider>
  )
}
