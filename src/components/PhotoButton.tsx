import type { ChangeEvent } from 'react'
import { useI18n } from '../i18n'

interface Props {
  /** What the button says when it is not busy. */
  label: string
  className?: string
  busy: boolean
  onFile: (file: File) => void
}

/** Opens the phone's own photo picker. One tap, and nothing to read first. */
export function PhotoButton({ label, className = 'btn', busy, onFile }: Props) {
  const { t } = useI18n()
  const onChange = (event: ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0]
    event.target.value = '' // so the same photo can be chosen again
    if (file) onFile(file)
  }
  return (
    <label className={`${className} file-button${busy ? ' is-busy' : ''}`}>
      <span role="status">{busy ? t('photo.looking') : label}</span>
      <input type="file" accept="image/*" disabled={busy} onChange={onChange} />
    </label>
  )
}
