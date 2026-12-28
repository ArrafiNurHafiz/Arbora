import { useState } from 'react'
import { Check, Trash2 } from 'lucide-react'
import type { Frame, PlanResult } from '../engine/model'
import { Dialog } from '../ui/Dialogs'
import { delta, percent, type Lang, type Text } from '../ui/state'
import { clockLabel, comparisons, fieldOf, withField, zoneNames } from './field'
import type { Sketch } from './sketch'

type Props = {
  sketch: Sketch
  t: Text
  close: () => void
  save: (next: Sketch) => void
}

export function Location({ sketch, t, close, save }: Props) {
  const { offset, generic } = fieldOf(sketch)
  return (
    <Dialog t={t} title={t('Site & sun', 'Lokasi & matahari')} close={close}>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const data = new FormData(event.currentTarget)
          const site = { ...sketch.site, lat: Number(data.get('lat')), lng: Number(data.get('lng')) }
          save(
            withField(
              { ...sketch, site },
              { generic: data.get('site') === 'generic', offset: String(data.get('offset')) },
            ),
          )
        }}
      >
        <label>
          {t('Site type', 'Jenis lokasi')}
          <select name="site" defaultValue={generic ? 'generic' : 'school'}>
            <option value="school">{t('School', 'Sekolah')}</option>
            <option value="generic">{t('Other site', 'Lokasi lain')}</option>
          </select>
        </label>
        <p>
          {t(
            'Approximate coordinates are enough. Use negative values for south and west.',
            'Cukup gunakan perkiraan koordinat. Gunakan nilai negatif untuk selatan dan barat.',
          )}
        </p>
        <div className="sk-fields">
          <label>
            {t('Latitude', 'Lintang')}
            <input
              name="lat"
              type="number"
              required
              step="any"
              min="-90"
              max="90"
              defaultValue={sketch.site.lat}
            />
          </label>
          <label>
            {t('Longitude', 'Bujur')}
            <input
              name="lng"
              type="number"
              required
              step="any"
              min="-180"
              max="180"
              defaultValue={sketch.site.lng}
            />
          </label>
        </div>
        <p id="sk-offset-help">
          {t(
            'Enter the UTC offset on the simulation date, including daylight saving if applicable.',
            'Isi selisih UTC pada tanggal simulasi, termasuk penyesuaian musim jika berlaku.',
          )}{' '}
          −12:00 … +14:00.
        </p>
        <label>
          {t('UTC offset (±HH:MM)', 'Selisih UTC (±JJ:MM)')}
          <input
            name="offset"
            required
            defaultValue={offset}
            maxLength={6}
            aria-describedby="sk-offset-help"
            pattern={String.raw`(?:\+(?:(?:0[0-9]|1[0-3]):[0-5][0-9]|14:00)|-(?:(?:0[0-9]|1[01]):[0-5][0-9]|12:00))`}
          />
        </label>
        <p>
          {t(
            'Coordinates are saved on this device and included in print and JSON. Do not enter a private address.',
            'Koordinat disimpan di perangkat ini dan disertakan di hasil cetak dan JSON. Jangan masukkan alamat pribadi.',
          )}
        </p>
        <div className="sk-actions">
          <button type="button" onClick={close}>
            {t('Cancel', 'Batal')}
          </button>
          <button className="sk-solid" type="submit">
            <Check />
            {t('Apply location', 'Terapkan lokasi')}
          </button>
        </div>
      </form>
    </Dialog>
  )
}

export function Survey({
  sketch,
  frames,
  baseline,
  time,
  lang,
  t,
  close,
  save,
}: Props & {
  frames: Frame[]
  baseline: PlanResult
  time: number
  lang: Lang
}) {
  const { readings, generic } = fieldOf(sketch)
  const [slot, setSlot] = useState(time)
  const [zone, setZone] = useState(0)
  const zones = zoneNames(generic, lang)
  const frame = frames[slot]
  const id = sketch.site.zones[zone].id
  const simulated = 100 * baseline.fractions[slot][zone]
  const day = frame.sun.altitude > 0
  const filtered = readings.filter((r) => r.zone !== id || r.time !== frame.time)
  return (
    <Dialog t={t} title={t('Field observations', 'Pengamatan lapangan')} close={close}>
      <p>
        <b>
          {sketch.date} · {clockLabel(sketch)}
        </b>
      </p>
      <p>
        {t(
          'Estimate the shaded share of a zone. Compare it with the current buildings only, before proposed trees. Readings do not change the score.',
          'Perkirakan persentase zona yang teduh. Bandingkan dengan simulasi gedung saat ini, sebelum usulan pohon. Pengamatan tidak mengubah skor.',
        )}
      </p>
      <form
        onSubmit={(event) => {
          event.preventDefault()
          if (!day) return
          const measured = Number(new FormData(event.currentTarget).get('measured'))
          save(withField(sketch, { readings: [...filtered, { time: frame.time, zone: id, measured }] }))
        }}
      >
        <div className="sk-fields">
          <label>
            {t('Observed zone', 'Zona pengamatan')}
            <select value={zone} onChange={(event) => setZone(Number(event.target.value))}>
              {zones.map((name, i) => (
                <option key={name} value={i}>
                  {name}
                </option>
              ))}
            </select>
          </label>
          <label>
            {t('Local time', 'Waktu lokal')}
            <select value={slot} onChange={(event) => setSlot(Number(event.target.value))}>
              {frames.map(({ time }, i) => (
                <option key={time} value={i}>
                  {time}
                </option>
              ))}
            </select>
          </label>
        </div>
        <p>
          {day
            ? `${t('Simulated shade', 'Teduh simulasi')}: ${percent(simulated, lang)}`
            : t(
                'No daylight. Choose another time or date.',
                'Matahari di bawah cakrawala. Pilih waktu atau tanggal lain.',
              )}
        </p>
        <label>
          {t('Measured shade (%)', 'Teduh terukur (%)')}
          <input
            key={id + frame.time}
            type="number"
            min="0"
            max="100"
            step="any"
            required
            disabled={!day}
            inputMode="decimal"
            name="measured"
            defaultValue={readings.find((r) => r.zone === id && r.time === frame.time)?.measured}
          />
        </label>
        <div className="sk-actions">
          {filtered.length !== readings.length && (
            <button type="button" onClick={() => save(withField(sketch, { readings: filtered }))}>
              <Trash2 />
              {t('Remove', 'Hapus')}
            </button>
          )}
          <button type="submit" className="sk-solid" disabled={!day}>
            <Check />
            {t('Save reading', 'Simpan pengamatan')}
          </button>
        </div>
      </form>
      {readings.length > 0 && (
        <div className="sk-readings">
          <p>
            {t(
              'Difference = measured − simulated (percentage points).',
              'Selisih = terukur − simulasi (poin persentase).',
            )}
          </p>
          {comparisons(sketch, baseline).map((r) => (
            <div key={r.zone + r.time}>
              <b>
                {r.zone} · {r.time}
              </b>
              <span>
                {percent(r.measured, lang)} − {percent(r.simulated, lang)}
              </span>
              <strong>{delta(r.differencePP, lang)}</strong>
            </div>
          ))}
        </div>
      )}
    </Dialog>
  )
}
