import { useMemo, useState } from 'react'
import { Check } from 'lucide-react'
import type { Frame, Scenario } from '../engine/model'
import { frameAt } from '../engine/geometry'
import { plantProfile } from '../plants/catalog'
import { evaluate } from '../engine/score'
import { impact, sampleDates } from '../engine/impact'
import { percent, type Lang, type Text } from './state'
import './impact.css'

type Props = {
  scenario: Scenario
  frames: Frame[]
  ids: string[]
  title: string
  recommended: boolean
  t: Text
  lang: Lang
}

function breakdown(s: Scenario, ids: string[], frames: Frame[], recommended: boolean, canopy: boolean) {
  function inspect(date: string, year: number) {
    const tree = plantProfile(year, s.species)
    const isMap = year === s.year && date === s.date
    const snapshots = isMap
      ? frames
      : frames.map(({ time, sun }) => frameAt(date, time, tree, canopy ? sun : undefined))
    const data = impact(s, snapshots, ids)
    const manual =
      recommended && s.manual.length === ids.length ? evaluate(s, snapshots, s.manual).score : null
    return {
      date,
      year,
      tree,
      isMap,
      ...data,
      vsManual: manual === null ? null : data.shaded - (data.total * manual) / 100,
    }
  }

  if (!canopy) return sampleDates(s.date).map((date) => inspect(date, s.year))
  return [...new Set([1, 5, 10, s.year])].sort((a, b) => a - b).map((year) => inspect(s.date, year))
}

export function Impact({ scenario: s, frames, ids, title, recommended, t, lang }: Props) {
  const [canopy, setCanopy] = useState(false)
  const [selected, setSelected] = useState<number | null>(null)
  const samples = useMemo(
    () => breakdown(s, ids, frames, recommended, canopy),
    [s, ids, frames, recommended, canopy],
  )
  const mapIndex = samples.findIndex((sample) => sample.isMap)
  const data = samples[selected ?? mapIndex]
  const day = useMemo(
    () =>
      new Intl.DateTimeFormat(lang === 'en' ? 'en-GB' : 'id-ID', {
        month: 'short',
        day: 'numeric',
        timeZone: 'UTC',
      }),
    [lang],
  )
  const fmt = (n: number) => n.toLocaleString(lang, { maximumFractionDigits: Math.abs(n) < 1 ? 2 : 0 })
  const dateLabel = (date: string) => `${day.format(new Date(date + 'T00:00:00Z'))} ${date.slice(0, 4)}`
  const metres = (n: number) =>
    n.toLocaleString(lang, { minimumFractionDigits: 1, maximumFractionDigits: 2 }) + ' m'
  if (!samples[mapIndex].total)
    return (
      <p>
        {t(
          'Set a positive student count and duration for an active observation.',
          'Isi jumlah siswa dan durasi di atas nol pada pengamatan aktif.',
        )}
      </p>
    )
  const gain = data.vsManual
  return (
    <section className="impact">
      <div className="impact-context">
        {title} · {s.goal === 'day' ? t('All day', 'Sepanjang hari') : t('Break only', 'Istirahat saja')} ·{' '}
        {ids.length} {t('trees', 'pohon')}
      </div>
      <div aria-live="polite" aria-atomic="true">
        <div className="impact-total">
          <strong data-testid="impact-score">{percent(data.score, lang)}</strong>
          <p>
            {t(
              `About ${fmt(data.shaded)} of ${fmt(data.total)} student-minutes in shade.`,
              `Sekitar ${fmt(data.shaded)} dari ${fmt(data.total)} menit-siswa berada di tempat teduh.`,
            )}
          </p>
        </div>
        {gain !== null && Math.abs(gain) >= 0.005 && (
          <p className={gain < 0 ? 'loss' : 'gain'}>
            {gain > 0 ? '+' : '−'}
            {fmt(Math.abs(gain))}{' '}
            {t('shaded student-minutes vs. My plan', 'menit-siswa teduh dibanding Rencana saya')}
          </p>
        )}
      </div>
      <h3>{t('Where does the shade come from?', 'Dari mana asal teduhnya?')}</h3>
      <div className="impact-key">
        <span>{t('Buildings', 'Gedung')}</span>
        <span>{t('Extra from trees', 'Tambahan pohon')}</span>
      </div>
      {data.rows.map((r) => (
        <div className="impact-row" key={r.time}>
          <b>{r.time}</b>
          <div className="impact-track" aria-hidden="true">
            <i style={{ width: `${(100 * r.base) / r.total}%` }} />
            <i style={{ width: `${(100 * (r.shaded - r.base)) / r.total}%` }} />
          </div>
          <b>{percent((100 * r.shaded) / r.total, lang)}</b>
        </div>
      ))}
      <p className="impact-caption">
        {t('Shaded student-minutes', 'Menit-siswa teduh')}: {fmt(data.base)}{' '}
        {t('from buildings', 'dari gedung')} + {fmt(data.shaded - data.base)}{' '}
        {t('from new trees', 'dari pohon baru')}.{' '}
        {t('Overlap counts once. Values are rounded.', 'Irisan dihitung sekali. Angka dibulatkan.')}
      </p>
      <div
        className="switch"
        role="group"
        aria-label={t('Compare the same sites', 'Bandingkan titik yang sama')}
      >
        {[false, true].map((sizes) => (
          <button
            type="button"
            key={String(sizes)}
            aria-pressed={canopy === sizes}
            onClick={() => {
              if (canopy === sizes) return
              setCanopy(sizes)
              setSelected(null)
            }}
          >
            {canopy === sizes && <Check aria-hidden="true" />}
            {sizes ? t('Canopy sizes', 'Ukuran tajuk') : t('Dates', 'Tanggal')}
          </button>
        ))}
      </div>
      <p className="impact-caption">
        {canopy
          ? t(
              `${dateLabel(s.date)} · Same sites. Sizes are illustrative, not growth predictions.`,
              `${dateLabel(s.date)} · Titik tetap. Ukuran tajuk hanya ilustrasi, bukan prediksi pertumbuhan.`,
            )
          : t(
              `Year ${s.year} · Same sites on sample dates, not a yearly average.`,
              `Tahun ${s.year} · Titik sama pada tanggal sampel, bukan rerata tahunan.`,
            )}
      </p>
      <div
        className="impact-samples"
        role="group"
        aria-label={canopy ? t('Canopy profiles', 'Profil tajuk') : t('Sample dates', 'Tanggal sampel')}
      >
        {samples.map((sample, i) => (
          <button
            type="button"
            key={canopy ? sample.year : sample.date}
            onClick={() => setSelected(i)}
            aria-pressed={sample === data}
          >
            <span className={canopy ? 'impact-size' : undefined}>
              <span>
                {canopy ? `${t('Year', 'Tahun')} ${sample.year}` : dateLabel(sample.date)}
                {sample.isMap && <small> · {t('Map', 'Peta')}</small>}
              </span>
              {canopy && (
                <small>
                  {t('Radius', 'Jari-jari')} {metres(sample.tree.radius)} ·{' '}
                  {t('Center height', 'Tinggi pusat')} {metres(sample.tree.height)}
                </small>
              )}
            </span>
            {sample === data && <Check aria-hidden="true" />}
            <b>{percent(sample.score, lang)}</b>
          </button>
        ))}
      </div>
      <p className="impact-caption">
        {t(
          'One student-minute = one student for one minute. We assume students spread evenly within each zone.',
          'Satu menit-siswa = satu siswa selama satu menit. Siswa dianggap tersebar merata di tiap zona.',
        )}
      </p>
    </section>
  )
}
