import { useRef } from 'react'
import { useI18n } from '../i18n'

/** The photo, small, beside the board. A tap shows it as large as the screen allows. */
export function PhotoPeek({ url }: { url: string }) {
  const { t } = useI18n()
  const large = useRef<HTMLDialogElement | null>(null)
  return (
    <>
      <button type="button" className="peek" aria-label={t('photo.bigger')} onClick={() => large.current?.showModal()}>
        <img src={url} alt={t('photo.yours')} />
      </button>
      {/* A tap anywhere, or Esc, puts it away again. */}
      <dialog ref={large} className="peek-large" aria-label={t('photo.yours')} onClick={() => large.current?.close()}>
        <img src={url} alt={t('photo.yours')} />
        <button type="button" className="btn">
          {t('photo.close')}
        </button>
      </dialog>
    </>
  )
}
