import type { Frame, Scenario } from './model'
import { activeObservation, evaluate } from './score'

// Only the selected disk minus the union of every remaining source is lost.
export function exclusiveShade(frame: Frame, ids: string[], selected: string) {
  return frame.masks[selected].map((mask, z) =>
    mask.map((bits, w) => {
      bits &= ~frame.base[z][w]
      if (bits) for (const id of ids) if (id !== selected) bits &= ~frame.masks[id][z][w]
      return bits
    }),
  )
}

export function sampleDates(date: string) {
  const year = date.slice(0, 4)
  return [
    date,
    ...['03', '06', '09', '12'].map((month) => `${year}-${month}-21`).filter((day) => day !== date),
  ]
}

// Buildings are counted first. Extra shade is the union minus the building mask,
// never the sum of the leave-one-out effects of individual trees.
export function impact(s: Scenario, frames: Frame[], ids: string[]) {
  const plan = evaluate(s, frames, ids)
  const buildings = ids.length ? evaluate(s, frames, []) : plan
  const rows = frames.flatMap((frame, i) => {
    const o = activeObservation(s, frame)
    if (!o) return []
    let total = 0,
      shaded = 0,
      base = 0
    for (const [z, count] of o.students.entries()) {
      const weight = count * o.minutes
      total += weight
      shaded += weight * plan.fractions[i][z]
      base += weight * buildings.fractions[i][z]
    }
    return total ? [{ time: frame.time, total, shaded, base }] : []
  })
  let total = 0,
    shaded = 0,
    base = 0
  for (const row of rows) {
    total += row.total
    shaded += row.shaded
    base += row.base
  }
  return { score: plan.score, total, shaded, base, rows }
}
