import { describe, expect, it } from 'vitest'
import { dateParts, seasonOf } from './season'

describe('the season label', () => {
  it('names Margazhi only on days that are in it every year', () => {
    expect(seasonOf('2026-12-15')).toBeNull()
    expect(seasonOf('2026-12-16')).toBeNull() // Margazhi 1 in some years, not all
    expect(seasonOf('2026-12-17')).toBe('margazhi')
    expect(seasonOf('2026-12-31')).toBe('margazhi')
    expect(seasonOf('2027-01-01')).toBe('margazhi')
    expect(seasonOf('2027-01-13')).toBe('margazhi')
  })

  it('names Pongal for the four days after, then nothing', () => {
    expect(seasonOf('2027-01-14')).toBe('pongal')
    expect(seasonOf('2027-01-17')).toBe('pongal')
    expect(seasonOf('2027-01-18')).toBeNull()
    expect(seasonOf('2027-06-01')).toBeNull()
  })
})

describe('the date block', () => {
  it('reads in English', () => {
    expect(dateParts('2026-12-17', 'en')).toEqual({ day: '17', month: 'December', weekday: 'Thursday' })
  })

  it('reads in Tamil', () => {
    const parts = dateParts('2026-12-17', 'ta')
    expect(parts.day).toBe('17')
    expect(parts.month).toBe('டிசம்பர்')
    expect(parts.weekday).toBe('வியாழன்')
  })

  it('does not slip a day at the ends of a month', () => {
    expect(dateParts('2027-01-01', 'en').day).toBe('1')
    expect(dateParts('2026-12-31', 'en').month).toBe('December')
  })
})
