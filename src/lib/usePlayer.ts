import { useCallback, useEffect, useRef, useState } from 'react'

export type Speed = 'slow' | 'normal' | 'fast'

/** Seconds spent on each dot of the pattern, roughly a hand's pace when slow. */
const SECONDS_PER_DOT: Record<Speed, number> = { slow: 1.1, normal: 0.42, fast: 0.14 }

export function prefersReducedMotion(): boolean {
  return typeof window !== 'undefined' && window.matchMedia?.('(prefers-reduced-motion: reduce)').matches === true
}

export interface Player {
  /** 0 to 1, or undefined when the kolam should simply be shown finished. */
  progress: number | undefined
  /** The same value, always a number, for a slider. */
  position: number
  playing: boolean
  speed: Speed
  setSpeed: (speed: Speed) => void
  play: () => void
  pause: () => void
  restart: () => void
  seek: (to: number) => void
  finish: () => void
}

/**
 * Drives the drawing of a kolam over time.
 * `resetKey` restarts it whenever the kolam on screen changes.
 */
export function usePlayer(dots: number, resetKey: string, autoplay: boolean): Player {
  const startMoving = autoplay && !prefersReducedMotion()
  const [position, setPosition] = useState(startMoving ? 0 : 1)
  const [playing, setPlaying] = useState(startMoving)
  const [speed, setSpeed] = useState<Speed>('normal')
  const live = useRef({ position, speed, dots })

  useEffect(() => {
    live.current = { position, speed, dots }
  })

  const firstKey = useRef(resetKey)
  useEffect(() => {
    if (firstKey.current === resetKey) return
    firstKey.current = resetKey
    setPosition(startMoving ? 0 : 1)
    setPlaying(startMoving)
  }, [resetKey, startMoving])

  useEffect(() => {
    if (!playing) return
    let frame = 0
    let last = performance.now()
    const tick = (now: number) => {
      // Cap the step so a tab that was in the background does not jump ahead.
      const dt = Math.min(now - last, 80) / 1000
      last = now
      const duration = Math.max(1.2, live.current.dots * SECONDS_PER_DOT[live.current.speed])
      const next = live.current.position + dt / duration
      if (next >= 1) {
        setPosition(1)
        setPlaying(false)
        return
      }
      live.current.position = next
      setPosition(next)
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [playing])

  const play = useCallback(() => {
    if (live.current.position >= 1) {
      live.current.position = 0
      setPosition(0)
    }
    setPlaying(true)
  }, [])
  const pause = useCallback(() => setPlaying(false), [])
  const restart = useCallback(() => {
    live.current.position = 0
    setPosition(0)
    setPlaying(true)
  }, [])
  const seek = useCallback((to: number) => {
    const clamped = Math.min(1, Math.max(0, to))
    live.current.position = clamped
    setPlaying(false)
    setPosition(clamped)
  }, [])
  const finish = useCallback(() => {
    live.current.position = 1
    setPlaying(false)
    setPosition(1)
  }, [])

  return {
    progress: position >= 1 ? undefined : position,
    position,
    playing,
    speed,
    setSpeed,
    play,
    pause,
    restart,
    seek,
    finish,
  }
}
