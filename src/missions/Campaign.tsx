import { lazy, Suspense, useCallback, useEffect, useMemo, useRef, useState } from 'react'
import {
  ArrowLeft,
  ArrowRight,
  BookOpen,
  Check,
  ChevronDown,
  CircleHelp,
  Compass,
  Download,
  Focus,
  Globe2,
  Lightbulb,
  Map,
  MapPin,
  RotateCcw,
  Route,
  Sprout,
  Star,
  Sun,
  Trophy,
  Trees,
  Undo2,
  Users,
  X,
} from 'lucide-react'
import { Dialog } from '../ui/Dialogs'
import { Contours } from '../ui/Tools'
import { useLifeClock } from '../maps/lifeClock'
import type { Lang, Text } from '../ui/state'
import type { Quality } from '../maps/quality'
import { cells, shadedCells } from '../engine/score'
import { districts, makeWorld } from './world'
import { sidewalk } from './assessment'
import { challenges } from './challenges'
import { objectiveFor } from './districts'
import { Evolution } from './Evolution'
import {
  advance,
  challengeKey,
  clue,
  grade,
  modeKey,
  plant,
  restart,
  resume,
  saveKey,
  type Progress,
  type Rating,
} from './progress'
import { Briefing, Stars, Success, Trail } from './Journal'
import { number, records, saveNotes, type Entries } from './records'
import WorldMap from './WorldMap'
import type { World } from './types'
import './campaign.css'

// The fallback path must work without downloading or initializing a WebGL renderer.
const WorldScene = lazy(() => import('./WorldScene'))
type Sheet = 'guide' | 'trail' | 'success' | 'restart' | 'sites' | null
interface Props {
  lang: Lang
  setLang: (lang: Lang) => void
  leave: (planner: boolean) => void
  explore?: () => void
  exploring: boolean
  webgl: boolean
  reduced: boolean
  quality: Quality
}
interface Search {
  ids: string[]
  tested: number
  score: number
}
interface Shared {
  lang: Lang
  t: Text
  world: World
  rating: Rating
}

function useSearch(world: World, enabled: boolean) {
  const [result, ready] = useState<{ world: World; answer: Search | null }>()
  useEffect(() => {
    if (!enabled || result?.world === world) return
    let worker: Worker | undefined
    const failed = () => ready({ world, answer: null })
    try {
      worker = new Worker(new URL('./solve.worker.ts', import.meta.url), { type: 'module' })
      worker.onmessage = ({ data }: MessageEvent<Search>) => ready({ world, answer: data })
      worker.onerror = failed
      worker.postMessage(world)
    } catch {
      failed()
    }
    return () => worker?.terminate()
  }, [world, enabled, result])
  return result?.world === world ? result.answer : undefined
}

function Finish({
  world,
  rating,
  entries,
  completed,
  challenge,
  t,
  lang,
  restart,
}: Shared & Pick<Progress, 'completed' | 'challenge'> & { entries: Entries; restart: () => void }) {
  const count = world.previous.length + world.active.budget
  const times = world.frames.map((frame) => frame.time).join(', ')
  return (
    <div className="finish-sheet">
      <small className="mission-kicker">
        <Check />
        {world.active.challenge
          ? t('Challenges complete', 'Tantangan selesai')
          : t('Journey complete', 'Perjalanan selesai')}
      </small>
      <h1>{t('Your city of shade', 'Kota teduhmu')}</h1>
      <Evolution completed={completed} challenge={!!challenge} lang={lang} t={t} entries={entries} />
      <p data-testid="city-total">
        {t(`${count} trees across ${entries.length} districts.`, `${count} pohon di ${entries.length} kawasan.`)}{' '}
        <b>
          {entries.reduce((a, b) => a + b.stars, 0)} / {entries.length * 3} <Star />
        </b>
      </p>
      <div className="mission-meter">
        <strong>{number(rating.city, lang)}%</strong>
        <span>{t('Citywide schedule shade', 'Teduh seluruh kota sesuai jadwal')}</span>
      </div>
      <p>
        {t(
          `Compared with buildings alone, your trees add ${number(rating.minutes, lang, 0)} shaded person-minutes on ${world.active.date}.`,
          `Dibandingkan gedung saja, pohonmu menambah ${number(rating.minutes, lang, 0)} menit-orang teduh pada ${world.active.date}.`,
        )}
      </p>
      <div className="finished-areas">
        {entries.map((r) => (
          <div key={r.district.en}>
            <b>
              {r.district[lang]}
              <small>{(r.challenge ?? r.objective)?.label[lang]}</small>
            </b>
            <span>{number(r.score, lang)}%</span>
            <span role="img" aria-label={t(`${r.stars} of 3 stars`, `${r.stars} dari 3 bintang`)}>
              <Stars count={r.stars} />
            </span>
          </div>
        ))}
      </div>
      <small>
        {t(
          `City shade uses all 30 zones on this date at ${times} WIB. Each district’s morning, noon and afternoon crowds are counted at these shared times. Mission scores stay separate.`,
          `Keteduhan kota dihitung untuk 30 zona pada tanggal ini pukul ${times} WIB. Jumlah orang pagi, siang, dan sore tiap kawasan dihitung pada jam bersama ini. Skor misi tetap terpisah.`,
        )}
      </small>
      <button className="primary" onClick={() => saveNotes(entries, world, t)}>
        <Download />
        {t('Save field notes', 'Simpan catatan')}
      </button>
      <button onClick={restart}>
        <RotateCcw />
        {t('New campaign', 'Mulai misi baru')}
      </button>
    </div>
  )
}

function WalkMeasure({ world, ids, lang, t }: Omit<Shared, 'rating'> & { ids: string[] }) {
  const strip: boolean[] = []
  const { metres, width } = sidewalk(world, ids, strip)
  return (
    <div className="mission-walk">
      <div aria-hidden="true">
        {strip.map((covered, i) => (
          <i key={i} data-covered={covered} />
        ))}
      </div>
      {t('Noon · uninterrupted shade', 'Siang · teduh tanpa celah')}{' '}
      <b>
        {number(metres, lang)} / {width} m
      </b>
    </div>
  )
}

function Measures({ world, rating: r, t, lang, clock, ids }: Shared & { clock: number; ids: string[] }) {
  const d = world.active
  const counts = d.observations[clock].students
  const goal = objectiveFor(d)?.goal
  const weighted = goal === 'fair' || goal === 'route'
  return (
    <>
      <div className="mission-meter" aria-live="polite">
        <strong data-testid="mission-score">{number(r.score, lang)}%</strong>
        <span>
          {r.exposureSheltered ? t('City target', 'Target kota') : t('Local target', 'Target lokal')}{' '}
          <b>{number(d.target, lang)}%</b>
        </span>
      </div>
      <div className="mission-rail" aria-hidden="true">
        <i style={{ width: `${Math.min(100, (100 * r.score) / d.target)}%` }} />
        <i style={{ width: `${(100 * r.base.score) / d.target}%` }} />
      </div>
      <div className="mission-legend">
        <span>
          {t('Before', 'Sebelum')} {number(r.base.score, lang)}%
        </span>
        <span>
          +{number(r.score - r.base.score, lang)} {t('pp', 'poin')}
        </span>
      </div>
      {goal === 'walk' && <WalkMeasure world={world} ids={ids} lang={lang} t={t} />}
      {r.exposureSheltered && (
        <div className="mission-city">
          <div>
            <span>{t('Shade across 30 zones', 'Teduh di 30 zona')}</span>
            <b>{number(r.base.city, lang)}% → {number(r.city, lang)}%</b>
          </div>
          <span>{t('Exposed time now shaded', 'Waktu terpapar yang kini teduh')}</span>
          <div>
            {r.exposureSheltered.map((share, i) => (
              <span key={world.frames[i].time}>
                {world.frames[i].time} <b>{number(share, lang)}%</b>
              </span>
            ))}
          </div>
        </div>
      )}
      <div className={'mission-zones' + (weighted ? ' show-weighted' : '')}>
        <div className="mission-label">
          <span>{world.frames[clock].time} WIB</span>
          <span>
            <Users />
            {t('People', 'Orang')}
          </span>
          <span>{t('Shade', 'Teduh')}</span>
          {weighted && <span>{t('All day', 'Sehari')}</span>}
        </div>
        {d.zoneNames.map((name, i) => {
          const z = world.site.zones.length - 3 + i
          const slice = shadedCells(world.frames[clock], z, ids) / cells(world.site.zones[z])
          return (
            <div key={name.en}>
              <b>{name[lang]}</b>
              <span>{counts[i]}</span>
              <span>{number(slice * 100, lang, 1)}%</span>
              {weighted && <span>{number(r.zones[i], lang)}%</span>}
            </div>
          )
        })}
      </div>
      {d.index > 0 && (
        <div className="legacy">
          <Trees />
          <span>
            {t(
              `${world.previous.length} earlier trees · ${number(r.base.minutes, lang, 0)} extra shaded person-minutes today`,
              `${world.previous.length} pohon lama · tambahan ${number(r.base.minutes, lang, 0)} menit-orang teduh hari ini`,
            )}
          </span>
        </div>
      )}
    </>
  )
}

export function Campaign({ lang, setLang, leave, explore, exploring, webgl, reduced, quality }: Props) {
  const t: Text = (en, id) => (lang === 'en' ? en : id)
  const [initial] = useState(resume)
  const [reserve, setReserve] = useState<typeof initial>()
  const [run, setRun] = useState(initial.run)
  const [issue, setIssue] = useState(initial.issue)
  const { completed, challenge } = run
  const stages = challenge ? challenges : districts
  const finished = completed.length === stages.length
  const stage = Math.min(completed.length, stages.length - 1)
  const world = useMemo(() => makeWorld(stage, completed, challenge), [stage, completed, challenge])
  const entries = useMemo(() => records(completed, challenge), [completed, challenge])
  const d = world.active
  const ids = finished ? completed[stage] : run.ids
  const rating = useMemo(() => grade(world, ids), [world, ids])
  const [history, remember] = useState<string[][]>([])
  const [topDown, setFlat] = useState(false)
  const [failed, setFailed] = useState(false)
  const flat = topDown || !webgl || failed
  const [overview, view] = useState(finished)
  const [clock, showTime] = useState(objectiveFor(d)?.clock ?? 1)
  const [reset, refocus] = useState(0)
  const [dialog, show] = useState<Sheet>(null)
  const [message, tell] = useState<'budget' | 'blocked' | 'missing' | 'low' | null>(null)
  const [help, hint] = useState(0)
  const [folded, fold] = useState(false)
  const [still, skip] = useState(false)
  const { life, constrained } = useLifeClock(!exploring && !dialog && !reduced && !still && quality !== 'eco', flat, 15)
  const body = useRef<HTMLDivElement>(null)
  const answer = useSearch(world, help > 0)
  const step = help > 0 && answer && clue(world, ids, answer.ids)
  const fallback = useCallback(() => {
    setFailed(true)
  }, [])
  function save(next: Progress) {
    setRun(next)
    try {
      localStorage.setItem(next.challenge ? challengeKey : saveKey, JSON.stringify(next))
      setIssue('')
    } catch {
      setIssue('storage')
    }
    tell(null)
    hint(0)
  }
  function edit(next: Progress) {
    remember((last) => [...last.slice(-49), ids])
    save(next)
  }
  function pick(id: string) {
    if (finished) return
    const next = plant(run, id)
    if (next === run) {
      tell(world.scenario.banned.includes(id) ? 'blocked' : 'budget')
      return
    }
    edit(next)
  }
  function changeStage(next: Progress, restoredIssue?: string) {
    show(null)
    if (restoredIssue === undefined) save(next)
    else {
      setRun(next)
      setIssue(restoredIssue)
      tell(null)
      hint(0)
    }
    remember([])
    fold(false)
    const nextStage = Math.min(next.completed.length, districts.length - 1)
    showTime(objectiveFor((next.challenge ? challenges : districts)[nextStage])?.clock ?? 1)
    view(next.completed.length === districts.length)
    body.current?.scrollTo(0, 0)
  }
  function switchMode() {
    // Keep both sessions available even when the browser refuses local storage.
    const other = reserve ?? resume(!challenge)
    setReserve({ run, issue })
    changeStage(other.run, other.issue)
    try {
      localStorage.setItem(modeKey, other.run.challenge ? 'challenge' : 'standard')
    } catch {
      setIssue('storage')
    }
  }
  function check() {
    if (rating.pass) show('success')
    else tell(ids.length < d.budget ? 'missing' : 'low')
  }
  const close = () => show(null)
  const map = {
    world,
    life,
    frame: world.frames[clock],
    ids,
    lang,
    quality,
    reduced: reduced || still,
    overview,
    hint: help === 2 && step ? step.id : null,
    onPick: pick,
    onFallback: fallback,
    reset,
  }
  const remaining = d.budget - ids.length
  const selected = useMemo(() => new Set(ids), [ids])
  const alert =
    message === 'blocked'
      ? t('Site closed. Choose another spot.', 'Titik ditutup. Pilih tempat lain.')
      : message === 'budget'
        ? t('All trees placed. Remove one first.', 'Semua bibit terpakai. Cabut satu dahulu.')
        : message === 'missing'
          ? t(
              `Plant ${remaining} more to check your plan.`,
              `Tanam ${remaining} lagi untuk memeriksa rencana.`,
            )
          : message === 'low'
            ? t(
                `Short by ${number(d.target - rating.score, lang, 3)} pp. Move a tree or try a hint.`,
                `Kurang ${number(d.target - rating.score, lang, 3)} poin. Pindahkan pohon atau minta petunjuk.`,
              )
            : ''
  const props = { world, rating, lang, t }
  const modeButton = (
    <button className="mission-switch" onClick={switchMode}>
      {challenge ? <Route /> : <Trophy />}
      {challenge ? t('Standard', 'Biasa') : t('Challenges', 'Tantangan')}
    </button>
  )
  return (
    <main className="campaign">
      <Contours />
      <header className="mast">
        <button className="brand" onClick={() => leave(false)}>
          <img src="/seed.svg" alt="" />
          ARBORA
        </button>
        <button className="journey-link" onClick={() => show('trail')}>
          <Route />
          {t('Journey', 'Perjalanan')} <b>{completed.length}/{stages.length}</b>
        </button>
        <div className="tools">
          {explore && (
            <button className="quiet" aria-label={t('Explore', 'Jelajahi')} onClick={explore}>
              <Compass />
            </button>
          )}
          <button className="quiet" aria-label={t('Free mode', 'Mode bebas')} onClick={() => leave(true)}>
            <ArrowLeft />
            <span>{t('Free mode', 'Mode bebas')}</span>
          </button>
          <button
            className="quiet"
            aria-label={t('Field guide', 'Panduan lapangan')}
            onClick={() => show('guide')}
          >
            <BookOpen />
            <span>{t('Field guide', 'Panduan lapangan')}</span>
          </button>
          <div className="languages">
            <Globe2 />
            {(['en', 'id'] as const).map((l) => (
              <button key={l} aria-pressed={lang === l} onClick={() => setLang(l)}>
                {l.toUpperCase()}
              </button>
            ))}
          </div>
        </div>
      </header>
      <div className="mission-layout">
        <section className={'mission-sheet' + (folded ? ' is-folded' : '')}>
          <button className="mission-fold" aria-expanded={!folded} onClick={() => fold(!folded)}>
            {finished
              ? t('City report', 'Laporan kota')
              : `${stage + 1}/${stages.length} · ${d.name[lang]} · ${number(rating.score, lang)}%${
                  objectiveFor(d) ? ` / ${number(d.target, lang)}%` : ''
                }`}
            <ChevronDown />
          </button>
          <div className="mission-content" ref={body}>
            {finished ? (
              <>
                {modeButton}
                <Finish
                  {...props}
                  completed={completed}
                  challenge={challenge}
                  entries={entries}
                  restart={() => show('restart')}
                />
              </>
            ) : (
              <>
                <div className="mission-kicker">
                  {challenge ? t('Challenge', 'Tantangan') : t('Mission', 'Misi')}{' '}
                  {String(stage + 1).padStart(2, '0')} / {stages.length}
                  <span className="mission-steps" aria-hidden="true">
                    {stages.map((x) => (
                      <i data-active={x.index <= stage} key={x.index} />
                    ))}
                  </span>
                  {modeButton}
                </div>
                <h1>{d.name[lang]}</h1>
                <p>{d.task[lang]}</p>
                <button className="objective" onClick={() => show('guide')}>
                  {objectiveFor(d)?.label[lang] ?? t('Schedule shade', 'Teduh sesuai jadwal')} <CircleHelp />
                </button>
                <Measures {...props} ids={ids} clock={clock} />
                <small className="mission-note">
                  {t(
                    `Canopy year ${d.year} · ${number(world.profile.radius, lang)} m radius · illustrative`,
                    `Tajuk tahun ${d.year} · radius ${number(world.profile.radius, lang)} m · ilustratif`,
                  )}
                </small>
              </>
            )}
          </div>
          {issue && (
            <small className="mission-warning">
              {issue === 'storage'
                ? t('Saving unavailable. Keep this tab open.', 'Tidak bisa menyimpan. Jangan tutup tab.')
                : t('Invalid save. Starting at school.', 'Simpanan tidak valid. Mulai dari sekolah.')}
            </small>
          )}
          {!finished && (
            <div className="mission-controls">
              <div role="status" className="mission-status">
                {alert ||
                  (help ? (
                    <>
                      <button
                        className="dismiss-hint"
                        onClick={() => hint(0)}
                        aria-label={t('Dismiss hint', 'Tutup petunjuk')}
                      >
                        <X />
                      </button>
                      {answer === undefined ? (
                        t('Checking every site…', 'Memeriksa semua titik…')
                      ) : answer === null ? (
                        t(
                          'Search unavailable. You can still plant.',
                          'Pencarian tidak tersedia. Tetap bisa menanam.',
                        )
                      ) : !step ? (
                        t(
                          `Best score among ${number(answer.tested, lang)} plans.`,
                          `Skor terbaik dari ${number(answer.tested, lang)} rencana.`,
                        )
                      ) : (
                        <>
                          {help === 1 ? (
                            <>
                              {step.remove
                                ? t('Free a seedling at', 'Ambil bibit di')
                                : t('Try planting at', 'Coba tanam di')}{' '}
                              <b>{d.zoneNames[step.zone][lang]}.</b>{' '}
                              <button className="reveal" onClick={() => hint(2)}>
                                {t('Show site', 'Lihat titik')}
                              </button>
                            </>
                          ) : (
                            <>
                              {step.remove ? t('Remove', 'Cabut') : t('Plant', 'Tanam')}{' '}
                              <b data-testid="hint-id">{step.id}</b> · {step.change > 0 ? '+' : ''}
                              {number(step.change, lang)} {t('pp', 'poin')}
                              <small>
                                {t(
                                  `One step toward the best of ${number(answer.tested, lang)} plans.`,
                                  `Satu langkah menuju hasil terbaik dari ${number(answer.tested, lang)} rencana.`,
                                )}
                              </small>
                            </>
                          )}
                        </>
                      )}
                    </>
                  ) : rating.pass ? (
                    t('Target reached. Check to expand.', 'Target tercapai. Periksa untuk memperluas.')
                  ) : (
                    t('Tap a site to plant or remove a tree.', 'Ketuk titik untuk menanam atau mencabut.')
                  ))}
              </div>
              <div className="mission-actions">
                <button onClick={() => show('sites')} aria-label={t('Planting sites', 'Titik tanam')}>
                  <Sprout />
                  {ids.length} / {d.budget}
                </button>
                <button
                  aria-label={t('Undo', 'Urungkan')}
                  disabled={!history.length}
                  onClick={() => {
                    save({ ...run, ids: history.at(-1)! })
                    remember(history.slice(0, -1))
                  }}
                >
                  <Undo2 />
                </button>
                <button
                  aria-label={t('Hint', 'Petunjuk')}
                  aria-pressed={help > 0}
                  onClick={() => {
                    view(false)
                    hint(help && !message ? 0 : 1)
                    tell(null)
                  }}
                >
                  <Lightbulb />
                  {t('Hint', 'Petunjuk')}
                </button>
              </div>
              <button className="primary" onClick={check}>
                {t('Check plan', 'Periksa rencana')}
                <ArrowRight />
              </button>
            </div>
          )}
        </section>
        <section className="mission-map" aria-label={t('District map', 'Peta kawasan')}>
          <div className="mission-toolbar">
            {!finished && (
              <button onClick={() => view(!overview)}>
                <Map />
                {overview ? t('Focus area', 'Fokus area') : t('Whole map', 'Seluruh peta')}
              </button>
            )}
            {!flat && (
              <button
                aria-label={t('Reset view', 'Atur ulang tampilan')}
                onClick={() => refocus((x) => x + 1)}
              >
                <Focus />
              </button>
            )}
            {!reduced && (
              <button aria-pressed={still} onClick={() => skip(!still)}>
                {t('Still', 'Diam')}
              </button>
            )}
            {webgl && !failed && (
              <div className="modes">
                <button aria-pressed={!flat} onClick={() => setFlat(false)}>
                  3D
                </button>
                <button aria-pressed={flat} onClick={() => setFlat(true)}>
                  2D
                </button>
              </div>
            )}
          </div>
          <div className="mission-viewport">
            {flat ? (
              <WorldMap {...map} />
            ) : (
              <Suspense fallback={<p>{t('Growing the map…', 'Menyiapkan peta…')}</p>}>
                <WorldScene {...map} constrained={constrained} />
              </Suspense>
            )}
          </div>
          <div className="mission-clock">
            <span>
              <Sun />
              {d.date} · WIB
            </span>
            {world.frames.map((f, i) => (
              <button key={f.time} aria-pressed={i === clock} onClick={() => showTime(i)}>
                {f.time}
              </button>
            ))}
          </div>
        </section>
      </div>
      <footer>
        <span>
          <MapPin />
          Yogyakarta · {t('Synthetic map', 'Peta sintetis')}
        </span>
        <span>
          {t(
            'Teal grid = measured shade · 3D shadows are illustrative',
            'Grid hijau biru = teduh terukur · bayangan 3D ilustratif',
          )}
        </span>
      </footer>
      {dialog === 'guide' && <Briefing {...props} close={close} />}
      {dialog === 'trail' && (
        <Trail
          entries={entries}
          stages={stages}
          trophies={run.trophies}
          switchMode={switchMode}
          t={t}
          lang={lang}
          close={close}
          restart={() => show('restart')}
        />
      )}
      {dialog === 'restart' && (
        <Dialog t={t} title={t('Start over?', 'Mulai lagi?')} close={close}>
          <p>
            {t(
              'This replaces the current journey and its trees. Achievements and other modes are kept.',
              'Perjalanan ini dan semua pohonnya akan diganti. Pencapaian dan mode lain tetap tersimpan.',
            )}
          </p>
          <div className="row spaced">
            <button className="quiet" onClick={close}>
              {t('Cancel', 'Batal')}
            </button>
            <button className="toggle" onClick={() => changeStage(restart(run, entries))}>
              {t('Start over', 'Mulai lagi')}
            </button>
          </div>
        </Dialog>
      )}
      {dialog === 'success' && (
        <Success {...props} close={close} next={() => changeStage(advance(run, world))} />
      )}
      {dialog === 'sites' && (
        <Dialog
          t={t}
          close={close}
          title={`${t('Planting sites', 'Titik tanam')} · ${ids.length}/${d.budget}`}
        >
          {world.scenario.banned.length > 0 && (
            <p>
              {t('Closed sites', 'Titik ditutup')}: {world.scenario.banned.join(', ')}
            </p>
          )}
          {d.zoneNames.map((name, i) => (
            <div key={name.en}>
              <h3>{name[lang]}</h3>
              <div className="site-grid">
                {d.site.candidates
                  .filter((c) => c.id.startsWith(d.site.zones[i].id))
                  .map((c) => (
                    <button
                      key={c.id}
                      aria-pressed={selected.has(c.id)}
                      disabled={world.scenario.banned.includes(c.id) || (!remaining && !selected.has(c.id))}
                      data-closed={world.scenario.banned.includes(c.id) || undefined}
                      onClick={() => pick(c.id)}
                    >
                      {c.id}
                    </button>
                  ))}
              </div>
            </div>
          ))}
          <button
            className="primary"
            onClick={() => {
              close()
              view(false)
            }}
          >
            {t('Back to map', 'Kembali ke peta')}
          </button>
        </Dialog>
      )}
    </main>
  )
}
