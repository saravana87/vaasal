import { useI18n } from '../i18n'

export function AboutPage() {
  const { t } = useI18n()
  return (
    <main className="shell prose">
      <h1>{t('about.title')}</h1>
      <p className="eyebrow">{t('brand.meaning')}</p>
      <p>{t('about.p1')}</p>
      <p>{t('about.p2')}</p>

      <h2>{t('about.howTitle')}</h2>
      <p>{t('about.how1')}</p>
      <p>{t('about.how2')}</p>
      <p>{t('about.how3')}</p>

      <h2>{t('about.builtTitle')}</h2>
      <p>
        {t('about.built')} {t('about.openSource')}
      </p>
    </main>
  )
}
