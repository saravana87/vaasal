import { useMemo } from 'react'
import { useI18n } from '../i18n'
import { decodeKolam } from '../kolam/codec'
import { dotCount } from '../kolam/grid'
import { Link } from '../router'
import { KolamSvg } from './KolamSvg'

export function KolamCard({ code }: { code: string }) {
  const { t } = useI18n()
  const kolam = useMemo(() => decodeKolam(code), [code])
  if (!kolam) return null
  const label = t('gallery.dotsLabel', { n: dotCount(kolam.grid) })
  return (
    <Link to={`/k/${code}`} className="card" aria-label={label}>
      <div className="ground ground-small">
        <KolamSvg kolam={kolam} />
      </div>
      <span className="card-caption">{label}</span>
    </Link>
  )
}
