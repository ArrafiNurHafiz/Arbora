import { useEffect, useState } from 'react'
import { createPortal, flushSync } from 'react-dom'
import { FileJson, Printer } from 'lucide-react'
import { downloadJSON } from '../ui/download'
import type { Frame, PlanResult } from '../engine/model'
import { percent, type Lang, type Text } from '../ui/state'
import { calibratedSize, clockLabel, comparisons, fieldOf, zoneNames } from './field'
import { tree, type Sketch } from './sketch'
import { SketchMap } from './SketchMap'

type Props = {
  sketch: Sketch
  frames: Frame[]
  time: number
  baseline: PlanResult
  plan: PlanResult
  tested: number
  lang: Lang
  t: Text
}

export function Proposal({ sketch, frames, time, baseline, plan, tested, lang, t }: Props) {
  const frame = frames[time]
  const { generic, calibration, paths, offset } = fieldOf(sketch)
  const scale = calibration && calibratedSize(calibration)
  const clock = clockLabel(sketch)
  const labels = zoneNames(generic, lang)
  const readings = comparisons(sketch, baseline)
  const [printing, setPrinting] = useState(false)
  const [failed, setFailed] = useState(false)
  useEffect(() => {
    const before = () => flushSync(() => setPrinting(true))
    const after = () => setPrinting(false)
    window.addEventListener('beforeprint', before)
    window.addEventListener('afterprint', after)
    return () => {
      window.removeEventListener('beforeprint', before)
      window.removeEventListener('afterprint', after)
    }
  }, [])
  const { site, date, observations } = sketch
  const sites = site.candidates.filter((c) => plan.ids.includes(c.id))
  const origin = t(
    'Metres east and north of the southwest corner (0, 0).',
    'Meter ke timur dan utara dari sudut barat daya (0, 0).',
  )
  const model =
    t(
      'Starts with sample data. Flat ground, opaque blocks, circular crowns at year 10, fixed UTC offset. Only daylight zones count. Paths exclude trunks, not roots. Readings do not adjust the model. ',
      'Data awal sintetis. Tanah datar, gedung kedap cahaya, tajuk bulat tahun ke-10, selisih UTC tetap. Hanya zona saat siang dihitung. Jalur membatasi batang, bukan akar. Pengamatan tidak mengubah model. ',
    ) +
    t(
      'Illustration only. Verify the layout, utilities, access and root space on site. No temperature or safety prediction.',
      'Hanya ilustrasi. Periksa denah, utilitas, akses dan ruang akar di lapangan. Bukan prediksi suhu atau keamanan.',
    )
  const minutes = (number: number) => number.toLocaleString(lang, { maximumFractionDigits: 1 })
  const metric = generic
    ? t('Shaded person-minutes', 'Menit-orang teduh')
    : t('Shaded student-minutes', 'Menit-siswa teduh')
  const score = t('Schedule shade', 'Teduh sesuai jadwal')
  function download() {
    const data = {
      format: `arbora.sketch.proposal.v${sketch.version}`,
      sketch,
      origin,
      sites,
      tested,
      preview: {
        time: frame.time,
        timezone: clock === 'WIB' ? 'Asia/Jakarta' : clock,
        offset,
        sunRadians: frame.sun,
      },
      sun: frames.map(({ time, sun }) => ({ time, sunRadians: sun, daylight: sun.altitude > 0 })),
      map: scale && { ...scale, northUp: true, pixelOrigin: 'top-left', imageIncluded: false },
      fieldComparison: {
        baseline: 'buildings-only',
        unit: 'percent',
        differencePP: 'measured - simulated',
        readings,
      },
      pathUnit: 'metres',
      baseline,
      plan,
      scoreUnit: 'percent',
      timeUnit: generic ? 'person-minutes' : 'student-minutes',
      profile: { ...tree, year: 10, unit: 'm' },
      gridMetres: 0.5,
      model,
    }
    try {
      downloadJSON(`arbora-sketch-${date}.json`, data)
      setFailed(false)
    } catch {
      setFailed(true)
    }
  }
  return (
    <>
      <div className="sk-actions sk-output">
        <button onClick={download}>
          <FileJson />
          JSON
        </button>
        <button className="sk-solid" onClick={() => window.print()}>
          <Printer />
          {t('Print proposal', 'Cetak usulan')}
        </button>
      </div>
      {failed && (
        <p className="sk-warning" role="alert">
          {t('Download failed. Try printing.', 'Unduhan gagal. Coba cetak.')}
        </p>
      )}
      {printing &&
        createPortal(
          <section className="print sk-print" lang={lang}>
            <header>
              <div>
                <h1>
                  <img src="/seed.svg" alt="" /> ARBORA ·{' '}
                  {generic ? t('Site proposal', 'Usulan lokasi') : t('School proposal', 'Usulan sekolah')}
                </h1>
                <p>
                  {date} · {site.width} × {site.depth} m · {plan.ids.length} {t('trees', 'pohon')}
                  {' · '}
                  {site.lat}°, {site.lng}° · UTC{offset}
                </p>
              </div>
              <div className="print-score">
                {score}
                <strong>{percent(plan.score, lang)}</strong>
              </div>
            </header>
            <div className="print-overview">
              <SketchMap sketch={sketch} frame={frame} ids={plan.ids} lang={lang} t={t} />
              <div className="print-results">
                <section>
                  <h2>
                    {frame.sun.altitude > 0 ? t('Shadows', 'Bayangan') : t('No daylight', 'Tanpa cahaya')} ·{' '}
                    {frame.time} {clock}
                  </h2>
                  <p className="print-key">
                    <span>{t('Shade', 'Teduh')}</span>
                    <span>{t('Zone', 'Zona')}</span>
                    {paths.length > 0 && <span className="sk-route">{t('Path', 'Jalur')}</span>}
                  </p>
                  <p>{origin}</p>
                  <p>
                    {t(
                      'Grid lines every 5 m. Building labels show height.',
                      'Garis kisi tiap 5 m. Label gedung menunjukkan tinggi.',
                    )}
                  </p>
                </section>
                <section>
                  <h2>{metric}</h2>
                  <dl>
                    <dt>{t('Buildings only', 'Gedung saja')}</dt>
                    <dd>{minutes(baseline.shaded)}</dd>
                    <dt>{t('With trees', 'Dengan pohon')}</dt>
                    <dd>{minutes(plan.shaded)}</dd>
                    <dt>{t('Total visits (min)', 'Total kunjungan (menit)')}</dt>
                    <dd>{minutes(plan.total)}</dd>
                  </dl>
                  <p>
                    {t('Starting shade', 'Teduh awal')}: {percent(baseline.score, lang)}
                  </p>
                  <p>
                    {tested.toLocaleString(lang)} {t('feasible plans compared', 'rencana layak dibandingkan')}
                  </p>
                </section>
              </div>
            </div>
            <section>
              <h2>{t('Attendance and shaded area', 'Jumlah orang dan area teduh')}</h2>
              <table>
                <thead>
                  <tr>
                    <th>{clock}</th>
                    <th>{t('Min', 'Menit')}</th>
                    {site.zones.map((z, i) => (
                      <th key={z.id}>
                        {!generic && `${z.id} · `}
                        {labels[i]} ({z.width * z.depth} m²)
                      </th>
                    ))}
                  </tr>
                </thead>
                <tbody>
                  {observations.map((o, i) => (
                    <tr key={o.time}>
                      <th scope="row">{o.time}</th>
                      <td>{o.minutes}</td>
                      {o.students.map((n, z) => (
                        <td key={z}>
                          {n} · {frames[i].sun.altitude > 0 ? percent(plan.fractions[i][z] * 100, lang) : '—'}
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
              <p>
                {t(
                  'Shade on a 0.5 m grid, weighted by attendance × minutes. Overlapping shadows count once.',
                  'Teduh pada kisi 0,5 m dibobotkan menurut jumlah orang × menit. Tumpang tindih dihitung sekali.',
                )}
              </p>
            </section>
            <section>
              <h2>
                {t('Field checks', 'Pemeriksaan lapangan')} · {t('Minimum spacing', 'Jarak minimum')}{' '}
                {site.minDistance} m
              </h2>
              <table>
                <thead>
                  <tr>
                    <th>ID</th>
                    <th>{t('East', 'Timur')} (m)</th>
                    <th>{t('North', 'Utara')} (m)</th>
                    <th>{t('Roots', 'Akar')}</th>
                    <th>{t('Utilities', 'Utilitas')}</th>
                    <th>{t('Access', 'Akses')}</th>
                  </tr>
                </thead>
                <tbody>
                  {sites.map((c) => (
                    <tr key={c.id}>
                      <th scope="row">{c.id}</th>
                      <td>{c.e}</td>
                      <td>{c.n}</td>
                      {[0, 1, 2].map((i) => (
                        <td key={i}>
                          <span className="print-box" />
                        </td>
                      ))}
                    </tr>
                  ))}
                </tbody>
              </table>
            </section>
            {readings.length > 0 && (
              <section>
                <h2>
                  {t('Field observations', 'Pengamatan lapangan')} ·{' '}
                  {t(
                    'Measured / buildings / difference (pp)',
                    'Terukur / gedung / selisih (poin persentase)',
                  )}
                </h2>
                <table>
                  <thead>
                    <tr>
                      <th>{clock}</th>
                      {site.zones.map((z) => (
                        <th key={z.id}>{z.id}</th>
                      ))}
                    </tr>
                  </thead>
                  <tbody>
                    {observations.map(({ time }) => (
                      <tr key={time}>
                        <th scope="row">{time}</th>
                        {site.zones.map((z) => {
                          const r = readings.find((r) => r.time === time && r.zone === z.id)
                          return (
                            <td key={z.id}>
                              {r
                                ? `${percent(r.measured, lang)} / ${percent(r.simulated, lang)} / ${r.differencePP > 0 ? '+' : ''}${minutes(r.differencePP)}`
                                : '—'}
                            </td>
                          )
                        })}
                      </tr>
                    ))}
                  </tbody>
                </table>
              </section>
            )}
            {((scale && calibration) || paths.length > 0) && (
              <section className="sk-print-scale">
                {scale && calibration && (
                  <p>
                    <b>{t('Scale', 'Skala')}</b> · {calibration.width} × {calibration.height} px · A (
                    {calibration.a.x}, {calibration.a.y}) → B ({calibration.b.x}, {calibration.b.y}){' = '}
                    {calibration.metres} m ·{' '}
                    {scale.metresPerPixel.toLocaleString(lang, { maximumSignificantDigits: 5 })} m/px ·{' '}
                    {t('North up, image omitted', 'Utara di atas, tanpa gambar')}
                  </p>
                )}
                {paths.length > 0 && (
                  <p>
                    <b>{t('Path widths', 'Lebar jalur')}</b> ·{' '}
                    {paths.map((p, i) => `W${i + 1}: ${p.width} m`).join(' · ')}
                  </p>
                )}
              </section>
            )}
            <section className="print-limits">
              <h2>
                {t('Model limits', 'Batas model')} · {t('Crown radius', 'Jari-jari tajuk')}{' '}
                {minutes(tree.radius)} m · {t('Height', 'Tinggi')} {minutes(tree.height)} m
              </h2>
              <p>{model}</p>
            </section>
          </section>,
          document.body,
        )}
    </>
  )
}
