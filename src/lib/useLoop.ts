import { useCallback, useEffect, useRef, useState } from 'react'
import { prefersReducedMotion } from './usePlayer'

/** How long a finished example stays on screen before it starts over. */
const REST = 1600

/**
 * Runs a short example over and over while it is on screen. `t` goes from 0 to
 * 1. Where animations are switched off it rests at the end, and `play` shows
 * it once on request.
 */
export function useLoop(seconds: number) {
  const box = useRef<HTMLDivElement | null>(null)
  const [t, setT] = useState(1)
  const [mode, setMode] = useState<'still' | 'once' | 'loop'>('still')

  useEffect(() => {
    const el = box.current
    if (!el || prefersReducedMotion() || !('IntersectionObserver' in window)) return
    const watcher = new IntersectionObserver(([entry]) => setMode(entry.isIntersecting ? 'loop' : 'still'), {
      threshold: 0.4,
    })
    watcher.observe(el)
    return () => watcher.disconnect()
  }, [])

  useEffect(() => {
    if (mode === 'still') return
    let frame = 0
    let began = performance.now()
    const tick = (now: number) => {
      const at = (now - began) / (seconds * 1000)
      setT(Math.min(1, Math.max(0, at)))
      if (at >= 1 && mode === 'once') {
        setMode('still')
        return
      }
      if (now - began > seconds * 1000 + REST) began = now
      frame = requestAnimationFrame(tick)
    }
    frame = requestAnimationFrame(tick)
    return () => cancelAnimationFrame(frame)
  }, [mode, seconds])

  const play = useCallback(() => {
    setT(0)
    setMode('once')
  }, [])
  return { box, t, play, looping: mode === 'loop' }
}
