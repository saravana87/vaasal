import { useId, useMemo, useState } from 'react'
import type { FormEvent } from 'react'
import { AuthForm } from '../components/AuthForm'
import { KolamSvg } from '../components/KolamSvg'
import { useI18n } from '../i18n'
import { decodeKolam } from '../kolam/codec'
import { traceLoops } from '../kolam/engine'
import { dotCount } from '../kolam/grid'
import { LIMITS, publishKolam } from '../lib/gallery'
import type { PublishProblem } from '../lib/gallery'
import { useSession } from '../lib/session'
import type { Person } from '../lib/session'
import { Link } from '../router'

function PublishForm({ code, person }: { code: string; person: Person }) {
  const { t } = useI18n()
  const { signOut } = useSession()
  const [artist, setArtist] = useState(person.name.slice(0, LIMITS.artist))
  const [title, setTitle] = useState('')
  const [place, setPlace] = useState('')
  // A kolam just traced from a photo in the studio was seen on a real doorstep.
  const [fromDoorstep, setFromDoorstep] = useState(() => {
    try {
      return sessionStorage.getItem('vaasal.traced') === code
    } catch {
      return false
    }
  })
  const [busy, setBusy] = useState(false)
  const [problem, setProblem] = useState<PublishProblem | null>(null)
  const [done, setDone] = useState(false)
  const id = useId()

  const onSubmit = async (event: FormEvent) => {
    event.preventDefault()
    if (busy) return
    setBusy(true)
    setProblem(null)
    const result = await publishKolam({ code, artist, title, place, fromDoorstep })
    setBusy(false)
    if (result.ok) setDone(true)
    else setProblem(result.reason)
  }

  if (done) {
    return (
      <>
        <div className="notice is-good" role="status">
          <strong>{t('wall.done')}</strong>
        </div>
        <Link to="/gallery" className="btn btn-primary btn-wide">
          {t('wall.see')}
        </Link>
      </>
    )
  }

  const optional = <span className="form-optional">{t('wall.optional')}</span>

  return (
    <form className="form" onSubmit={onSubmit}>
      <div className="form-field">
        <label htmlFor={`${id}-artist`}>{t('wall.artist')}</label>
        <input
          id={`${id}-artist`}
          className="input"
          value={artist}
          onChange={(e) => setArtist(e.target.value)}
          maxLength={LIMITS.artist}
          aria-describedby={`${id}-artist-help`}
          dir="auto"
          required
        />
        <span id={`${id}-artist-help`} className="form-help">
          {t('wall.artistHelp')}
        </span>
      </div>

      <div className="form-field">
        <label htmlFor={`${id}-title`}>
          {t('wall.name')} {optional}
        </label>
        <input
          id={`${id}-title`}
          className="input"
          value={title}
          onChange={(e) => setTitle(e.target.value)}
          maxLength={LIMITS.title}
          dir="auto"
        />
      </div>

      <div className="form-field">
        <label htmlFor={`${id}-place`}>
          {t('wall.place')} {optional}
        </label>
        <input
          id={`${id}-place`}
          className="input"
          value={place}
          onChange={(e) => setPlace(e.target.value)}
          maxLength={LIMITS.place}
          autoComplete="address-level2"
          dir="auto"
        />
      </div>

      <label className="check">
        <input type="checkbox" checked={fromDoorstep} onChange={(e) => setFromDoorstep(e.target.checked)} />
        <span>{t('wall.doorstep')}</span>
        <small className="form-help">{t('wall.doorstepHelp')}</small>
      </label>

      <p className="form-error" role="alert">
        {problem && t(`wall.err.${problem}`)}
      </p>

      <button type="submit" className="btn btn-primary btn-wide" disabled={busy || !artist.trim()}>
        {busy ? t('wall.sending') : t('wall.submit')}
      </button>

      <p className="signed-in">
        {t('auth.signedInAs', { name: person.name || person.email })}
        {' · '}
        <button type="button" className="link-button" onClick={() => void signOut()}>
          {t('auth.signOut')}
        </button>
      </p>
    </form>
  )
}

/** /publish/:code — put one kolam on the public wall. */
export function PublishPage({ code }: { code: string }) {
  const { t } = useI18n()
  const { status, person } = useSession()
  const kolam = useMemo(() => decodeKolam(code), [code])
  const loops = useMemo(() => (kolam ? traceLoops(kolam).length : 0), [kolam])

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

  let body
  if (status === 'in' && person) body = <PublishForm code={code} person={person} />
  else if (status === 'out') body = <AuthForm />
  else if (status === 'off' || status === 'unreachable') {
    body = (
      <div className="notice" role="status">
        <strong>{t('wall.off')}</strong>
        <span>{t('wall.offHelp')}</span>
      </div>
    )
  } else {
    body = (
      <p className="muted" role="status">
        {t('wall.checking')}
      </p>
    )
  }

  return (
    <main className="shell studio">
      <div className="studio-stage">
        <div className="ground">
          <KolamSvg kolam={kolam} tint={loops > 1} label={t('draw.canvasLabel', { n: dotCount(kolam.grid) })} />
        </div>
        <div className="stripes" aria-hidden="true" />
      </div>
      <div className="studio-panel">
        <h1 className="panel-title">{t('wall.title')}</h1>
        <p className="panel-lead">{t('wall.lead')}</p>
        {body}
        <p>
          <Link to={`/k/${code}`} className="text-link">
            {t('wall.back')}
          </Link>
        </p>
      </div>
    </main>
  )
}
