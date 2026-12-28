import { lazy, Suspense, useEffect, useMemo, useRef, useState, useSyncExternalStore } from 'react'
import {
  ArrowRight,
  ChartNoAxesCombined,
  CalendarDays,
  ChevronRight,
  BookOpen,
  ChevronDown,
  CircleHelp,
  Compass,
  Columns2,
  Leaf,
  Volume2,
  Download,
  FileJson,
  Globe2,
  MapPin,
  Route,
  Printer,
  SlidersHorizontal,
  Sparkles,
  Sun,
  Trees,
  Undo2,
} from 'lucide-react'
import { campus, initial, type Scenario, type TreeProfile } from '../engine/model'
import type { SearchReport } from '../engine/alternatives'
import { BackupDialog } from './BackupDialog'
import { frameForSite, sunAt } from '../engine/geometry'
import { GrovePanel } from './GrovePanel'
import { downloadJSON } from './download'
import { plantProfile, plantName } from '../plants/catalog'
import { useAmbience } from './ambience'
import { Explore, Tour } from './Explore'
import { Lesson, ShadeSlider } from './FieldLab'
import { evaluate } from '../engine/score'
import { impact, exclusiveShade } from '../engine/impact'
import { Impact } from './Impact'
import { SchoolMap } from '../maps/SchoolMap'
import { useLifeClock } from '../maps/lifeClock'
import { Conversation, TalkButton } from '../maps/Conversation'
import { classmates } from '../maps/friends'
import { schoolSchedule } from '../maps/schoolSchedule'
import { loadQuality, qualityKey } from '../maps/quality'
import type { MapProps, ShotPair } from '../maps/types'
import { Assumptions, Dialog, Settings } from './Dialogs'
import { key, load, names, percent, wellSpaced, type Text } from './state'
import { Comparison, PrintReport } from './Report'
import { Results, SiteEditor, Score } from './Results'
import { MapTools, Timeline, Contours } from './Tools'
import { Campaign } from '../missions/Campaign'
function watchRoute(fn: () => void) {
  window.addEventListener('hashchange', fn)
  return () => window.removeEventListener('hashchange', fn)
}
const currentRoute = () => location.hash
const Editor = lazy(() => import('../editor/Editor'))
const Guide = lazy(() => import('../plants/Guide'))
const Calendar = lazy(() => import('./Calendar'))
const Ecosystem = lazy(() => import('../plants/Ecosystem'))
const Scene = lazy(() => import('../maps/Scene'))
const motion = matchMedia('(prefers-reduced-motion: reduce)')
function subscribe(fn: () => void) {
  motion.addEventListener('change', fn)
  return () => motion.removeEventListener('change', fn)
}
function supportsGL() {
  if (!window.WebGL2RenderingContext) return false
  const gl = document.createElement('canvas').getContext('webgl2')
  gl?.getExtension('WEBGL_lose_context')?.loseContext()
  return !!gl
}
type View = 'manual' | 'best' | 'base'
type Box =
  | 'help'
  | 'settings'
  | 'export'
  | 'sites'
  | 'impact'
  | 'backup'
  | 'lesson'
  | 'split'
  | 'guide'
  | 'calendar'
  | 'ecosystem'
  | 'explore'
  | null
export function App() {
  const [session, setSession] = useState(load)
  const route = useSyncExternalStore(watchRoute, currentRoute)
  const missions = route === '#missions'
  const audio = useAmbience()
  const [tour, setTour] = useState<number | null>(null)
  const { lang, started, scenario: s } = session
  const [grove, setGrove] = useState<{ profiles: Record<string, TreeProfile>; ids: string[]; time: string }>()
  const time = grove?.time ?? (tour === null ? session.time : s.observations[tour].time)
  const intro = !started && !grove
  const t: Text = (en, id) => (lang === 'en' ? en : id)
  const [history, setHistory] = useState<Scenario[]>([])
  const [selected, select] = useState<string | null>(null)
  const [moving, move] = useState(false)
  const [banning, ban] = useState(false)
  const [box, show] = useState<Box>(null)
  const [shots, setShots] = useState<ShotPair>()
  const [message, tell] = useState('')
  const [storageError, storageFailed] = useState(false)
  const [collapsed, collapse] = useState(false)
  const [view, setView] = useState<View>('manual')
  const [compare, setCompare] = useState(false)
  const [result, setResult] = useState<SearchReport | null>(null)
  const [prior, remember] = useState<string[] | null>(null)
  const [busy, setBusy] = useState(false)
  const worker = useRef<Worker | null>(null)
  const revision = useRef(0)
  const [webgl, setWebgl] = useState(supportsGL)
  const [quality, setQuality] = useState(loadQuality)
  const [flat, setFlat] = useState(!webgl)
  const [currentFocus, focusZone] = useState<number | null>(null)
  const focus = tour ?? currentFocus
  const [reset, resetCamera] = useState(0)
  const [overlay, shade] = useState(true)
  const [skip, skipMotion] = useState(false)
  const reduced = useSyncExternalStore(subscribe, () => motion.matches) || (intro && skip)
  const [paused, pause] = useState(false)
  const [chat, talk] = useState<number | null>(null)
  const [animating, animate] = useState(webgl && intro && !reduced)
  const panel = useRef<HTMLDivElement>(null)
  const p = useMemo(() => plantProfile(s.year, s.species), [s.year, s.species])
  const profiles = grove?.profiles
  const project = useMemo(
    () => (hour: string) => frameForSite(campus, hour, p, sunAt(s.date, hour), [], profiles),
    [s.date, p, profiles],
  )
  const frames = useMemo(() => initial.observations.map((o) => project(o.time)), [project])
  const frame = useMemo(() => frames.find((f) => f.time === time) ?? project(time), [frames, time, project])
  const best = result && !result.error ? result : null
  const alternative = selected && view === 'best' ? best?.alternatives[selected] : undefined
  const plans: Record<View, string[]> = { manual: s.manual, best: best?.ids ?? [], base: [] }
  const ids = grove?.ids ?? plans[view]
  const plan = evaluate(s, frames, ids)
  const coverage = evaluate(s, [frame], ids).fractions[0]
  const schedule = schoolSchedule(time, s.observations, frame.sun.altitude > 0)
  const occupied = schedule ? classmates(schedule) : []
  const meeting = occupied.includes(focus ?? 1) ? (focus ?? 1) : occupied[0]
  const canMove = !!schedule && !reduced && quality !== 'eco' && !compare
  const { life, constrained } = useLifeClock(
    canMove && !paused && !box && !missions && route !== '#editor',
    flat,
  )
  const selectedSites = campus.candidates.filter((c) => ids.includes(c.id))
  const labels = names[lang]
  const views = {
    manual: t('My plan', 'Rencana saya'),
    best: t('Recommendation', 'Rekomendasi'),
    base: t('No new trees', 'Tanpa pohon baru'),
  }
  const goals = { day: t('All day', 'Sepanjang hari'), break: t('Break only', 'Istirahat saja') }
  const find = t('Find placement', 'Cari penempatan')
  const settings = t('Settings', 'Pengaturan')
  const synthetic = t('Synthetic school', 'Sekolah sintetis')
  const help = t('How it works', 'Cara kerja')
  const sites = t('Planting sites', 'Titik tanam')
  const exp = t('Export', 'Ekspor')
  const explore = t('Explore impact', 'Lihat dampak')
  const browse = t('Explore', 'Jelajahi')
  const lesson = t('One-tree lesson', 'Latihan satu pohon')
  const split = t('Before & after', 'Sebelum & sesudah')
  const plant = t('Plant guide', 'Ensiklopedia tanaman')
  const recommend = !grove && view === 'best'
  function preview(profiles?: Record<string, TreeProfile>, hour?: string) {
    show(null)
    animate(false)
    setTour(null)
    focusZone(null)
    select(null)
    setGrove(profiles ? { profiles, ids: Object.keys(profiles), time: hour ?? session.time } : undefined)
    if (profiles && webgl && !started) setFlat(false)
    resetCamera((v) => v + 1)
  }
  useEffect(() => {
    document.documentElement.lang = lang
    try {
      localStorage.setItem(key, JSON.stringify(session))
    } catch {
      storageFailed(true)
    }
  }, [session, lang])
  useEffect(() => () => worker.current?.terminate(), [])
  useEffect(() => {
    const leave = () => {
      show(null)
      talk(null)
      setTour(null)
      setGrove(undefined)
    }
    return watchRoute(leave)
  }, [])
  function choose(next: View) {
    setView(next)
    select(null)
    move(false)
    ban(false)
    tell('')
    collapse(false)
  }
  function update(next: Scenario, undo = false) {
    if (!undo) setHistory((list) => [...list.slice(-49), s])
    else setHistory((list) => list.slice(0, -1))
    setSession((current) => ({ ...current, scenario: next }))
    choose('manual')
    setCompare(false)
    remember(next.goal !== s.goal && best && !undo ? best.ids : null)
    revision.current++
    setBusy(false)
    setResult(null)
  }
  function start(search = false) {
    setSession({ ...session, started: true })
    animate(false)
    focusZone(null)
    choose('manual')
    setCompare(false)
    if (search) run()
  }
  function run() {
    const request = ++revision.current
    setBusy(true)
    tell('')
    collapse(false)
    setCompare(false)
    select(null)
    move(false)
    ban(false)
    const fail = () => {
      worker.current?.terminate()
      worker.current = null
      setBusy(false)
      tell(t('Search unavailable. Try again.', 'Pencarian gagal. Coba lagi.'))
    }
    try {
      const w = (worker.current ??= new Worker(new URL('../engine/search.worker.ts', import.meta.url), {
        type: 'module',
      }))
      w.onmessage = ({ data }: { data: { request: number; result: SearchReport } }) => {
        if (data.request !== revision.current) return
        setResult(data.result)
        setBusy(false)
        choose(data.result.error ? 'manual' : 'best')
        panel.current?.scrollTo(0, 0)
      }
      w.onerror = fail
      w.postMessage({ request, scenario: s, frames })
    } catch {
      fail()
    }
  }
  function pick(id: string) {
    setTour(null)
    if (grove) {
      if (grove.profiles[id]) select(selected === id ? null : id)
      else show('ecosystem')
      return
    }
    tell('')
    if (compare && view === 'manual') {
      setCompare(false)
    }
    collapse(false)
    panel.current?.scrollTo(0, 0)
    if (view !== 'manual') {
      if (ids.includes(id)) select(selected === id ? null : id)
      else tell(t('Switch to My plan to plant here.', 'Buka Rencana saya untuk menanam.'))
      return
    }
    if (banning) {
      if (ids.includes(id)) {
        tell(t('Move or remove this tree first.', 'Pindah atau hapus pohon ini dulu.'))
        return
      }
      const banned = s.banned.includes(id) ? s.banned.filter((b) => b !== id) : [...s.banned, id]
      update({ ...s, banned })
      ban(true)
      return
    }
    if (s.banned.includes(id)) {
      tell(
        t('This site is excluded. Enable it in Planting sites.', 'Titik dilarang. Aktifkan di Titik tanam.'),
      )
      return
    }
    if (ids.includes(id)) {
      if (moving) {
        tell(t('Choose an empty site.', 'Pilih titik kosong.'))
        return
      }
      select(id)
      return
    }
    if (!moving && ids.length >= s.budget) {
      tell(t('Budget reached. Move or remove a tree.', 'Batas tercapai. Pindah atau hapus pohon.'))
      return
    }
    const manual = moving ? ids.map((x) => (x === selected ? id : x)) : [...ids, id]
    if (!wellSpaced(manual)) {
      tell(t('Too close to another trunk.', 'Terlalu dekat dengan batang lain.'))
      return
    }
    update({ ...s, manual })
    select(id)
  }
  function zone(i: number | null) {
    setTour(null)
    focusZone(i === focus ? null : i)
    resetCamera((v) => v + 1)
  }
  const exclusive = useMemo(
    () =>
      recommend && selected && overlay && !intro && tour === null && frame.sun.altitude > 0
        ? exclusiveShade(frame, ids, selected)
        : undefined,
    [recommend, selected, overlay, intro, tour, frame, ids],
  )
  const map: MapProps = {
    frame,
    profile: p,
    profiles,
    ids,
    selected,
    focus,
    lang,
    labels,
    onPick: pick,
    onFocus: zone,
    intro,
    reduced,
    grow: recommend && !compare,
    overlay: !intro && overlay,
    exclusive,
    locked: grove ? [] : s.locked,
    banned: grove ? [] : s.banned,
  }
  function download() {
    const data = {
      version: 1,
      synthetic: true,
      campus,
      scenario: s,
      profile: p,
      view,
      plan,
      studentMinutes: impact(s, frames, ids),
      preview: {
        time,
        timezone: 'Asia/Jakarta',
        fractions: frame.sun.altitude > 0 ? coverage : null,
        sunRadians: frame.sun,
      },
      sites: selectedSites,
      tested: best?.tested,
    }
    downloadJSON(`arbora-${s.date}-${view}.json`, data)
  }
  const stamp = `${s.date} · ${time} WIB · ${goals[s.goal]}`
  const warn =
    s.manual.length > s.budget
      ? t(
          'Over budget. Remove trees or raise the limit.',
          'Melebihi batas. Kurangi pohon atau naikkan batas.',
        )
      : s.manual.length < s.budget
        ? t('Plan incomplete. Tap an empty site.', 'Belum lengkap. Ketuk titik kosong.')
        : ''
  const issue =
    message ||
    (plan.score === null
      ? t(
          'Add students and minutes to a daylight observation.',
          'Tambahkan siswa dan menit saat matahari terbit.',
        )
      : result?.error === 'constraints'
        ? t(
            'No valid placement. Check locks, excluded sites, spacing and budget.',
            'Tidak ada rencana layak. Periksa kunci, larangan, jarak dan batas.',
          )
        : storageError
          ? t('Local saving unavailable. Export a copy.', 'Tidak dapat menyimpan lokal. Ekspor salinan.')
          : '')
  const setLang = (lang: typeof session.lang) => setSession({ ...session, lang })
  const loading = <p role="status">{t('Loading…', 'Memuat…')}</p>
  if (route === '#editor')
    return (
      <Suspense fallback={loading}>
        <Editor
          lang={lang}
          setLang={setLang}
          leave={() => {
            location.hash = ''
          }}
        />
      </Suspense>
    )
  const menu = box === 'explore' && (
    <Explore
      {...{ missions, t, audio }}
      close={() => show(null)}
      open={(item) => {
        show(null)
        if (item === 'missions' || item === 'editor') {
          location.hash = item
        } else if (item === 'free') {
          start()
          location.hash = ''
        } else if (item === 'tour') {
          if (intro) start()
          setTour(0)
        } else show(item)
      }}
    />
  )
  if (missions)
    return (
      <>
        {menu}
        <Campaign
          lang={lang}
          explore={() => show('explore')}
          exploring={!!box}
          setLang={setLang}
          webgl={webgl}
          quality={quality}
          reduced={reduced}
          leave={(planner) => {
            if (planner) start()
            else setSession({ ...session, started: false })
            location.hash = ''
          }}
        />
      </>
    )
  const controls = (
    <div className="tools">
      <button
        className="launch-missions"
        onClick={() => {
          location.hash = 'missions'
        }}
      >
        <Route />
        {t('Missions', 'Misi')}
      </button>
      {!grove && (
        <>
          <button
            className="quiet explore-trigger"
            onClick={() => show('explore')}
            aria-label={browse}
            aria-haspopup="dialog"
          >
            {audio.state === 'on' ? <Volume2 /> : <Compass />}
            <span>{browse}</span>
          </button>
          <button className="quiet school-help" onClick={() => show('help')} aria-label={help}>
            <CircleHelp />
            <span>{help}</span>
          </button>
          {!intro && (
            <button className="quiet" onClick={() => show('export')} aria-label={exp}>
              <Download />
              <span>{exp}</span>
            </button>
          )}
        </>
      )}
      <div className="languages">
        <Globe2 />
        {(['en', 'id'] as const).map((l) => (
          <button
            key={l}
            aria-pressed={lang === l}
            onClick={() => {
              setSession({ ...session, lang: l })
              tell('')
            }}
          >
            {l.toUpperCase()}
          </button>
        ))}
      </div>
    </div>
  )
  return (
    <>
      <main
        className={intro ? 'home' : 'planner'}
        onClickCapture={
          tour === null
            ? undefined
            : (event) => {
                if (!(event.target as Element).closest('.school-tour')) setTour(null)
              }
        }
      >
        <Contours />
        <header className="mast">
          <button
            className="brand"
            onClick={() => {
              setGrove(undefined)
              setSession({ ...session, started: false })
              revision.current++
              setBusy(false)
              focusZone(null)
              choose('manual')
              setCompare(false)
            }}
          >
            <img src="/seed.svg" alt="" />
            ARBORA
          </button>
          <span className="subtitle">
            {intro
              ? t('Five Trees to a Greener City', 'Dari Lima Pohon ke Kota Hijau')
              : t('School shade planner', 'Perencana peneduh sekolah')}
          </span>
          {controls}
        </header>
        <div className="workspace">
          {intro ? (
            <section className="welcome">
              <h1>
                {t('Five trees.', 'Lima pohon.')}
                <br />
                {t('Where would', 'Di mana kamu')}
                <br />
                {t('you ', 'akan ')}
                <em>
                  {t('plant them?', 'menanamnya?')}
                  <svg viewBox="0 0 300 18" preserveAspectRatio="none" aria-hidden="true">
                    <path d="M3 15Q126 -4 293 8Q299 9 292 11Q141 5 6 18Z" />
                  </svg>
                </em>
              </h1>
              <p>
                {t(
                  'Explore how sunlight moves across a schoolyard. Place five trees to give students shade when they need it most.',
                  'Amati pergerakan matahari di halaman sekolah. Tanam lima pohon agar siswa mendapat tempat teduh di waktu yang tepat.',
                )}
              </p>
              <div className="actions">
                <button className="primary" onClick={() => start()}>
                  {t('Try the school demo', 'Coba demo sekolah')} <ArrowRight />
                </button>
                <button className="link" onClick={() => start(true)}>
                  <Sparkles />
                  {t('See recommendation', 'Lihat rekomendasi')}
                </button>
              </div>
            </section>
          ) : grove ? (
            <GrovePanel
              {...{ map, t, coverage }}
              score={plan.score}
              edit={() => show('ecosystem')}
              exit={() => preview()}
            />
          ) : (
            <aside className={collapsed ? 'folded' : ''}>
              <button className="handle" aria-expanded={!collapsed} onClick={() => collapse(!collapsed)}>
                <Trees />
                {views[view]} · {ids.length}/{s.budget} <ChevronDown />
              </button>
              <div className="panel" ref={panel}>
                <div className="row spaced">
                  <h2>{views[view]}</h2>
                  <div className="row">
                    <button
                      className="icon"
                      onClick={() => update(history[history.length - 1], true)}
                      disabled={!history.length}
                      aria-label={t('Undo', 'Urungkan')}
                    >
                      <Undo2 />
                    </button>
                    <button className="icon" onClick={() => show('settings')} aria-label={settings}>
                      <SlidersHorizontal />
                    </button>
                  </div>
                </div>
                <div className="switch">
                  {(['day', 'break'] as const).map((g) => (
                    <button
                      key={g}
                      aria-pressed={s.goal === g}
                      onClick={() => {
                        if (s.goal !== g) update({ ...s, goal: g })
                      }}
                    >
                      {goals[g]}
                    </button>
                  ))}
                </div>
                <div className="score-line">
                  <div>
                    <small>{t('Schedule shade', 'Teduh sesuai jadwal')}</small>
                    <Score value={plan.score} lang={lang} animate={map.grow && !reduced} />
                  </div>
                  <button className="amount" data-testid="count" onClick={() => show('settings')}>
                    <Trees />
                    {ids.length} / {s.budget} {t('trees', 'pohon')}
                  </button>
                </div>
                <div className="field-shortcuts">
                  {plan.score !== null && (
                    <button onClick={() => show('impact')} aria-haspopup="dialog">
                      <ChartNoAxesCombined />
                      {explore}
                    </button>
                  )}
                  {(best || s.manual.length > 0) && (
                    <button onClick={() => show('split')} aria-haspopup="dialog">
                      <Columns2 />
                      {split}
                    </button>
                  )}
                </div>
                {issue && (
                  <p className="notice" role="alert">
                    {issue}
                  </p>
                )}
                {view === 'manual' && warn && <p className="notice">{warn}</p>}
                {view === 'manual' && !compare && (
                  <SiteEditor
                    {...{ s, selected, moving, move, select, update, t }}
                    open={() => {
                      ban(false)
                      show('sites')
                    }}
                  />
                )}
                {best && (
                  <Results
                    {...{ s, frames, plan, plans, view, compare, views, lang, t, selected, select, prior }}
                    tested={best.tested}
                    onBackup={alternative ? () => show('backup') : undefined}
                    onChoose={choose}
                    onInspect={(hour, index) => {
                      setSession((current) => ({ ...current, time: hour }))
                      shade(true)
                      focusZone(index)
                      resetCamera((v) => v + 1)
                    }}
                    onCompare={() => {
                      setCompare(!compare)
                      select(null)
                    }}
                  />
                )}
                {compare && best ? (
                  <Comparison {...{ s, map, t }} recommended={best.ids} />
                ) : (
                  <div className="breakdown">
                    <div className="row spaced">
                      <h3>{t('Shade by zone', 'Teduh tiap zona')}</h3>
                      <small>{time} WIB</small>
                    </div>
                    {campus.zones.map((z, i) => {
                      const f = coverage[i]
                      return (
                        <button key={z.id} aria-pressed={i === focus} onClick={() => zone(i)}>
                          <span>{labels[i]}</span>
                          <span className="bar">
                            <i style={{ width: `${100 * f}%` }} />
                          </span>
                          <b>{frame.sun.altitude > 0 ? percent(f * 100, lang) : '—'}</b>
                          {frame.sun.altitude > 0 && (
                            <small>{(f * z.width * z.depth).toLocaleString(lang)} m²</small>
                          )}
                        </button>
                      )
                    })}
                  </div>
                )}
                <button className="guide-link" onClick={() => show('calendar')} aria-haspopup="dialog">
                  <CalendarDays />
                  {t('Shade calendar', 'Kalender teduh')}
                  <ChevronRight />
                </button>
                <button className="guide-link" onClick={() => show('guide')} aria-haspopup="dialog">
                  <Leaf />
                  {plant} · {plantName(s.species ?? 'generic', lang)}
                  <ChevronRight />
                </button>
                <button className="meta" onClick={() => show('settings')}>
                  {t('Illustrative canopy', 'Ilustrasi tajuk')} · {t('Year', 'Tahun')} {s.year} · R{' '}
                  {p.radius.toLocaleString(lang)} m · H {p.height.toLocaleString(lang)} m
                </button>
              </div>
              <div className="foot">
                <button className="primary" disabled={busy} onClick={run}>
                  <Sparkles />
                  {busy ? t('Searching…', 'Mencari…') : find}
                </button>
              </div>
            </aside>
          )}
          <section className="stage" aria-label={t('School map', 'Peta sekolah')}>
            <div className="plot">
              {webgl && (
                <div className="webgl" style={{ visibility: flat ? 'hidden' : 'visible' }} aria-hidden={flat}>
                  <Suspense fallback={null}>
                    <Scene
                      {...map}
                      reset={reset}
                      shots={box === 'split' ? shots : undefined}
                      editing={!grove && view === 'manual' && !compare}
                      hidden={flat}
                      observations={s.observations}
                      life={life}
                      constrained={constrained}
                      occupied={occupied}
                      onTalk={talk}
                      quality={quality}
                      still={compare || box !== null}
                      onReady={() => animate(false)}
                      fallback={() => {
                        setWebgl(false)
                        setFlat(true)
                        animate(false)
                      }}
                    />
                  </Suspense>
                </div>
              )}
              {flat && (
                <div className="paper">
                  <SchoolMap
                    {...map}
                    life={life}
                    observations={s.observations}
                    onTalk={intro ? undefined : talk}
                  />
                </div>
              )}
              {flat && !intro && meeting !== undefined && (
                <TalkButton zone={meeting} lang={lang} talk={talk} />
              )}
            </div>
            {chat !== null && (
              <Conversation zone={chat} {...{ life, lang, time, coverage }} close={() => talk(null)} />
            )}
            <MapTools
              {...{ flat, setFlat, webgl, t, overlay, shade, intro, animating }}
              activity={canMove ? { paused, pause } : undefined}
              skip={() => {
                skipMotion(true)
                animate(false)
              }}
              reset={() => zone(null)}
            />
            {tour !== null ? (
              <Tour
                step={tour}
                move={setTour}
                reduced={reduced}
                t={t}
                label={`${labels[tour]} · ${time} · ${frame.sun.altitude > 0 ? percent(coverage[tour] * 100, lang) : '—'}`}
              />
            ) : grove ? (
              <span className="stamp">
                <Sun />
                {stamp}
              </span>
            ) : (
              !intro && (
                <button className="stamp" onClick={() => show('settings')}>
                  <Sun />
                  {stamp}
                </button>
              )
            )}
            <Timeline
              key={reset}
              {...{ time, t, intro, reduced, lang }}
              paused={box !== null || tour !== null || chat !== null}
              sun={frame.sun}
              set={(value) => {
                setTour(null)
                if (grove) setGrove({ ...grove, time: value })
                else setSession((current) => ({ ...current, time: value }))
              }}
              daylight={frame.sun.altitude > 0}
            />
          </section>
        </div>
        <footer>
          <span>
            <MapPin />
            Yogyakarta, Indonesia <i /> {synthetic}
          </span>
          <span>
            {intro
              ? stamp
              : exclusive
                ? t(
                    `Amber = shade lost without ${selected} · ${time} WIB`,
                    `Jingga = teduh yang hilang tanpa ${selected} · ${time} WIB`,
                  )
                : t(
                    'Grid = scored shade · 3D shadows are illustrative',
                    'Grid = teduh terukur · bayangan 3D ilustratif',
                  )}
          </span>
        </footer>
      </main>
      {menu}
      {box === 'calendar' && (
        <Suspense fallback={loading}>
          <Calendar
            scenario={s}
            map={map}
            t={t}
            close={() => show(null)}
            apply={(manual) => {
              if (intro) start()
              update({ ...s, manual })
              focusZone(null)
              show(null)
            }}
          />
        </Suspense>
      )}
      {box === 'ecosystem' && (
        <Suspense fallback={loading}>
          <Ecosystem scenario={s} map={map} t={t} close={() => show(null)} preview={preview} />
        </Suspense>
      )}
      {box === 'guide' && (
        <Suspense fallback={loading}>
          <Guide
            lang={lang}
            year={s.year}
            species={s.species ?? 'generic'}
            close={() => show(null)}
            choose={(species) => {
              show(null)
              if (intro) start()
              if (species !== (s.species ?? 'generic')) update({ ...s, species })
            }}
          />
        </Suspense>
      )}
      {box &&
        box !== 'backup' &&
        box !== 'guide' &&
        box !== 'explore' &&
        box !== 'calendar' &&
        box !== 'ecosystem' && (
          <Dialog
            key={box}
            t={t}
            close={() => {
              show(null)
              ban(false)
            }}
            title={{ help, settings, export: exp, sites, impact: explore, split, lesson }[box]}
          >
            {box === 'lesson' && (
              <Lesson
                {...{ map, t }}
                start={() => {
                  show(null)
                  if (intro) start()
                }}
              />
            )}
            {box === 'split' && (
              <ShadeSlider
                {...{ map, t, stamp, frames }}
                scenario={s}
                recommendation={best?.ids}
                shoot={webgl && !flat ? setShots : undefined}
              />
            )}
            {box === 'impact' && (
              <Impact
                {...{ frames, ids, t, lang }}
                title={views[view]}
                scenario={s}
                recommended={recommend}
              />
            )}
            {box === 'help' && (
              <>
                <p className="row">
                  <BookOpen />
                  {t(
                    'Tap a tree to edit it. Drag to orbit. Select a zone to zoom.',
                    'Ketuk pohon untuk mengedit. Geser untuk memutar. Pilih zona untuk memperbesar.',
                  )}
                </p>
                <Assumptions t={t} />
              </>
            )}
            {box === 'settings' && (
              <Settings
                scenario={s}
                t={t}
                lang={lang}
                quality={webgl ? quality : undefined}
                apply={(next, mode) => {
                  if (webgl && mode !== quality) {
                    setQuality(mode)
                    try {
                      localStorage.setItem(qualityKey, mode)
                    } catch {
                      storageFailed(true)
                    }
                  }
                  if (next !== s) update(next)
                  show(null)
                }}
              />
            )}
            {box === 'export' && (
              <div className="export">
                <p>
                  {views[view]} · {stamp}
                </p>
                <button className="primary" onClick={download}>
                  <FileJson />
                  {t('Download JSON', 'Unduh JSON')}
                </button>
                <button
                  className="link"
                  onClick={() => {
                    show(null)
                    requestAnimationFrame(() => window.print())
                  }}
                >
                  <Printer />
                  {t('Print A4', 'Cetak A4')}
                </button>
              </div>
            )}
            {box === 'sites' && (
              <>
                <button
                  className="toggle"
                  aria-pressed={banning}
                  onClick={() => {
                    ban(!banning)
                    tell('')
                  }}
                >
                  {t('Exclude / enable sites', 'Larang / aktifkan titik')}
                </button>
                {message && <p role="alert">{message}</p>}
                {campus.zones.map((z, i) => (
                  <section key={z.id}>
                    <h3>{labels[i]}</h3>
                    <div className="site-grid">
                      {campus.candidates
                        .filter((c) => c.id.startsWith(z.id))
                        .map(({ id }) => (
                          <button
                            key={id}
                            aria-label={id}
                            aria-pressed={ids.includes(id)}
                            onClick={() => {
                              pick(id)
                              if (!banning) show(null)
                            }}
                          >
                            {id}
                            {s.locked.includes(id)
                              ? ' ◆'
                              : s.banned.includes(id)
                                ? ' ×'
                                : ids.includes(id)
                                  ? ' ●'
                                  : ''}
                          </button>
                        ))}
                    </div>
                  </section>
                ))}
                <p>
                  ● {t('Planted', 'Ditanam')} · ◆ {t('Locked', 'Dikunci')} · × {t('Excluded', 'Dilarang')}
                </p>
              </>
            )}
          </Dialog>
        )}
      {grove ? null : box === 'backup' && selected && alternative ? (
        <BackupDialog
          original={plan}
          missing={selected}
          scenario={s}
          {...{ alternative, frames, map, stamp, t }}
          close={() => show(null)}
        />
      ) : (
        <PrintReport
          scenario={s}
          {...{ map, t, plan, coverage, stamp }}
          title={`${views[view]} · ${synthetic}`}
          sites={selectedSites}
        />
      )}
    </>
  )
}
