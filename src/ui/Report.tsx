import { useEffect, useLayoutEffect, useRef, useState } from 'react'
import { flushSync } from 'react-dom'
import { campus, type Candidate, type PlanResult, type Scenario } from '../engine/model'
import { evaluate } from '../engine/score'
import { SchoolMap } from '../maps/SchoolMap'
import { plantName } from '../plants/catalog'
import type { MapProps } from '../maps/types'
import { delta, percent, type Text } from './state'
import './print.css'

type ReportProps = {
  map: MapProps
  scenario: Scenario
  t: Text
  stamp: string
  title: string
  plan: PlanResult
  sites: Candidate[]
  coverage: number[]
}

export function PrintReport({ map, scenario, t, stamp, title, plan, sites, coverage }: ReportProps) {
  const [printing, setPrinting] = useState(false)
  useEffect(() => {
    // Mount the extra SVG only for print; the browser takes a synchronous snapshot.
    const before = () => flushSync(() => setPrinting(true))
    const after = () => setPrinting(false)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])
  if (!printing) return null
  const { profile, lang, labels, frame } = map
  const { year, budget, observations, goal } = scenario
  const daylight = frame.sun.altitude > 0
  const checks = [t('Roots', 'Akar'), t('Utilities', 'Utilitas'), t('Access', 'Akses')]
  const amount = (value: number) =>
    value.toLocaleString(lang, {
      maximumSignificantDigits: 8,
      notation: value > 0 && value < 0.001 ? 'scientific' : 'standard',
    })
  return (
    <section className="print" lang={lang}>
      <header>
        <div>
          <h1>
            <img src="/seed.svg" alt="" />
            ARBORA · {title}
          </h1>
          <p>
            {t('Simulation', 'Simulasi')}: {stamp}
          </p>
        </div>
        <div className="print-score">
          {t('Schedule shade', 'Teduh sesuai jadwal')}
          <strong>{percent(plan.score, lang)}</strong>
        </div>
      </header>

      <div className="print-overview">
        <div className="printed-map">
          <SchoolMap {...map} print focus={null} selected={null} intro={false} reduced grow={false} overlay />
        </div>
        <div className="print-results">
          <section>
            <h2>
              {t('Shade by zone', 'Teduh tiap zona')} · {frame.time} WIB
            </h2>
            {daylight ? (
              <p className="print-key">
                <span>{t('Shaded', 'Teduh')}</span>
                <span>{t('Sunlit', 'Terpapar matahari')}</span>
              </p>
            ) : (
              <p>{t('No daylight at this time.', 'Matahari di bawah ufuk.')}</p>
            )}
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('Zone', 'Zona')}</th>
                  <th scope="col">{t('Shade', 'Teduh')}</th>
                  <th scope="col">{t('Shaded area', 'Luas teduh')}</th>
                </tr>
              </thead>
              <tbody>
                {campus.zones.map((zone, i) => (
                  <tr key={zone.id}>
                    <th scope="row">{labels[i]}</th>
                    <td>{daylight ? percent(coverage[i] * 100, lang) : '—'}</td>
                    <td>{daylight ? `${amount(coverage[i] * zone.width * zone.depth)} m²` : '—'}</td>
                  </tr>
                ))}
              </tbody>
            </table>
          </section>
          <section>
            <h2>
              {scenario.species && scenario.species !== 'generic'
                ? plantName(scenario.species, lang)
                : t('Canopy profile', 'Profil tajuk')}{' '}
              · {t('Year', 'Tahun')} {year}
            </h2>
            <dl>
              <dt>{t('Radius', 'Jari-jari')}</dt>
              <dd>{amount(profile.radius)} m</dd>
              <dt>{t('Height above ground', 'Tinggi dari tanah')}</dt>
              <dd>{amount(profile.height)} m</dd>
              <dt>{t('Min. site spacing', 'Jarak minimum antartitik')}</dt>
              <dd>{campus.minDistance} m</dd>
            </dl>
          </section>
        </div>
      </div>

      <section className="print-schedule">
        <div className="print-heading">
          <h2>{t('Students by zone / shade (%)', 'Siswa per zona / teduh (%)')}</h2>
          <p>
            {plan.score === null
              ? t('No student-minutes to score.', 'Tidak ada menit-siswa untuk dinilai.')
              : goal === 'break'
                ? t('Only 12:00 counts toward the score.', 'Skor hanya memakai pukul 12:00.')
                : t('Score uses all three times.', 'Skor memakai ketiga waktu.')}
          </p>
        </div>
        <table>
          <thead>
            <tr>
              <th scope="col">WIB</th>
              <th scope="col">{t('Minutes', 'Menit')}</th>
              {labels.map((label) => (
                <th scope="col" key={label}>
                  {label}
                </th>
              ))}
            </tr>
          </thead>
          <tbody>
            {observations.map((o, i) => (
              <tr key={o.time}>
                <th scope="row">{o.time}</th>
                <td>{amount(o.minutes)}</td>
                {o.students.map((count, j) => (
                  <td key={labels[j]}>
                    {amount(count)} / <b>{percent(plan.fractions[i][j] * 100, lang)}</b>
                  </td>
                ))}
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="print-sites">
        <div className="print-heading">
          <h2>
            {t('Planting sites', 'Titik tanam')} · {sites.length} / {budget}
            {sites.length > budget && <span> · {t('Over budget', 'Melebihi batas')}</span>}
          </h2>
          <p className="print-date">{t('Visit date', 'Tanggal kunjungan')}</p>
        </div>
        {sites.length ? (
          <>
            <p>
              {t(
                'Measure in metres from the southwest corner. Tick each item once checked and note any concerns.',
                'Ukur dalam meter dari sudut barat daya. Centang tiap aspek yang sudah diperiksa dan catat kendalanya.',
              )}
            </p>
            <table>
              <thead>
                <tr>
                  <th scope="col">{t('Site', 'Titik')}</th>
                  <th scope="col">{t('East', 'Timur')}</th>
                  <th scope="col">{t('North', 'Utara')}</th>
                  {checks.map((check) => (
                    <th scope="col" key={check}>
                      {check}
                    </th>
                  ))}
                  <th scope="col">{t('Field notes', 'Catatan lapangan')}</th>
                </tr>
              </thead>
              <tbody>
                {sites.map(({ id, e, n }) => (
                  <tr key={id}>
                    <th scope="row">{id}</th>
                    <td>{e}</td>
                    <td>{n}</td>
                    {checks.map((check) => (
                      <td key={check}>
                        <span className="print-box" />
                      </td>
                    ))}
                    <td />
                  </tr>
                ))}
              </tbody>
            </table>
          </>
        ) : (
          <p className="print-baseline">
            {t(
              'No new trees. Note the time and existing shade in each zone.',
              'Tanpa pohon baru. Catat waktu dan kondisi teduh di tiap zona.',
            )}
          </p>
        )}
      </section>

      <section className="print-limits">
        <h2>{t('Model assumptions', 'Asumsi model')}</h2>
        <div>
          <p>
            {t(
              'Fictional 60 × 48 m school. Yogyakarta (−7.80°, 110.37°) sets the sun position only (SunCalc). On flat ground, opaque canopy disks and two 8 m buildings cast shade. Each shaded cell centre on the 0.5 m grid counts once.',
              'Sekolah fiktif 60 × 48 m. Yogyakarta (−7,80°, 110,37°) hanya acuan matahari (SunCalc). Di tanah datar, cakram tajuk opak dan dua gedung 8 m memberi teduh. Tiap pusat sel teduh pada grid 0,5 m dihitung sekali.',
            )}
          </p>
          <p>
            {t(
              'The score averages shade by zone and time, weighted by students × minutes. It assumes even use of each zone and representative durations. Synthetic counts estimate shaded student-time, not individual students. Night is excluded.',
              'Skor merata-ratakan porsi teduh per zona dan waktu dengan bobot siswa × menit. Sebaran siswa dianggap merata dan durasi mewakili tiap waktu. Data sintetis ini menaksir waktu siswa di tempat teduh, bukan jumlah siswa. Malam dikecualikan.',
            )}
          </p>
        </div>
        <p>
          <b>{t('Not a planting plan.', 'Bukan panduan penanaman.')}</b>{' '}
          {t(
            'Check local suitability first. One date, example spacing and canopy sizes do not predict growth, temperature, carbon or health effects.',
            'Periksa kelayakan lokasi dahulu. Satu tanggal, contoh jarak dan ukuran tajuk tidak memprediksi pertumbuhan, suhu, karbon atau kesehatan.',
          )}
        </p>
      </section>
    </section>
  )
}

export function Comparison({
  s,
  map,
  recommended,
  t,
}: {
  s: Scenario
  map: MapProps
  recommended: string[]
  t: Text
}) {
  const { frame, lang, labels } = map
  const plans = [[], s.manual, recommended].map((ids) => evaluate(s, [frame], ids).fractions[0])
  const equal = s.manual.length === recommended.length
  const table = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    table.current?.scrollIntoView({ block: 'nearest' })
  }, [])
  return (
    <div className="comparison" ref={table} role="status">
      <h3>
        {t('Shade by zone', 'Teduh tiap zona')} · {frame.time} WIB
      </h3>
      {frame.sun.altitude > 0 ? (
        <>
          <table>
            <thead>
              <tr>
                <th>{t('Zone', 'Zona')}</th>
                <th>{t('None', 'Tanpa')}</th>
                <th>{t('Mine', 'Saya')}</th>
                <th>{t('Best', 'Usulan')}</th>
              </tr>
            </thead>
            <tbody>
              {labels.map((label, i) => {
                const change = plans[2][i] - plans[1][i]
                return (
                  <tr key={label}>
                    <th>{label}</th>
                    <td>{percent(100 * plans[0][i], lang)}</td>
                    <td>{percent(100 * plans[1][i], lang)}</td>
                    <td className={change < 0 ? 'loss' : 'gain'}>
                      {percent(100 * plans[2][i], lang)}
                      {change < 0 ? ' ↓' : change > 0 ? ' ↑' : ''}
                    </td>
                  </tr>
                )
              })}
            </tbody>
          </table>
          {equal && (
            <small>
              {t('Recommendation vs. My plan', 'Rekomendasi terhadap Rencana saya')}:{' '}
              {labels
                .map((label, i) => `${label} ${delta((plans[2][i] - plans[1][i]) * 100, lang)}`)
                .join(' · ')}
            </small>
          )}
        </>
      ) : (
        <p>{t('No daylight at this hour.', 'Tidak ada sinar matahari pada jam ini.')}</p>
      )}
    </div>
  )
}
