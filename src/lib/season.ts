// What the date block on the opening screen says.

export type Season = 'margazhi' | 'pongal' | null

/**
 * The season to name for a date (YYYY-MM-DD), or null.
 *
 * The Tamil month of Margazhi, the kolam season, begins on 16 or 17 December
 * and ends on 13 or 14 January depending on the year. Only the days that fall
 * inside it every year are labelled, so the label is never wrong. The Pongal
 * days follow it.
 */
export function seasonOf(iso: string): Season {
  const [, month, day] = iso.split('-').map(Number)
  if ((month === 12 && day >= 17) || (month === 1 && day <= 13)) return 'margazhi'
  if (month === 1 && day >= 14 && day <= 17) return 'pongal'
  return null
}

/** The pieces of a date (YYYY-MM-DD) as they are shown: "17", "December", "Thursday". */
export function dateParts(iso: string, lang: 'en' | 'ta'): { day: string; month: string; weekday: string } {
  const date = new Date(`${iso}T00:00:00Z`)
  const locale = lang === 'ta' ? 'ta-IN' : 'en-GB'
  const part = (options: Intl.DateTimeFormatOptions) =>
    new Intl.DateTimeFormat(locale, { ...options, timeZone: 'UTC' }).format(date)
  return { day: String(date.getUTCDate()), month: part({ month: 'long' }), weekday: part({ weekday: 'long' }) }
}
