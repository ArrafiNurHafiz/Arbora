import { plantProfile } from '../plants/catalog'
import { frameAt } from './geometry'
import type { Scenario } from './model'
import { evaluate, optimize } from './score'

export function seasonStudy(s: Scenario) {
  const crown = plantProfile(s.year, s.species)
  const frames = (date: string) => s.observations.map(({ time }) => frameAt(date, time, crown))
  const dates = Array.from(
    { length: 12 },
    (_, i) => `${s.date.slice(0, 4)}-${String(i + 1).padStart(2, '0')}-21`,
  )
  const samples = dates.map(frames)
  const reference = samples[dates.indexOf(s.date)] ?? frames(s.date)
  const daily = optimize(s, reference)
  if (daily.error) return { error: daily.error }
  // Repeating the schedule once per sample pools student-minutes. Never pool winners.
  const pooled = samples.flat()
  const annual = optimize(s, pooled)
  if (annual.error) return { error: annual.error }
  // All three fixed Yogyakarta observation times are in daylight throughout the year.
  // A successful search also rules out a zero-weight schedule.
  function measure(ids: string[]) {
    return {
      ids,
      average: evaluate(s, pooled, ids).score!,
      reference: evaluate(s, reference, ids).score!,
      months: samples.map((group) => evaluate(s, group, ids).score!),
    }
  }
  return {
    dates,
    daily: { ...measure(daily.ids), tested: daily.tested },
    annual: { ...measure(annual.ids), tested: annual.tested },
    manual: measure(s.manual),
  }
}

export type Study = ReturnType<typeof seasonStudy>
