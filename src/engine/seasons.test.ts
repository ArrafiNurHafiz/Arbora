import { expect, it } from 'vitest'
import { campus, initial } from './model'
import { frameAt, frameForSite, profile, sunAt } from './geometry'
import { evaluate } from './score'
import { seasonStudy } from './seasons'

it('uses the same sun for the same instant at different UTC offsets', () => {
  const site = { ...campus, lat: 37.78, lng: -122.4 }
  expect(sunAt('2026-06-21', '12:00', site, '-07:00')).toEqual(sunAt('2026-06-22', '02:00', site))
  expect(sunAt('2026-06-21', '12:00', site, '-07:00').altitude).toBeGreaterThan(1)
})

it('projects a mixed grove per trunk, including a different shadow height and radius', () => {
  const noon = sunAt(initial.date, '12:00')
  const mature = profile(10),
    young = profile(1)
  const mixed = frameForSite(campus, '12:00', mature, noon, [], { K2: young })
  const small = frameAt(initial.date, '12:00', young)
  expect(mixed.shadows.K2).toEqual(small.shadows.K2)
  expect(mixed.masks.K2).toEqual(small.masks.K2)
  expect(mixed.masks.K1).not.toEqual(small.masks.K1)
  expect(mixed.shadows.K1.n).toBeLessThan(mixed.shadows.K2.n)
})

it('optimizes across twelve distinct dates, testing complete layouts not twelve independent winners', () => {
  const result = seasonStudy(initial)
  if ('error' in result) throw Error(result.error)
  const { annual, daily, manual } = result
  expect(annual.tested).toBe(8568)
  expect(daily.ids).toEqual(['J2', 'J4', 'K1', 'K3', 'K5'])
  // June's winner also wins the pooled search. Don't promise a change of sites.
  expect(annual.average).toBeCloseTo(daily.average, 9)
  expect(annual.average).toBeCloseTo(33.680556, 5)
  expect(annual.average).toBeGreaterThanOrEqual(manual.average)
  expect(annual.reference).toBeLessThanOrEqual(daily.reference)
  expect(daily.reference).toBeCloseTo(58.2639, 4)
  expect(annual.months).toHaveLength(12)
  for (const [m, score] of annual.months.entries()) {
    const day = `2026-${String(m + 1).padStart(2, '0')}-21`
    const samples = initial.observations.map((o) => frameAt(day, o.time, profile(10)))
    expect(score).toBeCloseTo(evaluate(initial, samples, annual.ids).score!, 9)
  }
  expect(annual.average).toBeCloseTo(annual.months.reduce((a, b) => a + b, 0) / 12, 9)
})

it('keeps a leap-day reference separate, respecting locks, exclusions and break-only weighting', () => {
  const result = seasonStudy({
    ...initial,
    date: '2028-02-29',
    locked: ['K1'],
    banned: ['G1'],
    budget: 2,
    goal: 'break',
  })
  if ('error' in result) throw Error(result.error)
  expect(result.dates[1]).toBe('2028-02-21')
  for (const p of [result.annual, result.daily]) {
    expect(p.tested).toBe(16)
    expect(p.ids).toContain('K1')
    expect(p.ids).not.toContain('G1')
    expect(p.ids).toHaveLength(2)
  }
  expect(result.daily.reference).not.toBe(result.daily.months[1])
})

it('accepts a December trade-off when one layout must work across months', () => {
  const study = seasonStudy({ ...initial, date: '2026-12-21' })
  if (study.error) throw Error(study.error)
  expect(study.annual.average).toBeGreaterThan(study.daily.average)
  expect(study.daily.reference).toBeGreaterThan(study.annual.reference)
  expect(study.daily.reference).toBeCloseTo(12.152778, 5)
})

it('does not invent a winner when no student time or no sites are eligible', () => {
  expect(
    seasonStudy({ ...initial, observations: initial.observations.map((o) => ({ ...o, minutes: 0 })) }),
  ).toEqual({ error: 'weights' })
  expect(seasonStudy({ ...initial, locked: ['K1', 'K2'], budget: 1 })).toEqual({ error: 'constraints' })
})
