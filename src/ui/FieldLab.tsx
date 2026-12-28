import { useLayoutEffect, useMemo, useRef, useState } from 'react'
import { ArrowRight, ChevronsLeftRight, Sunrise } from 'lucide-react'
import { frameAt, profile } from '../engine/geometry'
import { initial, type Frame, type Scenario } from '../engine/model'
import { evaluate } from '../engine/score'
import { SchoolMap } from '../maps/SchoolMap'
import type { MapProps, ShotPair } from '../maps/types'
import { delta, percent, type Text } from './state'

// Both layers share the same projection. Move the clip, never the viewport.
type Camera = (plans?: ShotPair) => void
const noTrees: string[] = []
function Curtain({
  before,
  after,
  t,
  shoot,
}: {
  before: MapProps
  after: MapProps
  t: Text
  shoot?: Camera
}) {
  const a = useRef<HTMLCanvasElement>(null)
  const b = useRef<HTMLCanvasElement>(null)
  useLayoutEffect(() => {
    if (!shoot || !a.current || !b.current) return
    shoot([
      { ids: before.ids, canvas: a.current },
      { ids: after.ids, canvas: b.current },
    ])
    return () => shoot()
  }, [shoot, before.ids, after.ids])
  const label = t('Drag to compare shade', 'Geser untuk membandingkan teduh')
  return (
    <div className="curtain">
      <div aria-hidden="true" inert>
        {shoot ? <canvas ref={b} /> : <SchoolMap {...after} print />}
        <div style={{ clipPath: 'inset(0 calc(100% - var(--split)) 0 0)' }}>
          {shoot ? <canvas ref={a} /> : <SchoolMap {...before} print />}
        </div>
        <i style={{ left: 'var(--split)' }}>
          <ChevronsLeftRight />
        </i>
      </div>
      <input
        type="range"
        aria-label={label}
        defaultValue={50}
        onInput={({ currentTarget }) => {
          const value = `${currentTarget.value}%`
          currentTarget.parentElement!.style.setProperty('--split', value)
          currentTarget.setAttribute('aria-valuetext', `${value} ${t('before', 'sebelum')}`)
        }}
      />
    </div>
  )
}

type LabProps = { map: MapProps; t: Text }
export function ShadeSlider({
  map,
  t,
  scenario,
  frames,
  recommendation,
  stamp,
  shoot,
}: LabProps & {
  scenario: Scenario
  frames: Frame[]
  recommendation?: string[]
  stamp: string
  shoot?: Camera
}) {
  const [manual, setManual] = useState(false)
  const [overhead, setOverhead] = useState(false)
  const { lang, frame } = map
  const right = recommendation ?? scenario.manual
  const left = manual ? scenario.manual : noTrees
  const a = evaluate(scenario, frames, left).score
  const b = evaluate(scenario, frames, right).score
  const before = evaluate(scenario, [frame], left).fractions[0]
  const after = evaluate(scenario, [frame], right).fractions[0]
  const same = left.length === right.length
  const shared = {
    ...map,
    focus: null,
    intro: true,
    selected: null,
    reduced: true,
    grow: false,
    locked: [],
    banned: [],
    exclusive: undefined,
    overlay: true,
  }
  const mine = t('My plan', 'Rencana saya')
  const empty = t('No new trees', 'Tanpa pohon baru')
  return (
    <section className="field-split">
      <small>
        {stamp} · {t('Synthetic school', 'Sekolah sintetis')}
      </small>
      {recommendation && (
        <div className="switch" role="group" aria-label={t('Before', 'Sebelum')}>
          <button aria-pressed={!manual} onClick={() => setManual(false)}>
            {empty}
          </button>
          <button aria-pressed={manual} onClick={() => setManual(true)}>
            {mine}
          </button>
        </div>
      )}
      <div className="split-summary" aria-live="polite">
        <div>
          {manual ? mine : empty} ({left.length})<strong>{percent(a, lang)}</strong>
        </div>
        <ArrowRight />
        <div>
          {recommendation ? t('Recommendation', 'Rekomendasi') : mine} ({right.length})
          <strong>{percent(b, lang)}</strong>
        </div>
      </div>
      <small>
        {t('Schedule shade', 'Teduh sesuai jadwal')} ·{' '}
        {manual && !same
          ? t('Different tree counts', 'Jumlah pohon berbeda')
          : a === null || b === null
            ? '—'
            : delta(b - a, lang)}
      </small>
      <Curtain
        before={{ ...shared, ids: left }}
        after={{ ...shared, ids: right }}
        t={t}
        shoot={overhead ? undefined : shoot}
      />
      <div className="row spaced">
        <small>
          {t('Drag the divider or use the arrow keys.', 'Geser pembatas atau gunakan tombol panah.')}
        </small>
        {shoot && (
          <button className="link" onClick={() => setOverhead(!overhead)}>
            {overhead ? t('Show 3D', 'Lihat 3D') : t('Show grid', 'Lihat grid')}
          </button>
        )}
      </div>
      {frame.sun.altitude > 0 ? (
        <table>
          <thead>
            <tr>
              <th>{frame.time} WIB</th>
              <th>{t('Before', 'Sebelum')}</th>
              <th>{t('After', 'Sesudah')}</th>
            </tr>
          </thead>
          <tbody>
            {map.labels.map((name, i) => (
              <tr key={name}>
                <th scope="row">{name}</th>
                <td>{percent(before[i] * 100, lang)}</td>
                <td className={after[i] < before[i] ? 'split-loss' : undefined}>
                  {percent(after[i] * 100, lang)}{' '}
                  {after[i] === before[i] ? '—' : after[i] > before[i] ? '↑' : '↓'}
                </td>
              </tr>
            ))}
          </tbody>
        </table>
      ) : (
        <p>{t('Sun below horizon. No preview score.', 'Matahari di bawah ufuk. Pratinjau tidak dinilai.')}</p>
      )}
    </section>
  )
}

export function Lesson({ map, t, start }: LabProps & { start: () => void }) {
  const [picked, pick] = useState<number | null>(null)
  // A fixed sandbox keeps the question meaningful even if the user's weights are zero.
  const { tree, frame, options, winner } = useMemo(() => {
    const noon = initial.observations[1]
    const tree = profile(10)
    const frame = frameAt(initial.date, noon.time, tree)
    const options = ['G3', 'K3', 'J3'].map((id, i) => ({
      id,
      students: noon.students[i],
      result: evaluate(initial, [frame], [id]),
    }))
    const winner = options.reduce((a, b) => (a.result.score! >= b.result.score! ? a : b))
    return { tree, frame, options, winner }
  }, [])
  const answer = picked === null ? null : options[picked]
  return (
    <section className="lesson">
      <small className="row">
        <Sunrise /> 21 Jun 2026 · 12:00 WIB · {t('Practice only', 'Latihan saja')}
      </small>
      <p>
        {t(
          'One seedling, three sites. At lunch, which site gives the most shade where students are?',
          'Satu bibit, tiga lokasi. Saat istirahat, titik mana yang memberi paling banyak teduh sesuai sebaran siswa?',
        )}
      </p>
      <div className="lesson-map" inert aria-hidden="true">
        <SchoolMap
          {...map}
          frame={frame}
          profile={tree}
          print
          intro
          focus={null}
          ids={answer ? [answer.id] : []}
          selected={null}
          locked={[]}
          banned={[]}
          exclusive={undefined}
          reduced
          overlay
        />
      </div>
      <div className="lesson-options">
        {options.map(({ id, students }, i) => (
          <button
            key={id}
            aria-label={`${id} · ${map.labels[i]}`}
            aria-pressed={picked === i}
            onClick={() => pick(i)}
          >
            <b>{id}</b>
            {map.labels[i]}
            <span>
              {students} {t('students', 'siswa')}
            </span>
          </button>
        ))}
      </div>
      <p role="status">
        {answer ? (
          <>
            {answer.id}: <b>{percent(answer.result.score, map.lang)}</b>{' '}
            {t('of student-time in shade.', 'waktu siswa teduh.')}{' '}
            {answer === winner
              ? t(
                  `Yes! Shade here counts three times as much: ${winner.students} students at lunch, versus 20 in each other zone.`,
                  `Tepat! Teduh di sini berbobot tiga kali lipat: ${winner.students} siswa saat istirahat, dibanding 20 di tiap zona lain.`,
                )
              : t(
                  `Try ${winner.id}. The same canopy can reach a busier zone.`,
                  `Coba ${winner.id}. Tajuk yang sama bisa menaungi zona lebih ramai.`,
                )}
          </>
        ) : (
          t(
            'Tap a site to test it. This does not edit your plan.',
            'Ketuk lokasi untuk mengujinya. Latihan tidak mengubah rencanamu.',
          )
        )}
      </p>
      <button className="primary" onClick={start}>
        {t('Try five trees', 'Coba lima pohon')}
        <ArrowRight />
      </button>
    </section>
  )
}
