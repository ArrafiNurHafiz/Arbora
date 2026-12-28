import { Check, Plus, Trash2 } from 'lucide-react'
import type { Building } from '../engine/model'
import { Dialog } from '../ui/Dialogs'
import type { Lang, Text } from '../ui/state'
import { clockLabel, fieldOf, maxSide, zoneNames } from './field'
import { dimensions, type Selection } from './drawing'
import { maxBuildings, maxPoints, type Issue, type Sketch } from './sketch'

type Language = { t: Text; lang: Lang }

export function explanation(reason: Issue, t: Text) {
  const messages = {
    invalid: t('Check the sketch values.', 'Periksa nilai sketsa.'),
    date: t('Choose a valid date.', 'Pilih tanggal yang valid.'),
    schedule: t('Use 0–180 minutes and 0–9,999 people.', 'Gunakan 0–180 menit dan 0–9.999 orang.'),
    scale: t('Remove the map scale before resizing.', 'Hapus skala denah sebelum mengubah ukuran.'),
    location: t('Check the coordinates and UTC offset.', 'Periksa koordinat dan selisih UTC.'),
    path: t(
      'Use 2–12 distinct consecutive vertices and a width of 0.5–8 m.',
      'Gunakan 2–12 simpul berurutan yang berbeda dan lebar 0,5–8 m.',
    ),
    pathOutside: t(
      'Keep the whole path inside the boundary, including its rounded ends.',
      'Pastikan seluruh jalur dan ujungnya yang bulat ada di dalam batas.',
    ),
    pathOccupied: t(
      'Keep planting points clear of paths, including edges.',
      'Jauhkan titik tanam dari jalur, termasuk tepinya.',
    ),
    pathBuilding: t('Separate paths from buildings.', 'Pisahkan jalur dari gedung.'),
    reading: t('Use 0–100% during daylight.', 'Gunakan 0–100% saat matahari bersinar.'),
    size: t('Keep both sides between 12 and 120 m.', 'Gunakan ukuran 12–120 m untuk kedua sisi.'),
    height: t('Use a height of 1–30 m.', 'Gunakan tinggi 1–30 m.'),
    footprint: t('Draw at least 1 m in both directions.', 'Gambar minimal 1 m pada kedua sisi.'),
    area: t('Reduce each zone to 400 m² or less.', 'Batasi tiap zona hingga 400 m².'),
    outside: t(
      'Keep all buildings and zones inside the boundary.',
      'Pastikan gedung dan zona di dalam batas.',
    ),
    overlap: t('Separate overlapping zones or buildings.', 'Pisahkan zona atau gedung yang bertumpuk.'),
    inset: t(
      'Keep points at least 0.5 m inside the boundary.',
      'Beri jarak minimal 0,5 m dari batas ke titik.',
    ),
    occupied: t(
      'Move points clear of buildings and zones, including edges.',
      'Jauhkan titik dari gedung dan zona, termasuk tepinya.',
    ),
    duplicate: t(
      'A point already exists there. Pick another spot.',
      'Sudah ada titik di sana. Pilih lokasi lain.',
    ),
  }
  return messages[reason]
}

type Props = Language & {
  sketch: Sketch
  detach: () => void
  selection: Selection
  choose: (s: Selection) => void
  apply: (box: Building) => void
  remove: () => void
  clear: () => void
  fit: boolean
  setFit: (fit: boolean) => void
  dirty: boolean
  edit: () => void
  cancel: () => void
  error: Issue | null
}

export function Inspector({
  t,
  lang,
  sketch,
  detach,
  selection,
  choose,
  apply,
  remove,
  clear,
  fit,
  setFit,
  dirty,
  edit,
  cancel,
  error,
}: Props) {
  const { layer, index } = selection
  const { site } = sketch
  const { generic, calibration } = fieldOf(sketch)
  const zones = zoneNames(generic, lang)
  const newItem = index < 0
  const boundary = layer === 'boundary'
  const point = layer === 'candidates'
  const building = layer === 'buildings'
  const box = dimensions(site, selection)
  const labels = building
    ? site.buildings.map((b, i) => `B${i + 1} · ${b.height} m`)
    : point
      ? site.candidates.map((c) => `${c.id} · (${c.e}, ${c.n})`)
      : site.zones.map((z, i) => (generic ? zones[i] : `${z.id} · ${zones[i]}`))
  const limit = point ? maxPoints : maxBuildings
  const noun = point
    ? t('Planting point', 'Titik tanam')
    : building
      ? t('Building', 'Gedung')
      : t('Zone', 'Zona')
  const add = point ? t('Add point', 'Tambah titik') : t('Add building', 'Tambah gedung')
  const heading = boundary ? t('Site boundary', 'Batas lokasi') : newItem ? add : noun
  function field(id: keyof Building, label: string, min: number, max: number) {
    return (
      <label>
        {label} (m)
        <input
          name={id}
          type="number"
          inputMode="decimal"
          min={min}
          max={max}
          step="0.5"
          defaultValue={box[id]}
          required
        />
      </label>
    )
  }
  return (
    <section className="sk-inspect">
      <div className="sk-row">
        <h2>{heading}</h2>
        {(point || building) && !newItem && (
          <button
            className="sk-light"
            onClick={() => choose({ layer, index: -1 })}
            disabled={dirty || labels.length >= limit}
          >
            <Plus />
            {add}
          </button>
        )}
      </div>
      {!boundary && (
        <div className="sk-row">
          <select
            aria-label={noun}
            value={index}
            disabled={dirty || !labels.length}
            onChange={(event) => choose({ layer, index: Number(event.target.value) })}
          >
            {newItem && <option value={-1}>{add}</option>}
            {labels.map((label, i) => (
              <option key={label} value={i}>
                {label}
              </option>
            ))}
          </select>
          {(point || building) && !newItem && (
            <button className="sk-remove" onClick={remove} disabled={dirty}>
              <Trash2 />
              {t('Remove', 'Hapus')}
            </button>
          )}
        </div>
      )}
      {boundary && calibration ? (
        <>
          <small>
            {site.width} × {site.depth} m · {calibration.metres} m {t('between A and B', 'antara A dan B')}
          </small>
          <button className="sk-clear" onClick={detach}>
            {t('Remove map & scale', 'Hapus denah & skala')}
          </button>
        </>
      ) : (
        <form
          aria-label={heading}
          aria-describedby={error ? 'sk-error' : undefined}
          onInput={edit}
          onSubmit={(event) => {
            event.preventDefault()
            const fields = new FormData(event.currentTarget)
            const next = { ...box }
            for (const key of ['e', 'n', 'width', 'depth', 'height'] as const) {
              if (fields.has(key)) next[key] = Number(fields.get(key))
            }
            apply(next)
          }}
        >
          <div className="sk-fields">
            {!boundary && (
              <>
                {field('e', t('East', 'Timur'), point ? 0.5 : 0, site.width)}
                {field('n', t('North', 'Utara'), point ? 0.5 : 0, site.depth)}
              </>
            )}
            {!point && (
              <>
                {field('width', t('Width', 'Lebar'), boundary ? 12 : 1, maxSide)}
                {field('depth', t('Depth', 'Panjang'), boundary ? 12 : 1, maxSide)}
              </>
            )}
            {building && field('height', t('Height', 'Tinggi'), 1, 30)}
          </div>
          {boundary && (
            <label className="sk-fit">
              <input
                type="checkbox"
                checked={fit}
                onInput={(e) => e.stopPropagation()}
                onChange={(event) => setFit(event.target.checked)}
              />
              {t('Scale the layout with the boundary', 'Sesuaikan denah dengan ukuran batas')}
            </label>
          )}
          <small>
            {boundary
              ? t(
                  '12–120 m per side. The southwest corner stays at (0, 0).',
                  '12–120 m per sisi. Sudut barat daya tetap di (0, 0).',
                )
              : t('Measure east and north from (0, 0) to the ', 'Ukur ke timur dan utara dari (0, 0) ke ') +
                (point ? t('trunk.', 'batang.') : t('southwest corner.', 'sudut barat daya.'))}
            {layer === 'zones' && t(' Up to 400 m².', ' Maksimal 400 m².')}
            {(point || building) && ` ${labels.length}/${limit}.`}
          </small>
          {error && (
            <p id="sk-error" className="sk-warning" role="alert">
              {explanation(error, t)}
            </p>
          )}
          {(dirty || newItem) && (
            <div className="sk-actions">
              <button type="button" onClick={cancel}>
                {t('Cancel', 'Batal')}
              </button>
              <button type="submit" className="sk-solid">
                <Check />
                {newItem ? add : t('Apply', 'Terapkan')}
              </button>
            </div>
          )}
        </form>
      )}
      {boundary && !dirty && !!(site.buildings.length || site.candidates.length) && (
        <button className="sk-clear" onClick={clear}>
          <Trash2 />
          {t('Clear buildings and points', 'Kosongkan gedung dan titik')}
        </button>
      )}
    </section>
  )
}

export function Schedule({
  t,
  lang,
  sketch,
  save,
  close,
}: Language & {
  sketch: Sketch
  save: (next: Sketch) => void
  close: () => void
}) {
  const labels = zoneNames(fieldOf(sketch).generic, lang)
  return (
    <Dialog title={t('Visit schedule', 'Jadwal kunjungan')} close={close} t={t}>
      <form
        className="sk-schedule"
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const observations = sketch.observations.map(({ time, students }, i) => ({
            time,
            minutes: Number(data.get(`m${i}`)),
            students: students.map((_, z) => Number(data.get(`${i}-${z}`))),
          }))
          save({
            ...sketch,
            observations,
            date: String(data.get('date')),
            budget: Number(data.get('budget')),
          })
        }}
      >
        <div className="sk-fields">
          <label>
            {t('Simulation date', 'Tanggal simulasi')}
            <input
              type="date"
              name="date"
              min="0001-01-01"
              max="9999-12-31"
              defaultValue={sketch.date}
              required
            />
          </label>
          <label>
            {t('Tree budget', 'Batas pohon')}
            <select name="budget" defaultValue={sketch.budget}>
              {[1, 2, 3, 4, 5].map((n) => (
                <option key={n}>{n}</option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {t(
            'Enter attendance by zone and the duration of each visit. Zero excludes that visit.',
            'Isi jumlah orang per zona dan durasi tiap kunjungan. Nol berarti kunjungan tidak dihitung.',
          )}
        </p>
        <table>
          <thead>
            <tr>
              <th>{t('Time', 'Waktu')}</th>
              {labels.map((name) => (
                <th key={name}>{name}</th>
              ))}
              <th>{t('Min', 'Menit')}</th>
            </tr>
          </thead>
          <tbody>
            {sketch.observations.map(({ time, students, minutes }, i) => (
              <tr key={time}>
                <th scope="row">{time}</th>
                {students.map((n, z) => (
                  <td key={z}>
                    <input
                      type="number"
                      name={`${i}-${z}`}
                      min={0}
                      max={9999}
                      required
                      inputMode="numeric"
                      aria-label={`${time} ${labels[z]}`}
                      defaultValue={n}
                    />
                  </td>
                ))}
                <td>
                  <input
                    type="number"
                    name={`m${i}`}
                    min={0}
                    max={180}
                    required
                    inputMode="numeric"
                    aria-label={`${time} ${t('minutes', 'menit')}`}
                    defaultValue={minutes}
                  />
                </td>
              </tr>
            ))}
          </tbody>
        </table>
        <p>
          {clockLabel(sketch)} · {t('Use totals only, not names.', 'Masukkan jumlah saja, tanpa nama.')}
        </p>
        <div className="sk-actions">
          <button type="button" onClick={close}>
            {t('Cancel', 'Batal')}
          </button>
          <button type="submit" className="sk-solid">
            <Check />
            {t('Apply schedule', 'Terapkan jadwal')}
          </button>
        </div>
      </form>
    </Dialog>
  )
}
