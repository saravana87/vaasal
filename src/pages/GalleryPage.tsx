import { useEffect, useMemo, useState } from 'react'
import { KolamCard } from '../components/KolamCard'
import { KolamSvg } from '../components/KolamSvg'
import { starters } from '../data/starters'
import { useI18n } from '../i18n'
import { decodeKolam } from '../kolam/codec'
import { dotCount } from '../kolam/grid'
import { hasBackend } from '../lib/backend'
import { loadWall, removeKolam } from '../lib/gallery'
import type { WallKolam, WallResult } from '../lib/gallery'
import { useSession } from '../lib/session'
import { Link } from '../router'

/** One kolam from the wall, with who drew it and, for its owner, a way to take it down. */
function WallCard({ item, mine, onRemove }: { item: WallKolam; mine: boolean; onRemove: (id: number) => void }) {
  const { t } = useI18n()
  const kolam = useMemo(() => decodeKolam(item.code), [item.code])
  const [armed, setArmed] = useState(false)
  if (!kolam) return null
  const title = item.title || t('gallery.dotsLabel', { n: dotCount(kolam.grid) })
  const credit = [item.artist, item.place].filter(Boolean).join(' · ')
  return (
    <div className="card-wrap">
      <Link to={`/k/${item.code}`} className="card" aria-label={t('wall.cardLabel', { title, artist: credit })}>
        <div className="ground ground-small">
          <KolamSvg kolam={kolam} />
        </div>
        <span className="card-caption">
          <strong dir="auto">{title}</strong>
          <span dir="auto">{credit}</span>
        </span>
      </Link>
      {mine && (
        <button
          type="button"
          className="link-button card-remove"
          onClick={() => (armed ? onRemove(item.id) : setArmed(true))}
          onBlur={() => setArmed(false)}
        >
          {armed ? t('wall.removeSure') : t('wall.remove')}
        </button>
      )}
    </div>
  )
}

export function GalleryPage() {
  const { t } = useI18n()
  const { person, signOut } = useSession()
  const [wall, setWall] = useState<WallResult | null>(hasBackend ? null : { ok: false, reason: 'off' })
  const [removeFailed, setRemoveFailed] = useState(false)
  const me = person?.id

  useEffect(() => {
    if (!hasBackend) return
    let live = true
    void loadWall().then((result) => {
      if (live) setWall(result)
    })
    return () => {
      live = false
    }
    // Read again when someone signs in or out: an owner also sees their hidden rows.
  }, [me])

  const onRemove = async (id: number) => {
    setRemoveFailed(false)
    if (await removeKolam(id)) {
      setWall((now) => (now?.ok ? { ok: true, kolams: now.kolams.filter((k) => k.id !== id) } : now))
    } else setRemoveFailed(true)
  }

  const kolams = wall?.ok ? wall.kolams : []
  const doorsteps = kolams.filter((k) => k.fromDoorstep)
  const drawn = kolams.filter((k) => !k.fromDoorstep)
  const cards = (items: WallKolam[]) => (
    <div className="cards">
      {items.map((item) => (
        <WallCard key={item.id} item={item} mine={item.ownerId === me} onRemove={(id) => void onRemove(id)} />
      ))}
    </div>
  )

  return (
    <main className="shell page">
      <h1>{t('gallery.title')}</h1>
      <p className="lead">{t('gallery.lead')}</p>

      {person && (
        <p className="signed-in">
          {t('auth.signedInAs', { name: person.name || person.email })}
          {' · '}
          <button type="button" className="link-button" onClick={() => void signOut()}>
            {t('auth.signOut')}
          </button>
        </p>
      )}
      {removeFailed && (
        <p className="form-error" role="alert">
          {t('wall.removeFailed')}
        </p>
      )}

      <section className="section">
        <h2>{t('gallery.doorsteps')}</h2>
        {wall === null && (
          <p className="muted" role="status">
            {t('gallery.loading')}
          </p>
        )}
        {wall && !wall.ok && wall.reason === 'unreachable' && (
          <p className="notice" role="status">
            {t('gallery.resting')}
          </p>
        )}
        {wall && (wall.ok || wall.reason === 'off') && doorsteps.length === 0 && (
          <p className="muted">{t('gallery.doorstepsNote')}</p>
        )}
        {doorsteps.length > 0 && cards(doorsteps)}
      </section>

      {drawn.length > 0 && (
        <section className="section">
          <h2>{t('gallery.drawn')}</h2>
          <p className="muted">{t('gallery.drawnNote')}</p>
          {cards(drawn)}
        </section>
      )}

      <section className="section">
        <h2>{t('gallery.starters')}</h2>
        <p className="muted">{t('gallery.startersNote')}</p>
        <div className="cards">
          {starters().map((s) => (
            <KolamCard key={s.code} code={s.code} />
          ))}
        </div>
      </section>
    </main>
  )
}
