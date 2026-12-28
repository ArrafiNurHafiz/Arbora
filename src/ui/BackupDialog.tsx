import { useState } from 'react'
import { Check, Printer, MapPin } from 'lucide-react'
import { campus, type Frame, type Scenario, type PlanResult } from '../engine/model'
import type { Alternative } from '../engine/alternatives'
import { evaluate } from '../engine/score'
import { SchoolMap } from '../maps/SchoolMap'
import type { MapProps } from '../maps/types'
import { Dialog } from './Dialogs'
import { PrintReport } from './Report'
import type { Text } from './state'
import './backup.css'

type Props = {
  original: PlanResult
  missing: string
  alternative: Alternative
  scenario: Scenario
  frames: Frame[]
  map: MapProps
  stamp: string
  t: Text
  close: () => void
}

export function BackupDialog({
  original,
  missing,
  alternative,
  scenario,
  frames,
  map,
  stamp,
  t,
  close,
}: Props) {
  const [preview, setPreview] = useState(true)
  const { added, tested } = alternative
  const backup = evaluate(scenario, frames, alternative.ids)
  const { lang, frame } = map
  const plan = preview ? backup : original
  const marked = preview ? added : missing
  const planted = new Set(plan.ids)
  const sites = campus.candidates.filter((c) => planted.has(c.id))
  const location = sites.find((c) => c.id === marked)!
  const change = backup.score! - original.score!
  const points = (v: number) => v.toLocaleString(lang, { minimumFractionDigits: 2, maximumFractionDigits: 2 })
  const coverage = evaluate(scenario, [frame], plan.ids).fractions[0]
  const visibleMap = {
    ...map,
    ids: plan.ids,
    selected: marked,
    focus: null,
    exclusive: undefined,
    overlay: true,
    grow: false,
    reduced: true,
  }
  const title = preview
    ? t(`Backup ${missing} → ${added}`, `Cadangan ${missing} → ${added}`)
    : t('Recommendation', 'Rekomendasi')
  return (
    <>
      <Dialog
        title={t(`What if ${missing} is unavailable?`, `Jika ${missing} tidak tersedia?`)}
        close={close}
        t={t}
      >
        <section className="backup">
          <small>{stamp}</small>
          <p>
            {t(
              `Keeping the other sites fixed, ${added} scored highest among ${tested} legal replacements.`,
              `Dengan titik lain tetap, ${added} mendapat skor tertinggi dari ${tested} pengganti yang memenuhi batasan.`,
            )}
          </p>
          <div className="switch" role="group" aria-label={t('Compare layouts', 'Bandingkan susunan')}>
            <button aria-pressed={!preview} onClick={() => setPreview(false)}>
              <span>
                {!preview && <Check />}
                {t('Original', 'Awal')} · {missing}
              </span>
              <b>{points(original.score!)}%</b>
            </button>
            <button aria-pressed={preview} onClick={() => setPreview(true)}>
              <span>
                {preview && <Check />}
                {t('Backup', 'Cadangan')} · {added}
              </span>
              <b>{points(backup.score!)}%</b>
            </button>
          </div>
          <div className="backup-map">
            <SchoolMap {...visibleMap} print />
          </div>
          <div className="backup-location" aria-live="polite">
            <MapPin />
            {marked} · {location.e} m {t('east', 'timur')}, {location.n} m {t('north', 'utara')}
          </div>
          <p>
            {change === 0
              ? t('The backup keeps the same schedule score.', 'Skor teduh sesuai jadwal tetap sama.')
              : t(
                  `The backup loses ${points(-change)} percentage points.`,
                  `Skor cadangan turun ${points(-change)} poin persentase.`,
                )}{' '}
            {t(
              'Your plan stays unchanged. Check the new site before planting.',
              'Rencana Anda tidak berubah. Periksa titik baru sebelum menanam.',
            )}
          </p>
          <button className="primary" onClick={() => window.print()}>
            <Printer />
            {t(`Print ${title} · A4`, `Cetak ${title} · A4`)}
          </button>
        </section>
      </Dialog>
      <PrintReport
        {...{ scenario, plan, t, stamp, sites, coverage }}
        map={visibleMap}
        title={`${title} · ${t('Synthetic school', 'Sekolah sintetis')}`}
      />
    </>
  )
}
