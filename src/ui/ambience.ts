import { useEffect, useRef, useState } from 'react'

// Filtered rustling and short, irregular bird calls. No recording or microphone.
function garden(context: AudioContext) {
  const source = context.createBufferSource()
  const rate = 22050
  const buffer = context.createBuffer(1, rate * 12, rate)
  const samples = buffer.getChannelData(0)
  let breeze = 0
  for (let i = 0; i < samples.length; i++) {
    const phase = (i / samples.length) * 2 * Math.PI
    breeze = 0.92 * breeze + (Math.random() - 0.5) * 0.08
    samples[i] = breeze * (0.25 + 0.08 * Math.sin(phase * 3) + 0.06 * Math.sin(phase * 5))
  }
  for (const start of [1.3, 1.51, 5.7, 9.34, 9.57, 9.75]) {
    const offset = Math.floor(start * rate)
    const pitch = 2300 + Math.random() * 750
    const duration = 0.095 + Math.random() * 0.06
    let phase = 0
    for (let i = 0; i < rate * duration; i++) {
      const u = i / (duration * rate)
      phase += (2 * Math.PI * (pitch + Math.sin(u * 4.8) * 470)) / rate
      samples[offset + i] += 0.017 * Math.sin(phase) * Math.sin(Math.PI * u) ** 2
    }
  }
  const gain = context.createGain()
  gain.gain.value = 0
  gain.gain.linearRampToValueAtTime(0.65, context.currentTime + 0.5)
  source.buffer = buffer
  source.loop = true
  source.connect(gain).connect(context.destination)
  source.start()
}

export function useAmbience() {
  const current = useRef<AudioContext | null>(null)
  const [state, setState] = useState<'off' | 'on' | 'error'>('off')
  useEffect(() => {
    const quiet = () => {
      if ((!document.hidden && location.hash !== '#editor') || !current.current) return
      void current.current.close()
      current.current = null
      setState('off')
    }
    document.addEventListener('visibilitychange', quiet)
    window.addEventListener('hashchange', quiet)
    return () => {
      document.removeEventListener('visibilitychange', quiet)
      window.removeEventListener('hashchange', quiet)
      void current.current?.close()
    }
  }, [])
  async function toggle() {
    if (current.current) {
      void current.current.close()
      current.current = null
      setState('off')
      return
    }
    let context: AudioContext | null = null
    try {
      context = current.current = new AudioContext()
      await context.resume()
      if (current.current !== context) return
      garden(context)
      setState('on')
    } catch {
      if (current.current !== context) return
      void context?.close()
      current.current = null
      setState('error')
    }
  }
  return { state, toggle }
}
