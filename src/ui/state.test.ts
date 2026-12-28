import { it, expect } from 'vitest'
import { initial } from '../engine/model'
import { valid, decode } from './state'
it('reads existing scenarios and known plant profiles, not inherited or arbitrary names', () => {
  expect(valid(initial)).toBe(true)
  expect(valid({ ...initial, species: 'mangga' })).toBe(true)
  for (const species of ['constructor', 'unknown', null, ['angsana']]) {
    expect(valid({ ...initial, species })).toBe(false)
  }
})
it('accepts over-budget drafts but rejects conflicting or corrupt storage', () => {
  expect(valid({ ...initial, budget: 1 })).toBe(true)
  for (const x of [
    { manual: ['G7'] },
    { locked: ['J2'] },
    { banned: ['K1'] },
    { date: '2026-02-29' },
    { year: 0 },
    { budget: 6 },
    { manual: ['K1', 'K1'] },
    { observations: [null, null, null] },
  ])
    expect(valid({ ...initial, ...x })).toBe(false)
  for (const n of [NaN, Infinity, -1])
    expect(
      valid({ ...initial, observations: initial.observations.map((o) => ({ ...o, students: [n, 0, 1] })) }),
    ).toBe(false)
  expect(decode('{')).toBeNull()
  expect(decode(JSON.stringify({ version: 2, scenario: initial }))).toBeNull()
})
