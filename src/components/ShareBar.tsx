import { useEffect, useState } from 'react'
import { useI18n } from '../i18n'
import { encodeKolam } from '../kolam/codec'
import type { Kolam } from '../kolam/grid'
import { hasBackend } from '../lib/backend'
import { copyText, downloadBlob, kolamLink, kolamPng, whatsappLink } from '../lib/share'
import { Link } from '../router'

export function ShareBar({ kolam }: { kolam: Kolam }) {
  const { t } = useI18n()
  const [copied, setCopied] = useState(false)
  const [busy, setBusy] = useState(false)
  const [error, setError] = useState<string | null>(null)
  const canShare = typeof navigator !== 'undefined' && typeof navigator.share === 'function'

  useEffect(() => {
    if (!copied) return
    const timer = setTimeout(() => setCopied(false), 2200)
    return () => clearTimeout(timer)
  }, [copied])

  const link = () => kolamLink(kolam)

  const onCopy = async () => {
    setError(null)
    if (await copyText(link())) setCopied(true)
    else setError(link())
  }

  const onShare = async () => {
    try {
      await navigator.share({ title: t('brand.name'), text: t('share.text'), url: link() })
    } catch {
      // The person closed the share sheet; nothing to do.
    }
  }

  const onPicture = async () => {
    setBusy(true)
    setError(null)
    try {
      downloadBlob(await kolamPng(kolam), `kolam-${encodeKolam(kolam)}.png`)
    } catch (e) {
      setError(e instanceof Error ? e.message : String(e))
    } finally {
      setBusy(false)
    }
  }

  return (
    <div className="share">
      <div className="button-row">
        {canShare && (
          <button type="button" className="btn" onClick={onShare}>
            {t('share.native')}
          </button>
        )}
        <a className="btn" href={whatsappLink(t('share.text'), link())} target="_blank" rel="noreferrer">
          {t('share.whatsapp')}
        </a>
        <button type="button" className="btn" onClick={onCopy}>
          {copied ? t('share.copied') : t('share.copy')}
        </button>
        <button type="button" className="btn" onClick={onPicture} disabled={busy}>
          {t('share.picture')}
        </button>
        {hasBackend && (
          <Link className="btn" to={`/publish/${encodeKolam(kolam)}`}>
            {t('share.wall')}
          </Link>
        )}
      </div>
      <p className="share-status" role="status">
        {error}
      </p>
    </div>
  )
}
