import { Check, Plus, Trash2 } from 'lucide-react'
import type { Text } from '../ui/state'
import { maxPaths, maxSide, maxVertices, type Walk } from './field'
import { explanation } from './Inspector'
import type { Issue } from './sketch'

export type PathEdit = { index: number; walk: Walk }
export const newWalk: Walk = { width: 2, points: [] }

export function Paths({
  paths,
  draft,
  select,
  change,
  save,
  dirty,
  cancel,
  error,
  t,
}: {
  paths: Walk[]
  draft: PathEdit
  select: (index: number) => void
  change: (walk: Walk) => void
  save: (paths: Walk[]) => void
  dirty: boolean
  cancel: () => void
  error: Issue | null
  t: Text
}) {
  const { index, walk } = draft
  const { points, width } = walk
  const full = points.length === maxVertices
  const add = t('Add path', 'Tambah jalur')
  return (
    <section className="sk-inspect sk-path">
      <div className="sk-row">
        <h2>{t('Pedestrian path', 'Jalur pejalan kaki')}</h2>
        {index >= 0 && paths.length < maxPaths && (
          <button className="sk-light" disabled={dirty} onClick={() => select(-1)}>
            <Plus />
            {add}
          </button>
        )}
      </div>
      {!!paths.length && (
        <div className="sk-row">
          <select
            aria-label={t('Path', 'Jalur')}
            value={index}
            disabled={dirty}
            onChange={(event) => select(Number(event.target.value))}
          >
            {index === -1 && <option value={-1}>{add}</option>}
            {paths.map((p, i) => (
              <option key={i} value={i}>
                W{i + 1} · {p.width} m
              </option>
            ))}
          </select>
          {index >= 0 && (
            <button
              className="sk-remove"
              disabled={dirty}
              onClick={() => save(paths.filter((_, i) => index !== i))}
            >
              <Trash2 />
              {t('Remove', 'Hapus')}
            </button>
          )}
        </div>
      )}
      <form
        onSubmit={(event) => {
          event.preventDefault()
          const next = paths.slice()
          next[index < 0 ? paths.length : index] = walk
          save(next)
        }}
        aria-describedby={error ? 'sk-error' : undefined}
      >
        <label>
          {t('Path width (m)', 'Lebar jalur (m)')}
          <input
            id="sk-path-width"
            type="number"
            required
            min="0.5"
            max="8"
            step="0.5"
            inputMode="decimal"
            value={Number.isFinite(width) ? width : ''}
            onChange={(event) => change({ ...walk, width: event.target.valueAsNumber })}
          />
        </label>
        <small id="sk-path-hint">
          {t(
            'Tap the map or press Enter on it to edit the width and 2–12 vertices in metres. Paths can cross zones, not buildings or planting points.',
            'Ketuk peta atau tekan Enter pada peta untuk mengisi lebar dan 2–12 simpul dalam meter. Jalur boleh melintasi zona, bukan gedung atau titik tanam.',
          )}
        </small>
        {points.length > 0 && (
          <div className="sk-vertices">
            <div>
              <span />
              {t('East', 'Timur')}
              <span>{t('North', 'Utara')}</span>
            </div>
            {points.map((p, i) => (
              <div key={i}>
                <b>{i + 1}</b>
                {(['e', 'n'] as const).map((axis) => (
                  <input
                    key={axis}
                    type="number"
                    min="0"
                    max={maxSide}
                    step="0.5"
                    required
                    inputMode="decimal"
                    aria-label={`${axis === 'e' ? t('East', 'Timur') : t('North', 'Utara')} ${i + 1} (m)`}
                    value={Number.isFinite(p[axis]) ? p[axis] : ''}
                    onChange={(event) => {
                      const next = points.slice()
                      next[i] = { ...p, [axis]: event.target.valueAsNumber }
                      change({ ...walk, points: next })
                    }}
                  />
                ))}
                <button
                  type="button"
                  className="sk-remove"
                  aria-label={`${t('Remove vertex', 'Hapus simpul')} ${i + 1}`}
                  onClick={() => change({ ...walk, points: points.filter((_, j) => j !== i) })}
                >
                  <Trash2 />
                </button>
              </div>
            ))}
          </div>
        )}
        {!full && (
          <button type="button" onClick={() => change({ ...walk, points: [...points, { e: NaN, n: NaN }] })}>
            <Plus />
            {t('Add vertex', 'Tambah simpul')}
          </button>
        )}
        {error && (
          <p id="sk-error" className="sk-warning" role="alert">
            {explanation(error, t)}
          </p>
        )}
        <div className="sk-actions">
          <button type="button" onClick={cancel}>
            {t('Cancel', 'Batal')}
          </button>
          <button className="sk-solid" type="submit" disabled={!dirty || points.length < 2}>
            <Check />
            {t('Save path', 'Simpan jalur')}
          </button>
        </div>
      </form>
    </section>
  )
}
