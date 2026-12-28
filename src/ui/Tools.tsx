import { useEffect, useEffectEvent, useState } from 'react'
import { ArrowUp, Focus, Grid2x2, Sun, Moon, SkipForward, Orbit, Pause, Play } from 'lucide-react'
import type { Sun as SunPosition } from '../engine/model'
import type { Lang, Text } from './state'
import './timeline.css'
export function Contours() {
  return (
    <svg className="contours" viewBox="0 0 1440 900" preserveAspectRatio="xMidYMid slice" aria-hidden="true">
      {Array.from({ length: 22 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${i * 12},${-i * 13})`}
          d="M620 -80 C660 100 900 14 956 136 S1162 253 1231 181 S1450 212 1500 316"
        />
      ))}
      {Array.from({ length: 16 }, (_, i) => (
        <path
          key={i}
          transform={`translate(${-i * 13},${i * 14})`}
          d="M-50 621 C66 715 171 633 218 740 S455 837 526 940"
        />
      ))}
    </svg>
  )
}
interface ToolsProps {
  activity?: { paused: boolean; pause: (value: boolean) => void }
  flat: boolean
  setFlat: (v: boolean) => void
  webgl: boolean
  t: Text
  overlay: boolean
  shade: (v: boolean) => void
  intro: boolean
  animating: boolean
  skip: () => void
  reset: () => void
}
export function MapTools({
  flat,
  activity,
  setFlat,
  webgl,
  t,
  overlay,
  shade,
  intro,
  animating,
  skip,
  reset,
}: ToolsProps) {
  const action = activity?.paused
    ? t('Resume activity', 'Lanjutkan aktivitas')
    : t('Pause activity', 'Jeda aktivitas')
  return (
    <div className="map-tools">
      {activity && !animating && (
        <button
          className="icon activity-pause"
          aria-label={action}
          title={action}
          onClick={() => activity.pause(!activity.paused)}
        >
          {activity.paused ? <Play /> : <Pause />}
        </button>
      )}
      {animating && !flat && (
        <button className="skip" onClick={skip}>
          <SkipForward />
          {t('Skip', 'Lewati')}
        </button>
      )}
      {!intro && (
        <>
          <button className="icon" aria-label={t('Reset view', 'Atur ulang tampilan')} onClick={reset}>
            <Focus />
          </button>
          <button
            className="icon"
            aria-pressed={overlay}
            aria-label={t('Scored shade grid', 'Grid teduh terukur')}
            onClick={() => shade(!overlay)}
          >
            <Grid2x2 />
          </button>
        </>
      )}
      {webgl && (
        <div className="modes">
          <button aria-pressed={!flat} onClick={() => setFlat(false)}>
            3D
          </button>
          <button aria-pressed={flat} onClick={() => setFlat(true)}>
            2D
          </button>
        </div>
      )}
      {intro && !flat && !animating && (
        <span className="orbit">
          <Orbit />
          {t('Drag to orbit', 'Geser untuk memutar')}
        </span>
      )}
    </div>
  )
}

const schoolStart = 7 * 60
const schoolEnd = 15 * 60
const step = 10
const directions = {
  en: ['North', 'Northeast', 'East', 'Southeast', 'South', 'Southwest', 'West', 'Northwest'],
  id: ['Utara', 'Timur laut', 'Timur', 'Tenggara', 'Selatan', 'Barat daya', 'Barat', 'Barat laut'],
}

function clockTime(minutes: number) {
  return [Math.floor(minutes / 60), minutes % 60].map((n) => String(n).padStart(2, '0')).join(':')
}

function SunReadout({ sun, lang, t }: { sun: SunPosition; lang: Lang; t: Text }) {
  const altitude = (sun.altitude * 180) / Math.PI
  const bearing = (sun.azimuth * 180) / Math.PI
  const direction = (degrees: number) => (
    <>
      <ArrowUp aria-hidden="true" style={{ transform: `rotate(${degrees}deg)` }} />
      {directions[lang][Math.round(degrees / 45) % 8]}
    </>
  )
  return (
    <dl className="sun-readout" aria-label={t('Sun and shadow', 'Matahari dan bayangan')}>
      <div>
        <dt>{t('Altitude', 'Elevasi')}</dt>
        <dd>{altitude.toLocaleString(lang, { maximumFractionDigits: 1 })}°</dd>
      </div>
      <div>
        <dt>{t('Sun', 'Matahari')}</dt>
        <dd>{altitude === 90 ? t('Overhead', 'Tepat di atas') : direction(bearing)}</dd>
      </div>
      <div>
        <dt>{t('Shadow', 'Bayangan')}</dt>
        <dd>{altitude === 90 ? t('Directly below', 'Tepat di bawah') : direction(bearing + 180)}</dd>
      </div>
    </dl>
  )
}

export function Timeline({
  time,
  t,
  set,
  daylight,
  sun,
  intro,
  paused,
  reduced,
  lang,
}: {
  time: string
  t: Text
  set: (v: string) => void
  daylight: boolean
  sun: SunPosition
  intro: boolean
  paused: boolean
  reduced: boolean
  lang: Lang
}) {
  const [h, m] = time.split(':').map(Number)
  const minutes = h * 60 + m
  const [playing, setPlaying] = useState(false)
  const action = playing
    ? t('Pause school day', 'Jeda jam sekolah')
    : t('Play school day', 'Putar jam sekolah')

  // Read the latest time and session setter without restarting playback on unrelated edits.
  const advance = useEffectEvent(() => {
    if (document.hidden || paused || intro) return
    const next = Math.min(minutes + step, schoolEnd)
    set(clockTime(next))
    if (next === schoolEnd) setPlaying(false)
  })
  useEffect(() => {
    if (!playing) return
    if (intro || paused || document.hidden) {
      setPlaying(false)
      return
    }
    const stopIfHidden = () => {
      if (document.hidden) setPlaying(false)
    }
    document.addEventListener('visibilitychange', stopIfHidden)
    const timer = window.setInterval(advance, reduced ? 1200 : 400)
    return () => {
      window.clearInterval(timer)
      document.removeEventListener('visibilitychange', stopIfHidden)
    }
  }, [playing, intro, paused, reduced])

  function togglePlayback() {
    if (!playing && (minutes < schoolStart || minutes >= schoolEnd)) set(clockTime(schoolStart))
    setPlaying(!playing)
  }

  function seek(value: string) {
    setPlaying(false)
    set(value)
  }

  return (
    <div className="timeline">
      {!intro && (
        <button
          type="button"
          className="day-play"
          aria-label={action}
          title={`${action} · 07:00–15:00 WIB`}
          onClick={togglePlayback}
        >
          {playing ? <Pause aria-hidden="true" /> : <Play aria-hidden="true" />}
        </button>
      )}
      <div className="clock">
        {daylight ? <Sun /> : <Moon />}
        <b>{time}</b> WIB
      </div>
      <div className="scrub">
        <input
          aria-label={t('Preview hour', 'Jam pratinjau')}
          type="range"
          min={0}
          max={1430}
          step={step}
          value={minutes}
          aria-valuetext={`${time} WIB`}
          onPointerDown={() => setPlaying(false)}
          onChange={(e) => seek(clockTime(e.target.valueAsNumber))}
        />
      </div>
      <div className="presets">
        {['07:00', '12:00', '15:00'].map((x) => (
          <button key={x} aria-pressed={time === x} onClick={() => seek(x)}>
            {x}
          </button>
        ))}
      </div>
      {!intro && daylight && <SunReadout sun={sun} lang={lang} t={t} />}
      {!daylight && (
        <small>{t('Sun below horizon · no rating', 'Matahari di bawah horizon · tidak dinilai')}</small>
      )}
    </div>
  )
}
