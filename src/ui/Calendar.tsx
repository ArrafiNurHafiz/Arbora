import { useEffect, useMemo, useState } from 'react'
import { ArrowUp, CalendarDays, Check, Download, Sun } from 'lucide-react'
import { downloadJSON } from './download'
import { frameAt } from '../engine/geometry'
import { evaluate } from '../engine/score'
import type { Scenario } from '../engine/model'
import type { Study } from '../engine/seasons'
import { SchoolMap } from '../maps/SchoolMap'
import type { MapProps } from '../maps/types'
import { plantName } from '../plants/catalog'
import { Dialog } from './Dialogs'
import { delta, percent, type Text } from './state'
import './calendar.css'

interface Props {
  scenario: Scenario
  map: MapProps
  t: Text
  apply: (ids: string[]) => void
  close: () => void
}

type Success = Extract<Study, { dates: string[] }>
type Layout = 'manual' | 'daily' | 'annual'

function Almanac({ study, scenario: s, map, t, apply }: Omit<Props, 'close'> & { study: Success }) {
  const { lang, profile, labels } = map
  const [layout, choose] = useState<Layout>('annual')
  const [month, select] = useState(Number(s.date.slice(5, 7)) - 1)
  const [hour, preview] = useState(1)
  const date = study.dates[month]
  const time = s.observations[hour].time
  const frame = useMemo(() => frameAt(date, time, profile), [date, time, profile])
  const current = study[layout]
  const { ids, months } = current
  const coverage = evaluate(s, [frame], ids).fractions[0]
  const titles = {
    manual: t('My plan', 'Rencana saya'),
    daily: t('Single date', 'Satu tanggal'),
    annual: t('12 months', '12 bulan'),
  }
  const names =
    lang === 'en'
      ? ['Jan', 'Feb', 'Mar', 'Apr', 'May', 'Jun', 'Jul', 'Aug', 'Sep', 'Oct', 'Nov', 'Dec']
      : ['Jan', 'Feb', 'Mar', 'Apr', 'Mei', 'Jun', 'Jul', 'Agu', 'Sep', 'Okt', 'Nov', 'Des']
  const pct = (v: number) => percent(v, lang)
  const gain = study.annual.average - study.daily.average
  const count = study.annual.tested.toLocaleString(lang)
  const sun = frame.sun.azimuth
  function save() {
    downloadJSON(`arbora-calendar-${s.date}.json`, {
      version: 1,
      synthetic: true,
      timezone: 'Asia/Jakarta',
      scenario: s,
      profile,
      study,
      preview: { date, time, layout, ids, fractions: coverage, sunRadians: frame.sun },
    })
  }
  return (
    <section className="year-study">
      <p>
        {t('Synthetic school', 'Sekolah sintetis')} ·{' '}
        {s.goal === 'day' ? t('All day', 'Sepanjang hari') : t('Break only', 'Istirahat saja')} ·{' '}
        {plantName(s.species ?? 'generic', lang)} · {t('Year', 'Tahun')} {s.year}
      </p>
      <div className="year-grid">
        <div>
          <div className="year-map">
            <SchoolMap
              {...map}
              intro
              overlay
              focus={null}
              selected={null}
              exclusive={undefined}
              grow={false}
              frame={frame}
              ids={ids}
            />
          </div>
          <div className="row spaced year-clock">
            <b>{date} · WIB</b>
            <div className="modes">
              {s.observations.map((o, i) => (
                <button key={o.time} aria-pressed={i === hour} onClick={() => preview(i)}>
                  {o.time}
                </button>
              ))}
            </div>
          </div>
          <div className="year-sun">
            <Sun />
            {t('Elevation', 'Elevasi')} {Math.round((frame.sun.altitude * 180) / Math.PI)}°{' '}
            <ArrowUp style={{ transform: `rotate(${sun + Math.PI}rad)` }} />
            {t('Shadow', 'Bayangan')} {Math.round(((sun * 180) / Math.PI + 180) % 360) % 360}°{' '}
            {t('from N', 'dari U')}
          </div>
          <div className="year-zones">
            {labels.map((name, i) => (
              <span key={name}>
                {name} <b>{pct(coverage[i] * 100)}</b>
              </span>
            ))}
          </div>
        </div>
        <div>
          <div className="year-plans">
            <div>
              <span>{t('Layout', 'Susunan')}</span>
              <span>{s.date}</span>
              <span>{t('12 samples', '12 sampel')}</span>
            </div>
            {(['manual', 'daily', 'annual'] as const).map((key) => (
              <button key={key} aria-pressed={layout === key} onClick={() => choose(key)}>
                <span>
                  {titles[key]} ({study[key].ids.length})
                </span>
                <span>{pct(study[key].reference)}</span>
                <b>{pct(study[key].average)}</b>
              </button>
            ))}
          </div>
          <div className="row spaced year-selection">
            <b>{titles[layout]}</b>
            <span className="year-ids">{ids.join(' · ') || t('No new trees', 'Tanpa pohon baru')}</span>
          </div>
          <div className="year-months">
            {months.map((score, i) => (
              <button key={names[i]} aria-pressed={i === month} onClick={() => select(i)}>
                <span>{names[i]}</span>
                <b>{pct(score)}</b>
                <span className="year-bar">
                  <i style={{ width: score + '%' }} />
                </span>
              </button>
            ))}
          </div>
          <p className="year-gain">
            <CalendarDays />
            {gain < 1e-8
              ? t('Both searches tie across the 12 samples.', 'Kedua hasil pencarian seri pada 12 sampel.')
              : t(
                  `Across the samples, the 12-month layout gains ${delta(gain, lang)} over the single-date layout.`,
                  `Pada 12 sampel, susunan lintas bulan naik ${delta(gain, lang)} dibanding susunan satu tanggal.`,
                )}
          </p>
          {layout !== 'manual' && (
            <button className="primary" onClick={() => apply(ids)}>
              <Check />
              {t('Use this layout', 'Gunakan susunan ini')}
            </button>
          )}
          <small>
            {layout === 'manual'
              ? t('This is your existing plan.', 'Ini rencanamu saat ini.')
              : t(
                  'Replaces My plan. Date and time stay fixed. You can undo.',
                  'Mengganti rencana saya. Tanggal dan jam tetap. Bisa diurungkan.',
                )}
          </small>
          <button className="quiet" onClick={save}>
            <Download />
            {t('Save calendar JSON', 'Simpan kalender JSON')}
          </button>
        </div>
      </div>
      <p className="year-note">
        {t(
          `Each search tested ${count} valid layouts. One uses ${s.date}; the other pools student-minutes on the 21st of each month. Same timetable and canopy. The map previews one time, not an annual forecast.`,
          `Tiap pencarian menguji ${count} susunan layak. Satu memakai ${s.date}, lainnya menggabungkan menit-siswa tanggal 21 tiap bulan. Jadwal dan tajuk tetap. Peta menampilkan satu jam, bukan prediksi tahunan.`,
        )}
      </p>
    </section>
  )
}

export default function Calendar(props: Props) {
  const { scenario, t, close } = props
  const [study, setStudy] = useState<Study | 'failed'>()
  useEffect(() => {
    let worker: Worker | undefined
    function stop() {
      worker?.terminate()
    }
    function failed() {
      stop()
      setStudy('failed')
    }
    try {
      worker = new Worker(new URL('../engine/seasons.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<Study>) => {
        stop()
        setStudy(data)
      }
      worker.onerror = worker.onmessageerror = failed
      worker.postMessage(scenario)
    } catch {
      failed()
    }
    return stop
  }, [scenario])
  return (
    <Dialog title={t('Shade calendar', 'Kalender teduh')} t={t} close={close}>
      {!study ? (
        <p role="status">{t('Testing layouts across twelve months…', 'Menguji susunan lintas bulan…')}</p>
      ) : study === 'failed' ? (
        <p role="alert">
          {t(
            'Search unavailable. Reopen the calendar to retry.',
            'Pencarian gagal. Buka kembali kalender untuk mencoba lagi.',
          )}
        </p>
      ) : 'dates' in study && study.dates ? (
        <Almanac {...props} study={study} />
      ) : (
        <p role="alert">
          {study.error === 'weights'
            ? t('Add student counts and minutes in Settings.', 'Isi jumlah siswa dan menit di Pengaturan.')
            : t(
                'Check locked sites, exclusions and tree budget.',
                'Periksa kunci, larangan dan batas pohon.',
              )}
        </p>
      )}
    </Dialog>
  )
}
