import { useMemo } from 'react'
import { KolamSvg } from '../components/KolamSvg'
import { PlayerControls } from '../components/PlayerControls'
import { ShareBar } from '../components/ShareBar'
import { useI18n } from '../i18n'
import { decodeKolam } from '../kolam/codec'
import { traceLoops } from '../kolam/engine'
import { dotCount } from '../kolam/grid'
import { usePlayer } from '../lib/usePlayer'
import { Link } from '../router'

export function ViewPage({ code }: { code: string }) {
  const { t } = useI18n()
  const kolam = useMemo(() => decodeKolam(code), [code])
  const dots = kolam ? dotCount(kolam.grid) : 0
  const loops = useMemo(() => (kolam ? traceLoops(kolam).length : 0), [kolam])
  const player = usePlayer(dots, code, true)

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

  const lines = loops === 1 ? t('view.oneLine') : t('view.nLines', { n: loops })

  return (
    <main className="shell studio">
      <div className="studio-stage">
        <div className="ground">
          <KolamSvg
            kolam={kolam}
            tint={loops > 1}
            progress={player.progress}
            label={t('draw.canvasLabel', { n: dots })}
          />
        </div>
        <div className="stripes" aria-hidden="true" />
      </div>
      <div className="studio-panel">
        <h1 className="panel-title">{t('view.title')}</h1>
        <p className="panel-lead">{t('view.sub')}</p>
        <p className="facts">{t('view.facts', { dots, lines })}</p>
        <PlayerControls player={player} />
        <Link to={`/learn/${code}`} className="btn btn-primary btn-wide">
          {t('learn.open')}
        </Link>
        <Link to={`/draw/${code}`} className="btn btn-wide">
          {t('view.remix')}
        </Link>
        <div className="field">
          <span className="field-label">{t('share.title')}</span>
          <ShareBar kolam={kolam} />
        </div>
      </div>
    </main>
  )
}
