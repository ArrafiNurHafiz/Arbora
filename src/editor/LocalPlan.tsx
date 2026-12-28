import { useRef, useState } from 'react'
import { ImagePlus, Ruler } from 'lucide-react'
import { Dialog } from '../ui/Dialogs'
import type { Lang, Text } from '../ui/state'
import { calibratedSize, fieldOf, snap, withField, type Pixel } from './field'
import { readMap, useMapURL, type LocalMap } from './image'
import { explanation } from './Inspector'
import { issue, rescale, type Sketch } from './sketch'

type Props = {
  sketch: Sketch
  t: Text
  lang: Lang
  close: () => void
  save: (next: Sketch, file: File) => void
  attached?: File
}

export function LocalPlan(props: Props) {
  const { sketch, t, close, attached } = props
  const { calibration } = fieldOf(sketch)
  const [map, setMap] = useState<LocalMap | null>(() =>
    attached && calibration ? { file: attached, width: calibration.width, height: calibration.height } : null,
  )
  const [status, setStatus] = useState<'ready' | 'loading' | 'failed'>('ready')
  return (
    <Dialog title={t('Local map', 'Denah lokal')} close={close} t={t}>
      <p>
        {t(
          'Choose a flat, north-up plan. The image stays in this tab only. Reopen it after reload.',
          'Pilih denah datar dengan utara di atas. Gambar hanya ada di tab ini. Pilih lagi setelah memuat ulang.',
        )}
      </p>
      {calibration && !attached && (
        <p>
          {t(
            'Reopen the same image to reuse its scale:',
            'Buka gambar yang sama untuk memakai skalanya lagi:',
          )}{' '}
          {calibration.width} × {calibration.height} px.
        </p>
      )}
      <label className="sk-file">
        <span>
          <ImagePlus /> {t('Choose map image', 'Pilih gambar denah')}
        </span>
        <input
          type="file"
          accept="image/png,image/jpeg"
          disabled={status === 'loading'}
          aria-describedby="sk-file-help"
          onChange={async (event) => {
            const file = event.target.files?.[0]
            event.target.value = ''
            if (!file) return
            setStatus('loading')
            setMap(null)
            try {
              const next = await readMap(file)
              setMap(next)
              setStatus(next ? 'ready' : 'failed')
            } catch {
              setStatus('failed')
            }
          }}
        />
      </label>
      <p id="sk-file-help">
        PNG / JPEG · 8 MiB · 16 MP · {t('max 8,192 px per side', 'maks. 8.192 px per sisi')}
      </p>
      {status === 'loading' && <p role="status">{t('Reading map…', 'Membaca denah…')}</p>}
      {status === 'failed' && (
        <p className="sk-warning" role="alert">
          {t(
            'Cannot read this map. Choose a valid still image within the limits.',
            'Denah tidak dapat dibaca. Pilih gambar diam yang valid sesuai batas.',
          )}
        </p>
      )}
      {map && <CalibrationForm {...props} map={map} />}
    </Dialog>
  )
}

function CalibrationForm({ map, sketch, t, lang, close, save }: Props & { map: LocalMap }) {
  const { width, height, file } = map
  const source = useMapURL(file)
  const { calibration } = fieldOf(sketch)
  const saved = calibration?.width === width && calibration.height === height ? calibration : null
  const empty = { x: NaN, y: NaN }
  const [points, setPoints] = useState<Pixel[]>(() => (saved ? [saved.a, saved.b] : [empty, empty]))
  const coordinates = useRef<HTMLDetailsElement>(null)
  const [metres, setMetres] = useState(() => saved?.metres.toString() ?? '')
  const [clear, setClear] = useState(false)
  const [a, b] = points
  const scale = { width, height, a, b, metres: Number(metres) }
  const size = calibratedSize(scale)
  const unit = Math.max(width, height) / 60
  const placed = points.map((p) => Number.isFinite(p.x) && Number.isFinite(p.y))
  function layout() {
    if (!size) return null
    const { width, depth } = size
    if (!clear) return withField(rescale(sketch, width, depth, true), { calibration: scale })
    const zones = sketch.site.zones.map(({ id }, i) => ({
      id,
      e: 1,
      n: snap(1 + (i * depth) / 3),
      width: Math.min(6, width - 2),
      depth: 2,
    }))
    const site = { ...sketch.site, width, depth, buildings: [], candidates: [], zones }
    return withField({ ...sketch, site }, { calibration: scale, paths: [], readings: [] })
  }
  const next = layout()
  // The editor asks before dropping observations whose location has changed.
  const problem = next && issue(withField(next, { readings: [] }))
  return (
    <form
      className="sk-calibration"
      onSubmit={(event) => {
        event.preventDefault()
        if (next && !problem) save(next, file)
      }}
    >
      <p>
        {t(
          'Tap two points a known distance apart. Tap again to restart.',
          'Ketuk dua titik yang jaraknya diketahui. Ketuk lagi untuk mengulang.',
        )}
      </p>
      <svg
        role="img"
        aria-label={t('Calibration image', 'Gambar kalibrasi')}
        tabIndex={0}
        aria-keyshortcuts="Enter"
        aria-describedby="sk-calibration-hint"
        onKeyDown={(event) => {
          if (event.key !== 'Enter' || !coordinates.current) return
          event.preventDefault()
          coordinates.current.open = true
          coordinates.current.querySelector('input')?.focus()
        }}
        viewBox={`0 0 ${width} ${height}`}
        style={{ aspectRatio: `${width} / ${height}` }}
        onClick={(event) => {
          const { x, y } = new DOMPoint(event.clientX, event.clientY).matrixTransform(
            event.currentTarget.getScreenCTM()!.inverse(),
          )
          if (x < 0 || y < 0 || x > width || y > height) return
          const point = { x: Math.round(x), y: Math.round(y) }
          setPoints(placed[0] && !placed[1] ? [a, point] : [point, empty])
        }}
      >
        {source && <image href={source} width={width} height={height} />}
        {placed.every(Boolean) && (
          <line x1={a.x} y1={a.y} x2={b.x} y2={b.y} stroke="#ff9b2c" strokeWidth={unit * 0.6} />
        )}
        {points.map(
          (point, i) =>
            placed[i] && (
              <g key={i} transform={`translate(${point.x} ${point.y}) scale(${unit})`}>
                <circle r="1.7" fill="#143f33" stroke="white" strokeWidth="0.25" />
                <text
                  textAnchor="middle"
                  dominantBaseline="central"
                  fill="white"
                  fontSize="2.2"
                  fontWeight="700"
                >
                  {i ? 'B' : 'A'}
                </text>
              </g>
            ),
        )}
      </svg>
      <details ref={coordinates}>
        <summary id="sk-calibration-hint">
          {t('Pixel coordinates', 'Koordinat piksel')} · {width} × {height} · Enter
        </summary>
        <small>{t('From the top left, right and down.', 'Dari kiri atas, ke kanan dan ke bawah.')}</small>
        <div className="sk-fields">
          {points.map((point, i) =>
            (['x', 'y'] as const).map((axis) => (
              <label key={i + axis}>
                {i ? 'B' : 'A'} · {axis.toUpperCase()} (px)
                <input
                  type="number"
                  inputMode="numeric"
                  min={0}
                  max={axis === 'x' ? width : height}
                  value={Number.isFinite(point[axis]) ? point[axis] : ''}
                  onChange={(event) => {
                    const updated = points.slice()
                    updated[i] = { ...point, [axis]: event.target.valueAsNumber }
                    setPoints(updated)
                  }}
                />
              </label>
            )),
          )}
        </div>
      </details>
      <label>
        {t('Known distance (m)', 'Jarak diketahui (m)')}
        <input
          type="number"
          inputMode="decimal"
          step="any"
          min="0"
          required
          value={metres}
          onChange={(event) => setMetres(event.target.value)}
          aria-describedby="sk-scale"
        />
      </label>
      <p role="status" id="sk-scale">
        {!placed.every(Boolean)
          ? t('Next point: ', 'Titik berikutnya: ') + (placed[0] ? 'B' : 'A')
          : size
            ? `${size.width} × ${size.depth} m · ${size.metresPerPixel.toLocaleString(lang, { maximumSignificantDigits: 4 })} m/px`
            : t(
                'Use distinct points (≥2 px) and a distance giving 12–120 m per side.',
                'Pisahkan kedua titik (≥2 px) dan gunakan jarak yang menghasilkan 12–120 m per sisi.',
              )}
      </p>
      <label>
        {t('When applying scale', 'Saat menerapkan skala')}
        <select
          value={clear ? 'clear' : 'fit'}
          onChange={(event) => setClear(event.target.value === 'clear')}
        >
          <option value="fit">{t('Fit current layout to map', 'Sesuaikan denah saat ini')}</option>
          <option value="clear">{t('Start with three small zones', 'Mulai dengan tiga zona kecil')}</option>
        </select>
      </label>
      <p>
        {clear
          ? t(
              'Replaces all drawings and readings. You can undo this.',
              'Semua gambar dan pengamatan diganti. Bisa diurungkan.',
            )
          : t(
              'Corners snap to 0.5 m. Heights and path widths stay fixed.',
              'Sudut dibulatkan ke 0,5 m. Tinggi dan lebar jalur tetap.',
            )}
      </p>
      {problem && (
        <p role="alert" className="sk-warning">
          {explanation(problem, t)} {t('Try starting with three zones.', 'Coba mulai dengan tiga zona.')}
        </p>
      )}
      <div className="sk-actions">
        <button type="button" onClick={close}>
          {t('Cancel', 'Batal')}
        </button>
        <button type="submit" className="sk-solid" disabled={!next || !!problem}>
          <Ruler />
          {t('Apply scale', 'Terapkan skala')}
        </button>
      </div>
    </form>
  )
}
