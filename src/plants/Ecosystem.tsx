import { memo, useMemo, useRef, useState } from 'react'
import { Check, Download, MapPin, Trees, Trash2 } from 'lucide-react'
import { campus, type Scenario, type TreeProfile } from '../engine/model'
import { SchoolMap } from '../maps/SchoolMap'
import { downloadJSON } from '../ui/download'
import type { MapProps } from '../maps/types'
import { Dialog } from '../ui/Dialogs'
import { delta, percent, type Text } from '../ui/state'
import { plantName } from './catalog'
import { Foliage } from './Foliage'
import {
  assess,
  choices,
  credits,
  decodePlan,
  limit,
  obstacle,
  space,
  type Plantings,
  type Tree,
} from './mixed'
import './ecosystem.css'

const key = 'arbora.ecosystem'
type Draft = { plan: Plantings; status: 'new' | 'saved' | 'invalid' | 'unavailable' }

function load(): Draft {
  try {
    const raw = localStorage.getItem(key)
    if (raw === null) return { plan: {}, status: 'new' }
    const plan = decodePlan(raw)
    return plan ? { plan, status: 'saved' } : { plan: {}, status: 'invalid' }
  } catch {
    return { plan: {}, status: 'unavailable' }
  }
}

const Canopy = memo(function Canopy({ tree }: { tree: Tree }) {
  return (
    <svg className="eco-canopy" viewBox="-54 -54 108 108" aria-hidden="true">
      <Foliage species={tree} />
    </svg>
  )
})

type Props = {
  map: MapProps
  scenario: Scenario
  t: Text
  close: () => void
  preview: (profiles?: Record<string, TreeProfile>, time?: string) => void
}

export default function Ecosystem({ map, scenario, t, close, preview }: Props) {
  const { lang, labels } = map
  const [{ plan, status }, setDraft] = useState(load)
  const [selected, select] = useState(() => Object.keys(plan)[0] ?? 'K3')
  const [focus, zoom] = useState<number | null>(null)
  const picker = useRef<HTMLSelectElement>(null)
  const [time, setTime] = useState(
    () => scenario.observations.find((o) => o.time === map.frame.time)?.time ?? '12:00',
  )
  const [failed, setFailed] = useState(false)
  const result = useMemo(() => assess(scenario, plan), [scenario, plan])
  const { ids, profiles, frames, hours, spent, score } = result
  const index = hours.findIndex((h) => h.time === time)
  const hour = hours[index]
  const current = plan[selected]
  const siteName = (id: string) => labels[campus.zones.findIndex((z) => z.id === id[0])]
  const name = (tree: Tree) => plantName(tree, lang)
  const rules = t(
    'Credits, growth and spacing are game rules, not prices or planting advice. Year 10 crowns may touch but not overlap.',
    'Kredit, pertumbuhan, dan jarak adalah aturan permainan, bukan harga atau saran tanam. Tajuk tahun ke-10 boleh bersentuhan tanpa tumpang tindih.',
  )

  function pick(id: string) {
    select(id)
    if (focus !== null && campus.zones[focus].id !== id[0]) zoom(null)
  }

  function change(tree?: Tree) {
    if (tree === current) return
    const next = { ...plan }
    if (tree) next[selected] = tree
    else delete next[selected]
    try {
      localStorage.setItem(key, JSON.stringify({ version: 1, plantings: next }))
      setDraft({ plan: next, status: 'saved' })
    } catch {
      setDraft({ plan: next, status: 'unavailable' })
    }
  }

  function download() {
    const { date, year, goal, observations } = scenario
    const data = {
      version: 1,
      synthetic: true,
      model: 'arbora.ecosystem',
      rules,
      campus,
      date,
      year,
      goal,
      observations,
      timezone: 'Asia/Jakarta',
      previewTime: time,
      creditLimit: limit,
      cost: spent,
      remaining: limit - spent,
      trees: ids.map((id) => ({
        id,
        ...profiles[id],
        name: name(plan[id]),
        credits: credits[plan[id]],
        year10Radius: space[plan[id]],
      })),
      score,
      shadedStudentMinutes: result.shaded,
      studentMinutes: result.total,
      units:
        'Distances in metres; scores and building baselines in percent of weighted student-minutes, gain in percentage points. Hourly zone fractions follow campus.zones order.',
      hours,
    }
    try {
      downloadJSON('arbora-ecosystem.json', data)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }

  return (
    <Dialog title={t('Ecosystem', 'Ekosistem')} close={close} t={t}>
      <section className="ecosystem">
        <div className="eco-summary" aria-live="polite" aria-atomic="true">
          <div>
            <small>
              {scenario.goal === 'day' ? t('Day shade', 'Teduh harian') : t('Break shade', 'Teduh istirahat')}
            </small>
            <strong data-testid="ecosystem-score">{percent(score, lang)}</strong>
          </div>
          <div>
            <small>{t('Trees', 'Pohon')}</small>
            <strong>{ids.length}</strong>
          </div>
          <div>
            <small>{t('Credits left', 'Sisa kredit')}</small>
            <strong>
              {limit - spent} <span>/ {limit}</span>
            </strong>
            <meter min="0" max={limit} value={limit - spent} aria-label={t('Credits left', 'Sisa kredit')} />
          </div>
        </div>
        <div className="eco-campus">
          <div className="eco-map">
            <SchoolMap
              {...map}
              ids={ids}
              profiles={profiles}
              frame={frames[index]}
              selected={selected}
              reservedRadius={current ? space[current] : undefined}
              onPick={pick}
              focus={focus}
              onFocus={(zone) => {
                zoom(zone)
                if (zone !== null && campus.zones[zone].id !== selected[0])
                  select(campus.zones[zone].id + '3')
              }}
              intro={false}
              grow={false}
              overlay
              exclusive={undefined}
              locked={[]}
              banned={[]}
            />
          </div>
          <div
            className="eco-hours"
            role="group"
            aria-label={t('Shade by time, WIB', 'Teduh per waktu, WIB')}
          >
            {hours.map((h) => (
              <button
                key={h.time}
                aria-label={h.time}
                aria-describedby={`eco-${h.time}`}
                aria-pressed={time === h.time}
                onClick={() => setTime(h.time)}
              >
                {h.time} <b id={`eco-${h.time}`}>{percent(h.score, lang)}</b>
              </button>
            ))}
          </div>
          <p className="eco-feedback" aria-live="polite">
            {time} WIB ·{' '}
            {hour.gain === null
              ? t('No weighted student time.', 'Tidak ada bobot waktu siswa.')
              : t(
                  `${delta(hour.gain, lang)} vs buildings alone`,
                  `${delta(hour.gain, lang)} dibanding gedung saja`,
                )}
          </p>
        </div>
        <div className="eco-plant">
          <p>
            {t(
              'Pick a pin, then a tree to plant or swap.',
              'Pilih titik, lalu pilih pohon untuk ditanam atau diganti.',
            )}
          </p>
          <div className="eco-picker">
            <MapPin aria-hidden="true" />
            <select
              ref={picker}
              aria-label={t('Planting site', 'Titik tanam')}
              value={selected}
              onChange={(event) => pick(event.target.value)}
            >
              {campus.candidates.map(({ id }) => (
                <option key={id} value={id}>
                  {id} · {siteName(id)} · {plan[id] ? name(plan[id]) : t('Empty', 'Kosong')}
                </option>
              ))}
            </select>
            <button
              disabled={!current}
              aria-label={t(`Remove ${selected}`, `Hapus ${selected}`)}
              onClick={() => change()}
            >
              <Trash2 /> {t('Remove', 'Hapus')}
            </button>
          </div>
          <div
            className="eco-palette"
            role="group"
            aria-label={t(`Species for ${selected}`, `Jenis untuk ${selected}`)}
          >
            {choices.map((tree) => {
              const issue = obstacle(plan, selected, tree, spent)
              const reason = issue?.neighbor
                ? t(`Too close to ${issue.neighbor}`, `Terlalu dekat ${issue.neighbor}`)
                : issue?.short
                  ? t(`Need ${issue.short} more`, `Kurang ${issue.short} kredit`)
                  : null
              return (
                <button
                  key={tree}
                  disabled={!!issue}
                  aria-label={name(tree)}
                  aria-describedby={`eco-${tree}`}
                  aria-pressed={tree === current}
                  onClick={() => change(tree)}
                >
                  <Canopy tree={tree} />
                  <span>
                    {name(tree)}
                    <small id={`eco-${tree}`}>
                      {credits[tree]} {t('credits', 'kredit')} · {space[tree].toLocaleString(lang)} m
                      {reason && <strong>{reason}</strong>}
                    </small>
                  </span>
                  {tree === current && <Check className="eco-check" />}
                </button>
              )
            })}
          </div>
          <small>
            {t(
              'Game cost · Year 10 crown radius. The dashed ring marks the space to keep clear.',
              'Biaya permainan · Radius tajuk tahun ke-10. Lingkaran putus-putus menandai ruang yang perlu disisakan.',
            )}
          </small>
          <button className="primary" disabled={!ids.length} onClick={() => preview(profiles, time)}>
            <Trees /> {t('View on campus', 'Lihat di sekolah')}
          </button>
          <div className="eco-save">
            <small
              role="status"
              className={status === 'invalid' || status === 'unavailable' ? 'eco-warning' : undefined}
            >
              {status === 'invalid'
                ? t(
                    'Invalid saved plan. A new edit will replace it.',
                    'Rencana tersimpan tidak valid. Perubahan baru akan menggantinya.',
                  )
                : status === 'unavailable'
                  ? t('Not saved. Download before leaving.', 'Tidak tersimpan. Unduh sebelum keluar.')
                  : status === 'saved'
                    ? t('Saved separately on this device.', 'Tersimpan terpisah di perangkat ini.')
                    : t('Separate from your school plan.', 'Terpisah dari rencana sekolah.')}
            </small>
            <button onClick={download} disabled={!ids.length}>
              <Download /> {t('Download JSON', 'Unduh JSON')}
            </button>
          </div>
          {failed && (
            <p role="alert" className="eco-warning">
              {t('Download failed. Try again.', 'Unduhan gagal. Coba lagi.')}
            </p>
          )}
        </div>
        <details className="eco-ledger">
          <summary>{t(`Plan & costs · ${spent} credits`, `Rencana & biaya · ${spent} kredit`)}</summary>
          {ids.length > 0 && (
            <ul>
              {ids.map((id) => (
                <li key={id}>
                  <button
                    onClick={() => {
                      pick(id)
                      picker.current?.focus()
                    }}
                    aria-pressed={selected === id}
                  >
                    <b>{id}</b> {name(plan[id])}{' '}
                    <span>
                      {credits[plan[id]]} {t('credits', 'kredit')}
                    </span>
                  </button>
                </li>
              ))}
            </ul>
          )}
          <p>{rules}</p>
          <p>
            {scenario.date} · {t(`Year ${scenario.year}`, `Tahun ke-${scenario.year}`)} ·{' '}
            {t(
              'Shade is weighted by student-minutes at the school’s scheduled times. The score uses the school goal. Switching hours changes only the map. A dash means no weighted student time.',
              'Teduh dibobot menurut menit-siswa pada jadwal sekolah. Skor mengikuti tujuan sekolah. Pilihan jam hanya mengubah peta. Tanda pisah berarti tidak ada bobot waktu siswa.',
            )}
          </p>
        </details>
      </section>
    </Dialog>
  )
}
