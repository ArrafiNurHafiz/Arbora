import { Pencil, Trees, X } from 'lucide-react'
import type { MapProps } from '../maps/types'
import { plantName } from '../plants/catalog'
import { percent, type Text } from './state'

interface Props {
  map: MapProps
  t: Text
  score: number | null
  coverage: number[]
  exit: () => void
  edit: () => void
}

export function GrovePanel({ map, t, score, coverage, exit, edit }: Props) {
  const { frame, labels, ids, profiles, lang, selected, onPick, onFocus, focus } = map
  return (
    <aside className="grove-inspect">
      <div className="panel">
        <div className="row spaced">
          <h2>{t('Ecosystem', 'Ekosistem')}</h2>
          <Trees />
        </div>
        <div className="score-line">
          <span>{t('Schedule shade', 'Teduh sesuai jadwal')}</span>
          <strong>{percent(score, lang)}</strong>
        </div>
        <div className="grove-list">
          {ids.map((id) => {
            const crown = profiles![id]
            return (
              <button key={id} aria-pressed={selected === id} onClick={() => onPick(id)}>
                <b>{id}</b> {plantName(crown.species ?? 'generic', lang)}
                <span>R {crown.radius.toLocaleString(lang)} m</span>
              </button>
            )
          })}
        </div>
        <div className="breakdown">
          <div className="row spaced">
            <h3>{t('Shade by zone', 'Teduh tiap zona')}</h3>
            <small>{frame.time} WIB</small>
          </div>
          {labels.map((label, i) => (
            <button key={label} aria-pressed={i === focus} onClick={() => onFocus(i)}>
              <span>{label}</span>
              <span className="bar">
                <i style={{ width: `${coverage[i] * 100}%` }} />
              </span>
              <b>{percent(frame.sun.altitude > 0 ? coverage[i] * 100 : null, lang)}</b>
            </button>
          ))}
        </div>
        <small>
          {t(
            'R = illustrative crown radius. Your original school plan has not changed.',
            'R = jari-jari tajuk ilustratif. Rencana awal sekolah tetap sama.',
          )}
        </small>
      </div>
      <div className="foot">
        <button className="primary" onClick={edit}>
          <Pencil />
          {t('Edit grove', 'Edit kebun')}
        </button>
        <button className="quiet" onClick={exit}>
          <X />
          {t('Exit preview', 'Keluar pratinjau')}
        </button>
      </div>
    </aside>
  )
}
