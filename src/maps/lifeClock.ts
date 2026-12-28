import { useEffect, useState } from 'react'

// Life runs independently of the preview time. Only the visible renderer subscribes.
type Tick = (seconds: number) => void
export function createLifeClock() {
  let seconds = 0
  let conversation: number | null = null
  const listeners = new Set<Tick>()
  function draw() {
    for (const fn of listeners) fn(seconds)
  }
  return {
    get conversation() {
      return conversation
    },
    talk(zone: number | null) {
      if (zone === conversation) return
      conversation = zone
      draw()
    },
    subscribe(fn: Tick) {
      listeners.add(fn)
      fn(seconds)
      return () => {
        listeners.delete(fn)
      }
    },
    advance(delta: number) {
      seconds += delta
      draw()
    },
  }
}
export type LifeClock = ReturnType<typeof createLifeClock>

export function speaker(seconds: number, zone: number): 0 | 1 {
  return (Math.floor(seconds / 4) + zone) % 2 === 0 ? 0 : 1
}

export function useLifeClock(active: boolean, flat: boolean, fps = 20) {
  const [life] = useState(createLifeClock)
  const [overloaded, limit] = useState(false)
  useEffect(() => {
    if (!active) return
    const interval = 1000 / (flat ? 24 : fps)
    let debt = 0,
      previous = 0
    const paced = overloaded && !flat
    let frame = 0,
      last = 0,
      next = 0
    const tick = (now: number) => {
      // If the previous paint itself exceeded the budget, yield before submitting
      // another WebGL frame. Bound the delay even on a very slow screen.
      if (paced && now - previous > 100 && now - last < 750) next = Math.max(next, now + 100)
      previous = now
      if (now >= next) {
        const elapsed = now - last
        life.advance(elapsed / 1000)
        last = now
        // A full-size software canvas can take hundreds of ms to paint.
        // Leave idle frames for input instead of enqueuing another draw at once.
        if (!flat && !overloaded) {
          debt = Math.max(0, debt + (elapsed > 120 ? 1 : -0.25))
          if (debt >= 2) limit(true)
        }
        next = paced ? now + 180 : Math.max(next + interval, now + interval / 2)
      }
      frame = requestAnimationFrame(tick)
    }
    const sync = () => {
      cancelAnimationFrame(frame)
      if (document.hidden) return
      previous = last = performance.now()
      next = last + interval
      frame = requestAnimationFrame(tick)
    }
    document.addEventListener('visibilitychange', sync)
    sync()
    return () => {
      cancelAnimationFrame(frame)
      document.removeEventListener('visibilitychange', sync)
    }
  }, [active, life, flat, fps, overloaded])
  return { life, constrained: active && !flat && overloaded }
}
