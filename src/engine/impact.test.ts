import { expect, it } from 'vitest'
import { initial } from './model'
import { frameAt, profile } from './geometry'
import { evaluate } from './score'
import { impact, sampleDates, exclusiveShade } from './impact'

const ids = ['J2', 'J4', 'K1', 'K3', 'K5']
const frames = initial.observations.map(({ time }) => frameAt(initial.date, time, profile(initial.year)))

it('highlights only cells lost when the chosen tree is removed, including the high bit', () => {
  const frame = frameAt(initial.date, '12:00', profile(initial.year))
  frame.base[0][0] = 1
  frame.masks.G1[0][0] = 0x8000000f
  frame.masks.G2[0][0] = 0b0110
  const mask = exclusiveShade(frame, ['G1', 'G2'], 'G1')
  expect(mask[0][0]).toBe(0x80000008)
  expect(frame.masks.G1[0][0]).toBe(0x8000000f)
  expect(frame.base[0][0]).toBe(1)
})

it('matches the actual leave-one-out coverage loss in every zone and time', () => {
  for (const frame of frames) {
    const full = evaluate(initial, [frame], ids)
    for (const id of ids) {
      const without = evaluate(
        initial,
        [frame],
        ids.filter((x) => x !== id),
      )
      exclusiveShade(frame, ids, id).forEach((mask, z) => {
        const cells = Array.from(mask).reduce((sum, w) => sum + w.toString(2).replaceAll('0', '').length, 0)
        expect(cells / 384).toBeCloseTo(full.fractions[0][z] - without.fractions[0][z], 10)
      })
    }
  }
})

it('attributes additional shaded student-minutes once, even with overlapping shadows', () => {
  const result = impact(initial, frames, ids)
  const manual = impact(initial, frames, initial.manual)
  expect(result.total).toBe(9000)
  expect(result.shaded).toBeCloseTo(5243.75)
  expect(result.shaded - manual.shaded).toBeCloseTo(900)
  expect(result.base).toBeCloseTo(2289.0625)
  expect(result.rows[0].shaded).toBe(result.rows[0].base)
  expect(result.rows.reduce((sum, r) => sum + r.shaded, 0)).toBeCloseTo(result.shaded)
  expect((result.shaded / result.total) * 100).toBeCloseTo(evaluate(initial, frames, ids).score!)
})

it('excludes inactive observations and respects fractional weights and night', () => {
  const s = {
    ...initial,
    goal: 'break' as const,
    observations: initial.observations.map((o) => ({ ...o, minutes: 2.5, students: [0, 1, 0] })),
  }
  const result = impact(s, frames, ids)
  expect(result.total).toBe(2.5)
  expect(result.rows.map((r) => r.time)).toEqual(['12:00'])
  expect(result.shaded).toBeCloseTo((2.5 * 304) / 384)
  const night = frames.map((f) => ({ ...f, sun: { azimuth: 0, altitude: 0 } }))
  expect(impact(s, night, ids)).toMatchObject({ total: 0, score: null, rows: [] })
  const empty = { ...s, observations: s.observations.map((o) => ({ ...o, minutes: 0 })) }
  expect(impact(empty, frames, ids)).toMatchObject({ total: 0, score: null, rows: [] })
})

it('samples four fixed school dates without duplicating or displacing the actual date', () => {
  expect(sampleDates('2028-02-29')).toEqual([
    '2028-02-29',
    '2028-03-21',
    '2028-06-21',
    '2028-09-21',
    '2028-12-21',
  ])
  expect(sampleDates(initial.date)).toEqual(['2026-06-21', '2026-03-21', '2026-09-21', '2026-12-21'])
})
