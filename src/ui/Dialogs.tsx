import { useRef, useEffect, type ReactNode } from 'react'
import { X } from 'lucide-react'
import { type Scenario } from '../engine/model'
import { qualityOf, type Quality } from '../maps/quality'
import { type Text, type Lang, names } from './state'
export function Dialog({
  title,
  close,
  children,
  t,
}: {
  title: string
  close: () => void
  children: ReactNode
  t: Text
}) {
  const ref = useRef<HTMLDialogElement>(null)
  useEffect(() => {
    ref.current?.showModal()
  }, [])
  return (
    <dialog ref={ref} aria-labelledby="dialog-title" onClose={close}>
      <header>
        <h2 id="dialog-title">{title}</h2>
        <button className="icon" onClick={() => ref.current?.close()} aria-label={t('Close', 'Tutup')}>
          <X />
        </button>
      </header>
      {children}
    </dialog>
  )
}
export function Settings({
  scenario: s,
  quality,
  apply,
  t,
  lang,
}: {
  scenario: Scenario
  quality?: Quality
  apply: (s: Scenario, mode: Quality) => void
  t: Text
  lang: Lang
}) {
  return (
    <form
      onSubmit={(e) => {
        e.preventDefault()
        const d = new FormData(e.currentTarget)
        const observations = s.observations.map((o, i) => ({
          ...o,
          minutes: Number(d.get('m' + i)),
          students: o.students.map((_, j) => Number(d.get(`${i}-${j}`))),
        }))
        const year = Number(d.get('year'))
        const budget = Number(d.get('budget'))
        const date = String(d.get('date'))
        const changed =
          year !== s.year ||
          budget !== s.budget ||
          date !== s.date ||
          observations.some(
            (o, i) =>
              o.minutes !== s.observations[i].minutes ||
              o.students.some((v, j) => v !== s.observations[i].students[j]),
          )
        apply(changed ? { ...s, observations, year, budget, date } : s, qualityOf(d.get('quality')))
      }}
    >
      <label>
        {t('Simulation date', 'Tanggal simulasi')}
        <input type="date" name="date" required min="0001-01-01" max="9999-12-31" defaultValue={s.date} />
      </label>
      <div className="pair">
        <label>
          {t('Tree budget', 'Batas pohon')}
          <select name="budget" defaultValue={s.budget}>
            {[1, 2, 3, 4, 5].map((k) => (
              <option key={k}>{k}</option>
            ))}
          </select>
        </label>
        <label>
          {t('Canopy year', 'Tahun tajuk')}
          <input type="number" name="year" required min="1" max="10" defaultValue={s.year} />
        </label>
      </div>
      <p>
        {t(
          'Years 1–10 are illustrative canopy sizes, not growth predictions.',
          'Tahun 1–10 adalah ilustrasi ukuran tajuk, bukan prediksi biologis.',
        )}
      </p>
      <h3>{t('Students by zone', 'Siswa per zona')}</h3>
      <table>
        <thead>
          <tr>
            <th>WIB</th>
            {names[lang].map((n) => (
              <th key={n}>{n}</th>
            ))}
            <th>{t('Min', 'Menit')}</th>
          </tr>
        </thead>
        <tbody>
          {s.observations.map((o, i) => (
            <tr key={o.time}>
              <th>{o.time}</th>
              {[...o.students, o.minutes].map((v, j) => {
                const label = names[lang][j] ?? t('Minutes', 'Menit')
                return (
                  <td key={label}>
                    <input
                      aria-label={`${o.time} ${label}`}
                      type="number"
                      name={j === 3 ? 'm' + i : `${i}-${j}`}
                      defaultValue={v}
                      required
                      min="0"
                      max="1000000"
                      step="any"
                    />
                  </td>
                )
              })}
            </tr>
          ))}
        </tbody>
      </table>
      <p>
        {t(
          'Synthetic data. Break only uses the 12:00 row.',
          'Data sintetis. Istirahat saja memakai baris 12.00.',
        )}
      </p>
      {quality && (
        <label className="graphics">
          {t('3D quality', 'Kualitas 3D')}
          <select name="quality" defaultValue={quality}>
            <option value="auto">{t('Automatic', 'Otomatis')}</option>
            <option value="eco">{t('Power saver', 'Hemat daya')}</option>
            <option value="hd">{t('High definition', 'Resolusi tinggi')}</option>
          </select>
        </label>
      )}
      <button type="submit" className="primary">
        {t('Apply', 'Terapkan')}
      </button>
    </form>
  )
}
export function Assumptions({ t }: { t: Text }) {
  return (
    <div className="prose">
      <p>
        {t(
          'Fictional 60 × 48 m school. Yogyakarta (−7.80°, 110.37°) sets the sun only. This date does not represent a full year.',
          'Sekolah fiktif 60 × 48 m. Yogyakarta (−7,80°, 110,37°) hanya acuan matahari. Satu tanggal tidak mewakili setahun.',
        )}
      </p>
      <h3>{t('What counts as shade?', 'Bagaimana teduh dihitung?')}</h3>
      <p>
        {t(
          'On flat ground, SunCalc projects opaque horizontal canopy disks and two 8 m buildings. Each shaded cell center counts once (0.5 × 0.5 m). The grid, not decorative 3D shadows or landscaping, determines the score.',
          'Di tanah datar, posisi matahari dari SunCalc menentukan proyeksi cakram tajuk opak horizontal dan dua gedung 8 m. Tiap pusat sel teduh dihitung sekali (0,5 × 0,5 m). Skor memakai grid, bukan bayangan 3D atau lanskap hias.',
        )}
      </p>
      <p>
        {t(
          'Score = 100 × Σ(students × minutes × shaded fraction) / Σ(students × minutes). Assumes even distribution in each zone and representative durations. Night is excluded. This estimates shaded student-time, not unique students.',
          'Skor = 100 × Σ(siswa × menit × fraksi teduh) / Σ(siswa × menit). Asumsi sebaran merata di tiap zona dan durasi mewakili observasi. Malam dikecualikan. Estimasi porsi waktu siswa yang teduh, bukan siswa unik.',
        )}
      </p>
      <p>
        {t(
          'In 3D, figures illustrate activity near the closest observation time, not a headcount. Power saver reduces motion and resolution.',
          'Figur 3D menggambarkan aktivitas pada waktu pengamatan terdekat, bukan jumlah siswa. Hemat daya mengurangi gerak dan resolusi.',
        )}
      </p>
      <h3>{t('Before planting', 'Sebelum menanam')}</h3>
      <p>
        {t(
          'The 4 m spacing and canopy sizes are examples. No predictions of growth, air temperature, carbon or health. Survey roots, utilities and local suitability on site.',
          'Jarak 4 m dan ukuran tajuk hanya contoh. Tidak memprediksi pertumbuhan, suhu udara, karbon atau kesehatan. Survei akar, utilitas bawah tanah dan kelayakan setempat diperlukan.',
        )}
      </p>
    </div>
  )
}
