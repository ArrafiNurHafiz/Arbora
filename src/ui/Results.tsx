import { useLayoutEffect, useRef } from 'react'
import { useGSAP } from '@gsap/react'
import { gsap } from 'gsap'
import { Focus, ListTree, LockKeyhole, Move, RotateCcw, Trash2, UnlockKeyhole, X } from 'lucide-react'
import { initial, campus, type Scenario, type Frame, type PlanResult } from '../engine/model'
import { activeObservation, evaluate } from '../engine/score'
import { names, percent, delta, type Lang, type Text } from './state'
gsap.registerPlugin(useGSAP)
// Keep simulation transitions on wall time even on software WebGL with long frames.
gsap.ticker.lagSmoothing(0)
export function Score({ value, lang, animate }: { value: number | null; lang: Lang; animate: boolean }) {
  const target = useRef<HTMLElement>(null)
  useGSAP(
    () => {
      const node = target.current
      if (!node) return
      node.textContent = percent(value, lang)
      if (!animate || value === null) return
      const state = { n: 0 }
      gsap.to(state, {
        n: value,
        duration: 0.83,
        ease: 'power2.out',
        onUpdate: () => {
          node.textContent = percent(state.n, lang)
        },
      })
    },
    { dependencies: [animate, value, lang], revertOnUpdate: true },
  )
  return (
    <strong ref={target} data-testid="score">
      {percent(value, lang)}
    </strong>
  )
}
interface EditorProps {
  s: Scenario
  selected: string | null
  moving: boolean
  move: (v: boolean) => void
  select: (id: string | null) => void
  update: (s: Scenario) => void
  t: Text
  open: () => void
}
export function SiteEditor({ s, selected: id, moving, move, select, update, t, open }: EditorProps) {
  const detail = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    detail.current?.scrollIntoView({ block: 'nearest' })
  }, [id, moving, s.locked])
  const locked = !!id && s.locked.includes(id)
  const point = campus.candidates.find((c) => c.id === id)
  return (
    <div className="editor">
      {id && point ? (
        <div className="detail" ref={detail}>
          <div className="row spaced">
            <b>
              {id} · {point.e} E, {point.n} N
            </b>
            <button
              aria-label={t('Close', 'Tutup')}
              className="icon"
              onClick={() => {
                select(null)
                move(false)
              }}
            >
              <X />
            </button>
          </div>
          {moving ? (
            <p role="status">
              {t('Pick an empty site on the map or list.', 'Pilih titik kosong pada peta atau daftar.')}
            </p>
          ) : (
            <div className="edit-actions">
              <button disabled={locked} onClick={() => move(true)}>
                <Move />
                {t('Move', 'Pindah')}
              </button>
              <button
                onClick={() => {
                  update({ ...s, locked: locked ? s.locked.filter((i) => i !== id) : [...s.locked, id] })
                  select(id)
                }}
              >
                {locked ? <UnlockKeyhole /> : <LockKeyhole />}
                {locked ? t('Unlock', 'Buka kunci') : t('Lock', 'Kunci')}
              </button>
              <button
                disabled={locked}
                onClick={() => update({ ...s, manual: s.manual.filter((x) => x !== id) })}
              >
                <Trash2 />
                {t('Remove', 'Hapus')}
              </button>
            </div>
          )}
          {locked && (
            <small>
              {t('Unlock before moving or removing.', 'Buka kunci sebelum memindah atau menghapus.')}
            </small>
          )}
        </div>
      ) : (
        <p>
          {t(
            'Select a tree to move, lock or remove it.',
            'Pilih pohon untuk memindah, mengunci atau menghapusnya.',
          )}
        </p>
      )}
      <div className="row spaced">
        <button onClick={open}>
          <ListTree />
          {t('Planting sites', 'Titik tanam')}
        </button>
        <button
          disabled={!s.manual.length || s.manual.length === s.locked.length}
          onClick={() => update({ ...s, manual: s.locked })}
        >
          {s.locked.length ? t('Clear unlocked', 'Hapus tak terkunci') : t('Clear', 'Kosongkan')}
        </button>
      </div>
      <button className="muted" onClick={() => update(initial)}>
        <RotateCcw />
        {t('Restore example', 'Pulihkan contoh')}
      </button>
    </div>
  )
}
type View = 'base' | 'manual' | 'best'
interface ResultProps {
  s: Scenario
  frames: Frame[]
  plan: PlanResult
  plans: Record<View, string[]>
  view: View
  compare: boolean
  views: Record<View, string>
  lang: Lang
  t: Text
  selected: string | null
  select: (v: string | null) => void
  prior: string[] | null
  tested: number
  onChoose: (v: View) => void
  onInspect: (time: string, zone: number) => void
  onBackup?: () => void
  onCompare: () => void
}
function Explanation({
  s,
  frames,
  plan,
  id,
  t,
  lang,
  onInspect,
  onBackup,
}: {
  onInspect: ResultProps['onInspect']
  onBackup?: () => void
  s: Scenario
  frames: Frame[]
  plan: PlanResult
  id: string
  t: Text
  lang: Lang
}) {
  const note = useRef<HTMLDivElement>(null)
  useLayoutEffect(() => {
    note.current?.scrollIntoView({ block: 'nearest' })
  }, [id])
  const without = evaluate(
    s,
    frames,
    plan.ids.filter((c) => c !== id),
  )
  let drop = 0,
    zone = 0,
    time = 0
  plan.fractions.forEach((row, i) => {
    const observation = activeObservation(s, frames[i])
    if (!observation?.minutes) return
    row.forEach((f, z) => {
      if (!observation.students[z]) return
      const d = f - without.fractions[i][z]
      if (d > drop) {
        zone = z
        time = i
        drop = d
      }
    })
  })
  const place = names[lang][zone],
    when = frames[time].time
  const before = percent(plan.fractions[time][zone] * 100, lang),
    after = percent(without.fractions[time][zone] * 100, lang)
  return (
    <div data-testid="explain" className="detail" ref={note} role="status">
      <b>
        {id} · {delta(plan.score! - without.score!, lang)}
      </b>
      <p>
        {drop
          ? t(
              `Without ${id}, ${place} shade at ${when} falls from ${before} to ${after}.`,
              `Tanpa ${id}, teduh di ${place} pukul ${when} turun dari ${before} ke ${after}.`,
            )
          : t(
              `Without ${id}, shade in occupied zones is unchanged.`,
              `Tanpa ${id}, teduh di zona yang digunakan tetap sama.`,
            )}
      </p>
      {drop > 0 && (
        <button className="inspect-site" onClick={() => onInspect(when, zone)}>
          <Focus />
          {t(`Show ${place} at ${when}`, `Lihat ${place} pukul ${when}`)}
        </button>
      )}
      <small>
        {t(
          'Removed without replacement. Do not add individual contributions.',
          'Dilepas tanpa pengganti. Jangan jumlahkan kontribusi individual.',
        )}
      </small>
      {onBackup ? (
        <button className="backup-action" onClick={onBackup} aria-haspopup="dialog">
          {t(`If ${id} is unavailable`, `Jika ${id} tidak tersedia`)}
        </button>
      ) : (
        <small className="fixed-site">
          {s.locked.includes(id)
            ? t(
                `${id} is locked. Unlock it in My plan to test replacements.`,
                `${id} terkunci. Buka kunci di Rencana saya untuk menguji pengganti.`,
              )
            : t(
                'No replacement meets the current constraints.',
                'Tidak ada pengganti yang memenuhi batasan saat ini.',
              )}
        </small>
      )}
    </div>
  )
}
export function Results({
  s,
  frames,
  plan,
  plans,
  view,
  compare,
  views,
  lang,
  t,
  selected,
  select,
  prior,
  tested,
  onChoose,
  onCompare,
  onInspect,
  onBackup,
}: ResultProps) {
  const recommendation = view === 'best' ? plan : evaluate(s, frames, plans.best)
  const scores = {
    base: evaluate(s, frames, []).score!,
    manual: evaluate(s, frames, s.manual).score!,
    best: recommendation.score!,
  }
  const equal = s.manual.length === s.budget
  const before = prior ? evaluate(s, frames, prior) : null
  const removed = prior?.filter((x) => !plans.best.includes(x))
  const added = plans.best.filter((x) => !prior?.includes(x))
  const changes =
    before &&
    frames.flatMap((frame, i) => {
      const o = activeObservation(s, frame)
      if (!o?.minutes) return []
      return recommendation.fractions[i].flatMap((fraction, z) => {
        const change = fraction - before.fractions[i][z]
        if (!change) return []
        return [`${names[lang][z]} ${frame.time}: ${delta(change * 100, lang)}`]
      })
    })
  return (
    <section className="results">
      <div className="table">
        {(['base', 'manual', 'best'] as const).map((key) => (
          <button key={key} aria-label={views[key]} aria-pressed={view === key} onClick={() => onChoose(key)}>
            <span>
              {views[key]} ({plans[key].length})
            </span>
            <b>{percent(scores[key], lang)}</b>
          </button>
        ))}
      </div>
      <p className="gain">
        {equal
          ? scores.best === scores.manual
            ? t(
                'Your plan is already optimal for this scenario.',
                'Rencana Anda sudah optimal untuk skenario ini.',
              )
            : `${delta(scores.best - scores.manual, lang)} ${t('vs. My plan', 'terhadap Rencana saya')}`
          : t(
              'Different tree counts; not an equal-budget comparison.',
              'Jumlah pohon berbeda, bukan perbandingan anggaran setara.',
            )}
      </p>
      <small data-testid="tested">
        {t(
          'Best among tested candidates for this scenario',
          'Terbaik di antara kandidat yang diuji untuk skenario ini',
        )}{' '}
        · {tested.toLocaleString(lang)} {t('valid plans', 'rencana valid')}
      </small>
      {before && (
        <p data-testid="change">
          {added.length ? `${removed?.join(', ')} → ${added.join(', ')}.` : t('Same sites.', 'Titik sama.')}{' '}
          {t('Previous sites under this goal', 'Titik lama pada tujuan ini')}: {percent(before.score, lang)} →{' '}
          {percent(scores.best, lang)}. {changes?.join(' · ')}
        </p>
      )}
      {view === 'best' && (
        <>
          <div className="chips">
            {plans.best.map((id) => (
              <button key={id} onClick={() => select(id)} aria-pressed={selected === id}>
                {id}
              </button>
            ))}
          </div>
          {selected && <Explanation {...{ s, frames, plan, id: selected, t, lang, onInspect, onBackup }} />}
        </>
      )}
      <div className="row spaced">
        {view === 'best' && (
          <button onClick={() => select(selected ? null : plans.best[0])}>
            {selected ? t('Hide detail', 'Tutup detail') : t('Why here?', 'Mengapa di sini?')}
          </button>
        )}
        <button onClick={onCompare}>
          {compare ? t('Close comparison', 'Tutup perbandingan') : t('Compare', 'Bandingkan')}
        </button>
      </div>
    </section>
  )
}
