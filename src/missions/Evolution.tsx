import { useEffect, useMemo, useState } from 'react'
import { Award, ChevronLeft, ChevronRight, Pause, Play, Rewind } from 'lucide-react'
import { Dialog } from '../ui/Dialogs'
import { percent, type Lang, type Text } from '../ui/state'
import { evaluate } from '../engine/score'
import { framesFor } from './assessment'
import { makeWorld } from './world'
import WorldMap from './WorldMap'
import { number, type Entries } from './records'
import './evolution.css'

interface Props {
  completed: string[][]
  challenge: boolean
  lang: Lang
  t: Text
  entries: Entries
}

function Replay({ completed, challenge, lang, t, entries }: Props) {
  const [step, seek] = useState(0)
  const [hour, selectHour] = useState(1)
  const [before, compare] = useState(false)
  const [playing, play] = useState(false)
  const last = entries.length - 1
  const stars = entries.reduce((total, entry) => total + entry.stars, 0)
  const record = entries[step]
  const { world, bare, baseScore } = useMemo(() => {
    const world = makeWorld(step, completed, challenge)
    const { site, scenario, profile } = world
    const frames = framesFor(site, scenario, [], profile)
    return {
      world,
      bare: { ...world, previous: [], frames },
      baseScore: evaluate(scenario, frames, [], site).score,
    }
  }, [completed, step, challenge])
  const scene = before ? bare : world
  const ids = before ? [] : completed[step]
  const total = scene.previous.length + ids.length
  const reduced = matchMedia('(prefers-reduced-motion: reduce)').matches
  useEffect(() => {
    if (!playing) return
    const pause = () => {
      if (document.hidden) play(false)
    }
    document.addEventListener('visibilitychange', pause)
    const timer = window.setTimeout(() => {
      seek(step + 1)
      if (step + 1 === last) play(false)
    }, 2400)
    return () => {
      window.clearTimeout(timer)
      document.removeEventListener('visibilitychange', pause)
    }
  }, [playing, step, last])
  function go(index: number) {
    play(false)
    seek(index)
  }
  function toggle() {
    if (!playing) {
      if (step === last) seek(0)
      compare(false)
    }
    play(!playing)
  }
  const award =
    stars === 3 * entries.length ? t('Master of shade', 'Ahli keteduhan') : t('City grower', 'Penghijau kota')
  const title = playing ? t('Pause journey', 'Jeda perjalanan') : t('Play journey', 'Putar perjalanan')
  return (
    <div className="evo">
      <div className="evo-ribbon">
        <Award />
        {award} · {stars} / {3 * entries.length}
      </div>
      <div className="evo-grid">
        <div>
          <div className="evo-atlas">
            <WorldMap
              world={scene}
              frame={scene.frames[hour]}
              ids={ids}
              lang={lang}
              overview
              reduced={reduced}
              quality="auto"
              hint={null}
              reset={0}
            />
          </div>
          <div className="evo-player">
            <button className="icon" onClick={toggle} aria-label={title}>
              {playing ? <Pause /> : <Play />}
            </button>
            <button
              className="icon"
              disabled={step === 0}
              onClick={() => go(step - 1)}
              aria-label={t('Previous district', 'Kawasan sebelumnya')}
            >
              <ChevronLeft />
            </button>
            <input
              aria-label={t('Journey step', 'Tahap perjalanan')}
              type="range"
              min={1}
              max={entries.length}
              value={step + 1}
              aria-valuetext={record.district[lang]}
              onChange={(e) => go(Number(e.currentTarget.value) - 1)}
            />
            <b>
              {step + 1}/{entries.length}
            </b>
            <button
              className="icon"
              disabled={step === last}
              onClick={() => go(step + 1)}
              aria-label={t('Next district', 'Kawasan berikutnya')}
            >
              <ChevronRight />
            </button>
          </div>
        </div>
        <div className="evo-info">
          <h3 className="evo-title">{record.district[lang]}</h3>
          <div>
            {record.date} · WIB · {total} {t('trees', 'pohon')}
          </div>
          <div className="modes">
            {scene.frames.map((f, i) => (
              <button
                key={f.time}
                aria-pressed={hour === i}
                onClick={() => {
                  play(false)
                  selectHour(i)
                }}
              >
                {f.time}
              </button>
            ))}
          </div>
          <div className="modes">
            {[true, false].map((value) => (
              <button
                key={String(value)}
                aria-pressed={before === value}
                onClick={() => {
                  play(false)
                  compare(value)
                }}
              >
                {value ? t('Buildings only', 'Hanya gedung') : t('With trees', 'Dengan pohon')}
              </button>
            ))}
          </div>
          <div className="evo-outcomes" aria-live="polite">
            <div>
              <span>{t('City schedule shade', 'Teduh sesuai jadwal kota')}</span>
              <strong data-testid="replay-score">{percent(before ? baseScore : record.city, lang)}</strong>
            </div>
            <div>
              <span>{t('Extra shade vs buildings', 'Tambahan dari pohon')}</span>
              <b data-testid="replay-gain">
                {number(before ? 0 : record.additionalPersonMinutes, lang, 1)}{' '}
                {t('person-min', 'menit-orang')}
              </b>
            </div>
          </div>
          <p>
            <b>{completed[step].join(' · ')}</b>
            <br />
            {t('This planting adds', 'Penanaman ini menambah')}{' '}
            <b>
              {number(record.newShadedPersonMinutes, lang, 1)} {t('person-minutes', 'menit-orang')}
            </b>{' '}
            {t('over previous trees alone on this date.', 'dibanding pohon lama saja pada tanggal ini.')}
          </p>
        </div>
      </div>
      <small>
        {t(
          'Synthetic city. Time changes the map, not the daily score. Earlier crowns age two model years per step, capped at ten. Dates and populations change; do not add the scores.',
          'Kota sintetis. Jam mengubah peta, bukan skor harian. Tajuk lama bertambah dua tahun model per tahap, maksimal sepuluh. Tanggal dan populasi berubah; jangan jumlahkan skor.',
        )}
      </small>
    </div>
  )
}

export function Evolution(props: Props) {
  const [open, setOpen] = useState(false)
  const title = props.t('City evolution', 'Evolusi kota')
  return (
    <>
      <button className="evo-open" onClick={() => setOpen(true)} aria-haspopup="dialog">
        <Rewind />
        {title}
      </button>
      {open && (
        <Dialog title={title} t={props.t} close={() => setOpen(false)}>
          <Replay {...props} />
        </Dialog>
      )}
    </>
  )
}
