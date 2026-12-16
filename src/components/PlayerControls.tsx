import { useI18n } from '../i18n'
import type { Player, Speed } from '../lib/usePlayer'

const SPEEDS: Speed[] = ['slow', 'normal', 'fast']

export function PlayerControls({ player }: { player: Player }) {
  const { t } = useI18n()
  return (
    <div className="player">
      <div className="button-row">
        <button type="button" className="btn btn-primary" onClick={player.playing ? player.pause : player.play}>
          {player.playing ? t('view.pause') : t('view.play')}
        </button>
        <button type="button" className="btn" onClick={player.restart}>
          {t('view.replay')}
        </button>
      </div>
      <input
        className="scrub"
        type="range"
        min={0}
        max={1000}
        value={Math.round(player.position * 1000)}
        onChange={(e) => player.seek(Number(e.target.value) / 1000)}
        aria-label={t('view.scrub')}
      />
      <div className="field">
        <span className="field-label" id="speed-label">
          {t('view.speed')}
        </span>
        <div className="segmented" role="group" aria-labelledby="speed-label">
          {SPEEDS.map((s) => (
            <button key={s} type="button" aria-pressed={player.speed === s} onClick={() => player.setSpeed(s)}>
              {t(`view.${s}`)}
            </button>
          ))}
        </div>
      </div>
    </div>
  )
}
