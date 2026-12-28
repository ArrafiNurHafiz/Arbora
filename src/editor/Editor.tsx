import { useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  CalendarDays,
  Check,
  ChevronRight,
  Globe2,
  ImagePlus,
  MapPin,
  NotebookPen,
  PanelsTopLeft,
  RotateCcw,
  Route,
  School,
  SquareDashed,
  Sun,
  Trees,
  Undo2,
} from 'lucide-react'
import type { Building, SearchResult } from '../engine/model'
import { evaluate } from '../engine/score'
import { Dialog } from '../ui/Dialogs'
import { delta, percent, type Lang, type Text } from '../ui/state'
import {
  clockLabel,
  comparisons,
  fieldOf,
  maxVertices,
  retainedReadings,
  withField,
  zoneNames,
  type Walk,
} from './field'
import { LocalPlan } from './LocalPlan'
import { Paths, newWalk, type PathEdit } from './Paths'
import { Location, Survey } from './Survey'
import { boundary, place, type Layer, type Selection } from './drawing'
import { Inspector, Schedule, explanation } from './Inspector'
import { Proposal } from './Proposal'
import { SketchMap } from './SketchMap'
import {
  decodeSketch,
  example,
  issue,
  rescale,
  scenarioFor,
  schoolFrames,
  storageKey,
  type Issue,
  type Sketch,
} from './sketch'
import './editor.css'

function load() {
  try {
    const raw = localStorage.getItem(storageKey)
    if (raw === null) return { sketch: example, status: 'example' }
    const sketch = decodeSketch(raw)
    return sketch ? { sketch, status: 'saved' } : { sketch: example, status: 'invalid' }
  } catch {
    return { sketch: example, status: 'unavailable' }
  }
}

type Props = { lang: Lang; setLang: (l: Lang) => void; leave: () => void }

export default function Editor({ lang, setLang, leave }: Props) {
  const t: Text = (en, id) => (lang === 'en' ? en : id)
  const [{ sketch, status }, setDocument] = useState(load)
  const [history, setHistory] = useState<Sketch[]>([])
  const [selection, select] = useState(boundary)
  const [fit, setFit] = useState(false)
  const [dirty, setDirty] = useState(false)
  const [revision, setRevision] = useState(0)
  const [error, setError] = useState<Issue | null>(null)
  const [modal, show] = useState<
    'reset' | 'clear' | 'schedule' | 'leave' | 'location' | 'survey' | 'map' | null
  >(null)
  const [pending, setPending] = useState<{ next: Sketch; focus: Selection; file?: File } | null>(null)
  const [image, setImage] = useState<File>()
  const [path, setPath] = useState<PathEdit | null>(null)
  const [time, setTime] = useState(1)
  const [busy, setBusy] = useState(false)
  const [result, setResult] = useState<SearchResult | 'failed' | null>(null)
  const worker = useRef<Worker | null>(null)
  const output = useRef<HTMLElement>(null)
  const { site, date, budget, observations } = sketch
  const { layer, index } = selection
  const { calibration, generic, paths, offset, readings } = fieldOf(sketch)
  const labels = zoneNames(generic, lang)
  const clock = clockLabel(sketch)
  const frames = useMemo(() => schoolFrames(site, date, offset), [site, date, offset])
  const scenario = useMemo(() => scenarioFor(sketch), [sketch])
  const baseline = useMemo(() => evaluate(scenario, frames, [], site), [site, scenario, frames])
  const best = !dirty && result && result !== 'failed' && !result.error ? result : null
  const plan = useMemo(
    () => (best ? evaluate(scenario, frames, best.ids, site) : baseline),
    [baseline, best, site, scenario, frames],
  )
  const frame = frames[time]
  const latest = comparisons(sketch, baseline).at(-1)
  useEffect(
    () => () => {
      worker.current?.terminate()
      worker.current = null
    },
    [],
  )
  useEffect(() => {
    if (result) output.current?.scrollIntoView({ block: 'nearest' })
  }, [result])

  function choose(next: Selection) {
    select(next)
    setPath(null)
    setDirty(false)
    setError(null)
    setRevision((v) => v + 1)
  }
  function commit(next: Sketch, focus = selection, undo = false, file?: File) {
    const incoming = fieldOf(next)
    const kept =
      !undo && readings.length && incoming.readings === readings
        ? retainedReadings(sketch, next)
        : incoming.readings
    const dropped = kept.length < incoming.readings.length
    const checked = dropped ? withField(next, { readings: kept }) : next
    const problem = issue(checked)
    if (problem) {
      setError(problem)
      return
    }
    show(null)
    if (dropped) {
      setPending({ next: checked, focus, file })
      return
    }
    if (
      next.site !== site ||
      incoming.offset !== offset ||
      next.observations !== observations ||
      next.date !== date ||
      next.budget !== budget
    ) {
      worker.current?.terminate()
      worker.current = null
      setBusy(false)
      setResult(null)
    }
    if (incoming.calibration !== calibration) setImage(file)
    choose(focus)
    setHistory(undo ? history.slice(0, -1) : [...history.slice(-39), sketch])
    try {
      localStorage.setItem(storageKey, JSON.stringify(next))
      setDocument({ sketch: next, status: 'saved' })
    } catch {
      setDocument({ sketch: next, status: 'unavailable' })
    }
  }
  function draw(target: Selection, box: Building) {
    if (target.layer === 'boundary') {
      commit(rescale(sketch, box.width, box.depth, fit), target)
      return
    }
    const next = place(site, target, box, fit)
    const focus = target.index < 0 ? { layer: target.layer, index: next[target.layer].length - 1 } : target
    commit({ ...sketch, site: next }, focus)
  }
  function selectPath(i: number) {
    choose(boundary)
    setPath({ index: i, walk: paths[i] ?? newWalk })
  }
  function editPath(walk: Walk) {
    if (!path) return
    setPath({ ...path, walk })
    setError(null)
    setDirty(true)
  }
  function remove() {
    if (layer !== 'buildings' && layer !== 'candidates') return
    const list = site[layer].filter((_, i) => i !== index)
    commit(
      { ...sketch, site: { ...site, [layer]: list } },
      { layer, index: Math.min(index, list.length - 1) },
    )
  }
  function calculate() {
    setResult(null)
    setBusy(true)
    setError(null)
    try {
      const task = new Worker(new URL('./solve.worker.ts', import.meta.url), { type: 'module' })
      worker.current = task
      function finish(value: SearchResult | 'failed') {
        if (worker.current !== task) return
        task.terminate()
        worker.current = null
        setBusy(false)
        setResult(value)
      }
      task.onmessage = ({ data }: MessageEvent<SearchResult>) => finish(data)
      task.onerror = task.onmessageerror = () => finish('failed')
      task.postMessage({ site, scenario, frames })
    } catch {
      worker.current?.terminate()
      worker.current = null
      setBusy(false)
      setResult('failed')
    }
  }

  const tools = [
    ['boundary', SquareDashed, t('Boundary', 'Batas')],
    ['buildings', School, t('Buildings', 'Gedung')],
    ['zones', PanelsTopLeft, t('Zones', 'Zona')],
    ['candidates', MapPin, t('Points', 'Titik')],
  ] as const
  function switchTool(target: Layer) {
    choose({ layer: target, index: target === 'boundary' || site[target].length ? 0 : -1 })
  }
  const hint = path
    ? path.walk.points.length < maxVertices
      ? t(
          'Tap the centre line from start to end, then save the path.',
          'Ketuk garis tengah dari awal ke akhir, lalu simpan jalur.',
        )
      : t('12 vertices reached. Save or remove a vertex.', 'Batas 12 simpul. Simpan atau hapus simpul.')
    : dirty
      ? t(
          'Apply or cancel the measurements before drawing.',
          'Terapkan atau batalkan ukuran sebelum menggambar.',
        )
      : layer === 'boundary' && calibration
        ? image
          ? t(
              'Map to scale. Trace buildings, paths and zones.',
              'Denah berskala. Jiplak gedung, jalur dan zona.',
            )
          : t(
              'Scale saved. Reopen the local map to see the image.',
              'Skala tersimpan. Buka lagi denah lokal untuk melihat gambar.',
            )
        : layer === 'zones'
          ? t(
              'Drag across open ground to redraw the selected zone, or drag a zone to move it.',
              'Tarik di lahan kosong untuk menggambar ulang zona terpilih, atau geser zona untuk memindahkannya.',
            )
          : layer === 'boundary'
            ? t(
                'Drag the orange corner or tap empty ground to set the new northeast corner.',
                'Geser sudut jingga atau ketuk lahan kosong untuk menentukan sudut timur laut baru.',
              )
            : index === -1
              ? layer === 'candidates'
                ? t('Tap open ground to place a point.', 'Ketuk lahan kosong untuk menambah titik.')
                : t(
                    'Drag to draw a building or tap to place a 6 × 6 m block.',
                    'Tarik untuk menggambar gedung atau ketuk untuk menaruh blok 6 × 6 m.',
                  )
              : layer === 'candidates'
                ? t(
                    'Drag a point to move it. Nearby points are alternatives, not a pair.',
                    'Geser titik untuk memindahkannya. Titik berdekatan adalah alternatif, bukan pasangan.',
                  )
                : t(
                    'Select a shape and drag to move it. Drag the orange corner to resize.',
                    'Pilih bentuk dan geser untuk memindahkannya. Geser sudut jingga untuk mengubah ukuran.',
                  )
  const blocker = !baseline.total
    ? t(
        'Set attendance and minutes for a daylight visit. Check the location and time.',
        'Isi jumlah orang dan menit saat matahari bersinar. Periksa lokasi dan waktu.',
      )
    : site.candidates.length < budget
      ? t('Add more points or lower the tree budget.', 'Tambah titik atau kurangi batas pohon.')
      : ''
  const failure =
    result === 'failed'
      ? t('Calculation failed. Try again.', 'Perhitungan gagal. Coba lagi.')
      : result?.error === 'constraints'
        ? t(
            'No feasible plan. Space points at least 4 m apart or lower the budget.',
            'Tidak ada rencana layak. Beri jarak minimal 4 m antartitik atau kurangi batas pohon.',
          )
        : ''
  const unsaved = status === 'unavailable'
  const newLayer = layer === 'buildings' || layer === 'candidates'
  return (
    <>
      <main className="sk-editor" lang={lang}>
        <header className="sk-head">
          <button
            className="sk-back"
            aria-label={t('Back to ARBORA', 'Kembali ke ARBORA')}
            onClick={() => (dirty || unsaved ? show('leave') : leave())}
          >
            <ArrowLeft />
            <img src="/seed.svg" alt="" />
            <span>ARBORA</span>
          </button>
          <h1>{generic ? t('Site sketch', 'Sketsa lokasi') : t('School sketch', 'Sketsa sekolah')}</h1>
          <div className="languages">
            <Globe2 />
            {(['en', 'id'] as const).map((l) => (
              <button key={l} aria-pressed={l === lang} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </header>
        <div className="sk-work">
          <section className="sk-board" aria-label={t('Drawing board', 'Papan gambar')}>
            <div className="sk-site-tools">
              <button disabled={dirty} onClick={() => show('map')}>
                <ImagePlus />
                {calibration && !image ? t('Reopen map', 'Buka lagi denah') : t('Local map', 'Denah lokal')}
              </button>
              <button disabled={dirty} onClick={() => show('location')}>
                <Globe2 />
                {t('Site & sun', 'Lokasi & matahari')}
              </button>
              <span>
                {clock === 'WIB' ? 'Yogyakarta' : `${site.lat.toFixed(3)}°, ${site.lng.toFixed(3)}°`} ·{' '}
                {clock}
              </span>
            </div>
            <div className="sk-toolbar" role="group" aria-label={t('Drawing tools', 'Alat gambar')}>
              {tools.map(([key, Icon, label]) => (
                <button
                  key={key}
                  onClick={() => switchTool(key)}
                  aria-pressed={!path && layer === key}
                  disabled={dirty}
                >
                  <Icon />
                  {label}
                </button>
              ))}
              <button
                disabled={dirty}
                onClick={() => selectPath(paths.length ? 0 : -1)}
                aria-pressed={!!path}
              >
                <Route />
                {t('Paths', 'Jalur')}
              </button>
              <div className="sk-history">
                <button
                  disabled={dirty || !history.length}
                  onClick={() => commit(history[history.length - 1], boundary, true)}
                  aria-label={t('Undo', 'Urungkan')}
                  title={t('Undo', 'Urungkan')}
                >
                  <Undo2 />
                </button>
                <button
                  onClick={() => show('reset')}
                  aria-label={t('Reset sketch', 'Atur ulang sketsa')}
                  title={t('Reset sketch', 'Atur ulang sketsa')}
                >
                  <RotateCcw />
                </button>
              </div>
            </div>
            <p className={error ? 'sk-warning' : undefined} role="status">
              {error ? explanation(error, t) : hint}
            </p>
            <SketchMap
              {...{ sketch, frame, t, lang, draw, choose, image, path }}
              selection={path ? undefined : selection}
              ids={plan.ids}
              disabled={dirty}
              append={
                path && path.walk.points.length < maxVertices
                  ? (point) => {
                      editPath({ ...path.walk, points: [...path.walk.points, point] })
                    }
                  : undefined
              }
            />
            <div className="sk-legend">
              <b>
                {site.width} × {site.depth} m
              </b>
              <span>{t('Grid', 'Kisi')} 5 m</span>
              <span className="sk-shade">{t('Shadow', 'Bayangan')}</span>
              {paths.length > 0 && (
                <span className="sk-route">
                  {paths.length} {t(paths.length === 1 ? 'path' : 'paths', 'jalur')}
                </span>
              )}
              <span>
                {site.candidates.length} {t('points', 'titik')}
              </span>
            </div>
            <div className="sk-preview">
              <div className="sk-row">
                <b>
                  <Sun />
                  {t('Preview', 'Pratinjau')} · {clock}
                </b>
                <div className="modes">
                  {observations.map((o, i) => (
                    <button key={o.time} aria-pressed={i === time} onClick={() => setTime(i)}>
                      {o.time}
                    </button>
                  ))}
                </div>
              </div>
              <div className="sk-coverage" aria-live="polite">
                {frame.sun.altitude <= 0
                  ? t(
                      'No daylight. This time is excluded.',
                      'Tidak ada sinar matahari. Waktu ini tidak dihitung.',
                    )
                  : site.zones.map((z, i) => (
                      <div key={z.id}>
                        {labels[i]} <b>{percent(plan.fractions[time][i] * 100, lang)}</b>
                      </div>
                    ))}
              </div>
              <button className="sk-observe" disabled={dirty} onClick={() => show('survey')}>
                <NotebookPen />
                {t('Field observations', 'Pengamatan lapangan')} {readings.length || ''}
                <ChevronRight />
              </button>
              {latest && (
                <p className="sk-discrepancy" role="status">
                  {latest.zone} · {latest.time} · {t('Measured', 'Terukur')} {percent(latest.measured, lang)}{' '}
                  · {t('Buildings', 'Gedung')} {percent(latest.simulated, lang)} ·{' '}
                  <b>{delta(latest.differencePP, lang)}</b>
                </p>
              )}
            </div>
          </section>
          <aside className="sk-side">
            {path ? (
              <Paths
                {...{ t, paths, dirty, error }}
                draft={path}
                select={selectPath}
                change={editPath}
                save={(next) => commit(withField(sketch, { paths: next }), boundary)}
                cancel={() => choose(boundary)}
              />
            ) : (
              <Inspector
                key={revision}
                {...{ t, lang, sketch, selection, choose, fit, setFit, dirty, remove }}
                detach={() => commit(withField(sketch, { calibration: null }), boundary)}
                error={dirty || index === -1 ? error : null}
                apply={(box) => draw(selection, box)}
                clear={() => show('clear')}
                edit={() => {
                  setDirty(true)
                  setError(null)
                }}
                cancel={() => {
                  if (newLayer && index === -1) switchTool(site[layer].length ? layer : 'boundary')
                  else choose(selection)
                }}
              />
            )}
            <button className="sk-calendar" disabled={dirty} onClick={() => show('schedule')}>
              <CalendarDays />
              <span>
                {t('Edit schedule', 'Ubah jadwal')}
                <small>
                  {date} · {budget} {t('trees', 'pohon')}
                </small>
              </span>
              <ChevronRight />
            </button>
            <section className="sk-result" ref={output} aria-busy={busy}>
              <div className="sk-row">
                <h2>{best ? t('Planting proposal', 'Usulan tanam') : t('Buildings only', 'Gedung saja')}</h2>
                <strong>{percent(plan.score, lang)}</strong>
              </div>
              <p>
                {t(
                  'Shade weighted by attendance × minutes.',
                  'Teduh dibobotkan menurut jumlah orang × menit.',
                )}
              </p>
              {best ? (
                <>
                  <div className="sk-summary" role="status">
                    <b>{best.ids.join(' · ')}</b>
                    <p>
                      {t('Before', 'Sebelum')}: {percent(baseline.score, lang)} ·{' '}
                      {best.tested.toLocaleString(lang)} {t('feasible plans', 'rencana layak')}
                    </p>
                    <p>
                      {plan.shaded.toLocaleString(lang, { maximumFractionDigits: 1 })} /{' '}
                      {plan.total.toLocaleString(lang)}{' '}
                      {generic
                        ? t('person-minutes shaded', 'menit-orang teduh')
                        : t('student-minutes shaded', 'menit-siswa teduh')}
                    </p>
                  </div>
                  <Proposal {...{ sketch, frames, time, baseline, plan, t, lang }} tested={best.tested} />
                </>
              ) : (
                <>
                  <button
                    className="sk-solid sk-calculate"
                    disabled={busy || dirty || !!blocker}
                    onClick={calculate}
                  >
                    <Trees />
                    {busy ? t('Calculating…', 'Menghitung…') : t('Calculate proposal', 'Hitung usulan')}
                  </button>
                  {(blocker || failure) && (
                    <p role="alert" className="sk-warning">
                      {blocker || failure}
                    </p>
                  )}
                </>
              )}
              <small>
                {t(
                  'Generic trees, year 10 · 4 m spacing. Paths exclude trunks; only zones are scored. Verify on site.',
                  'Pohon generik, tahun ke-10 · jarak 4 m. Batang harus di luar jalur. Skor hanya untuk zona. Periksa di lapangan.',
                )}
              </small>
            </section>
            <div className="sk-local" role="status">
              {unsaved ? (
                <p className="sk-warning">
                  {t(
                    'Local saving unavailable. Changes will be lost when you leave.',
                    'Tidak dapat menyimpan lokal. Perubahan akan hilang saat keluar.',
                  )}
                </p>
              ) : status === 'invalid' ? (
                <p className="sk-warning">
                  {t(
                    'Invalid local sketch. Using the sample until you save an edit.',
                    'Sketsa lokal tidak valid. Contoh digunakan hingga perubahan disimpan.',
                  )}
                </p>
              ) : status === 'example' ? (
                t(
                  'Synthetic example. Edits stay on this device.',
                  'Contoh sintetis. Perubahan tersimpan di perangkat ini.',
                )
              ) : (
                <>
                  <Check />
                  {t('Saved on this device', 'Tersimpan di perangkat ini')}
                </>
              )}
            </div>
          </aside>
        </div>
      </main>
      {modal === 'map' && (
        <LocalPlan
          {...{ t, lang, sketch }}
          attached={image}
          close={() => show(null)}
          save={(next, file) => commit(next, boundary, false, file)}
        />
      )}
      {modal === 'location' && (
        <Location {...{ t, sketch }} close={() => show(null)} save={(next) => commit(next)} />
      )}
      {modal === 'survey' && (
        <Survey
          {...{ t, lang, sketch, frames, baseline, time }}
          close={() => show(null)}
          save={(next) => commit(next)}
        />
      )}
      {pending && (
        <Dialog
          t={t}
          title={t('Remove affected readings?', 'Hapus pengamatan terdampak?')}
          close={() => setPending(null)}
        >
          <p>
            {t(
              'The date, location or zone has changed. Readings for the old conditions cannot be reused. You can undo this edit.',
              'Tanggal, lokasi atau zona berubah. Pengamatan pada kondisi lama tidak bisa dipakai lagi. Perubahan ini bisa diurungkan.',
            )}
          </p>
          <div className="sk-actions">
            <button onClick={() => setPending(null)}>{t('Cancel', 'Batal')}</button>
            <button
              className="sk-solid"
              onClick={() => {
                setPending(null)
                commit(pending.next, pending.focus, false, pending.file)
              }}
            >
              {t('Remove & apply', 'Hapus & terapkan')}
            </button>
          </div>
        </Dialog>
      )}
      {modal === 'schedule' && (
        <Schedule
          {...{ t, lang, sketch }}
          close={() => show(null)}
          save={(next) => {
            commit(next)
          }}
        />
      )}
      {modal === 'clear' && (
        <Dialog
          t={t}
          title={t('Clear buildings and points?', 'Kosongkan gedung dan titik?')}
          close={() => show(null)}
        >
          <p>
            {t(
              'Keep the boundary, three zones and schedule. Draw your own buildings and planting points.',
              'Batas, tiga zona dan jadwal tetap ada. Gambar gedung dan titik tanam Anda sendiri.',
            )}
          </p>
          <div className="sk-actions">
            <button onClick={() => show(null)}>{t('Cancel', 'Batal')}</button>
            <button
              className="sk-solid"
              onClick={() => {
                commit({ ...sketch, site: { ...site, buildings: [], candidates: [] } }, boundary)
                show(null)
              }}
            >
              {t('Clear', 'Kosongkan')}
            </button>
          </div>
        </Dialog>
      )}
      {(modal === 'reset' || modal === 'leave') && (
        <Dialog
          t={t}
          title={
            modal === 'reset'
              ? t('Reset sketch?', 'Atur ulang sketsa?')
              : t('Leave sketch?', 'Keluar dari sketsa?')
          }
          close={() => show(null)}
        >
          <p>
            {modal === 'reset'
              ? t(
                  'Replace the layout, location, schedule and field observations with the school sample? Undo restores the data, not the image.',
                  'Ganti denah, lokasi, jadwal dan pengamatan dengan contoh sekolah? Urungkan memulihkan data, bukan gambar.',
                )
              : t('Unsaved changes will be lost.', 'Perubahan yang belum disimpan akan hilang.')}
          </p>
          <div className="sk-actions">
            <button onClick={() => show(null)}>{t('Cancel', 'Batal')}</button>
            <button
              className="sk-solid"
              onClick={() => {
                if (modal === 'leave') leave()
                else {
                  commit(example, boundary)
                  setTime(1)
                  setFit(false)
                  show(null)
                }
              }}
            >
              {modal === 'reset' ? t('Reset', 'Atur ulang') : t('Leave', 'Keluar')}
            </button>
          </div>
        </Dialog>
      )}
    </>
  )
}
