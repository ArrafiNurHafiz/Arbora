import { expect, it } from 'vitest'
import { schoolSchedule } from './schoolSchedule'

const observations = [
  { time: '12:20', minutes: 10, students: [0, 80, 20] },
  { time: '11:50', minutes: 40, students: [30, 0, 0] },
]

it('uses the closest observation across the hour, independent of order and duration', () => {
  expect(schoolSchedule('12:00', observations, true)).toMatchObject({ court: 0, north: 0 })
  const next = schoolSchedule('12:10', observations, true)!
  expect(next.gate).toBe(0)
  expect(next.court).toBeGreaterThan(next.north)
  expect(next.north).toBeGreaterThan(0)
  expect(next.court).toBeLessThanOrEqual(5)
})

it('clears the yard at night and when the nearest observation is empty', () => {
  const empty = { time: '12:00', minutes: 10, students: [0, 0, 0] }
  expect(schoolSchedule('12:00', [...observations, empty], true)).toBeNull()
  expect(schoolSchedule('21:00', observations, false)).toBeNull()
  expect(schoolSchedule('12:00', [], true)).toBeNull()
})
