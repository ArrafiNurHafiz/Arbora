import { describe, expect, it } from 'vitest'
import { frameAt } from '../engine/geometry'
import { initial } from '../engine/model'
import { evaluate } from '../engine/score'
import { plantProfile } from './catalog'
import { assess, cost, decodePlan, limit, obstacle, type Plantings } from './mixed'

const mixed: Plantings = {
  G1: 'trembesi',
  G3: 'mangga',
  K1: 'angsana',
  K3: 'ketapang',
  J3: 'tabebuya',
  J5: 'pucuk-merah',
}
const saved = (plantings: unknown) => JSON.stringify({ version: 1, plantings })

describe('mixed planting rules', () => {
  it('fits all six at the limit, refunding the old species before a swap', () => {
    expect(cost(mixed)).toBe(limit)
    expect(decodePlan(saved(mixed))).toEqual(mixed)
    expect(obstacle(mixed, 'G1', 'ketapang')).toBeNull()
    expect(obstacle(mixed, 'J5', 'mangga')).toEqual({ short: 2 })
    expect(decodePlan(saved({ ...mixed, J6: 'pucuk-merah' }))).toBeNull()
  })

  it('reserves the full year-ten spread on both sides regardless of planting order', () => {
    expect(obstacle({ K1: 'trembesi' }, 'K3', 'ketapang')).toEqual({ neighbor: 'K1' })
    expect(obstacle({ K3: 'ketapang' }, 'K1', 'trembesi')).toEqual({ neighbor: 'K3' })
    expect(obstacle({ K1: 'trembesi' }, 'K3', 'mangga')).toBeNull()
    expect(obstacle({ K1: 'pucuk-merah' }, 'K2', 'pucuk-merah')).toBeNull()
  })

  it('rejects malformed or impossible local saves without keeping partial trees', () => {
    for (const raw of [
      '{',
      'null',
      '{}',
      saved([]),
      saved(null),
      saved({ K1: 'generic' }),
      saved({ G0: 'mangga' }),
      saved({ K1: 1 }),
      saved({ J1: 'mangga', J2: 'tabebuya' }),
      saved({ K1: 'toString' }),
      saved({ K1: 'mangga', constructor: 'mangga' }),
      '{"version":2,"plantings":{}}',
    ])
      expect(decodePlan(raw)).toBeNull()
    expect(decodePlan(saved({}))).toEqual({})
  })
})

describe('mixed school schedule', () => {
  it('unions the two independent species masks and respects the active school goal', () => {
    const planting = { K3: 'trembesi', G3: 'mangga' } as const
    const frames = initial.observations.map(({ time }) => {
      const rain = frameAt(initial.date, time, plantProfile(10, 'trembesi'))
      const mango = frameAt(initial.date, time, plantProfile(10, 'mangga'))
      rain.masks.G3 = mango.masks.G3
      return rain
    })
    const expected = evaluate(initial, frames, ['K3', 'G3'])
    const day = assess(initial, planting)
    expect(day.score).toBeCloseTo(expected.score!)
    expect(day.hours.map((h) => h.fractions)).toEqual(expected.fractions)
    const noon = assess({ ...initial, goal: 'break' }, planting)
    expect(noon.score).toBeCloseTo(evaluate(initial, [frames[1]], ['K3', 'G3']).score!)
    expect(noon.hours).toEqual(day.hours)
    expect(day.hours[1].gain).toBeGreaterThan(0)
    expect(assess(initial, {}).hours[1].gain).toBe(0)
  })

  it('distinguishes missing student weights from zero shade and uses the school growth year', () => {
    const observations = initial.observations.map((o) => ({ ...o, minutes: 0 }))
    const young = assess({ ...initial, year: 1, observations }, mixed)
    expect(young.profiles.G1).toEqual(plantProfile(1, 'trembesi'))
    expect(young.score).toBeNull()
    expect(young.hours.every(({ score, gain }) => score === null && gain === null)).toBe(true)
  })
})
