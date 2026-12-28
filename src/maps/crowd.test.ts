import { expect, it } from 'vitest'
import { crowdRoutes, pedestrian } from './crowd'
import { friendSpot } from './friends'
import type { SchoolSchedule } from './schoolSchedule'

const school: SchoolSchedule = { period: 'arrival', gate: 2, court: 0, north: 1 }
const radians = Math.PI / 180

it('keeps each pair facing one another until the student chats with that group', () => {
  const routes = crowdRoutes(school, [])
  const pair = routes.filter((r) => r.friend === 0)
  expect(pair.map((r) => r.partner)).toEqual([0, 1])
  expect(routes.some((r) => r.friend === 1)).toBe(false)
  const other = routes.find((r) => r.friend === 2)!
  expect(pedestrian(other, 1, 0)).toEqual(pedestrian(other, 1, null))

  const spot = friendSpot(0)
  const speakers = new Set<boolean>()
  for (let t = 0; t < 30; t++) {
    const [a, b] = pair.map((r) => pedestrian(r, t, null))
    expect((a.n + b.n) / 2).toBeCloseTo(spot.n)
    expect(Math.abs(a.n - b.n)).toBeGreaterThan(1)
    expect(Math.cos(a.bearing * radians) * (b.n - a.n)).toBeGreaterThan(0.9)
    expect(Math.cos(b.bearing * radians) * (a.n - b.n)).toBeGreaterThan(0.9)
    expect(a.speaking).not.toBe(b.speaking)
    speakers.add(a.speaking)
    for (const route of pair) {
      const talking = pedestrian(route, t, 0)
      expect(talking.e).toBeCloseTo(spot.e)
      expect(Math.sin(talking.bearing * radians)).toBeLessThan(-0.9)
    }
  }
  expect(speakers.size).toBe(2)
})

it('walks, stops and turns without teleporting, even long after the first trip', () => {
  const route = crowdRoutes(school, []).find((r) => r.distance > 0)!
  let last = pedestrian(route, 3600, null)
  let distance = 0, biggestStep = 0, biggestTurn = 0, minForward = Infinity
  const directions = new Set<number>()
  for (let i = 1; i <= 600; i++) {
    const next = pedestrian(route, 3600 + i / 20, null)
    const de = next.e - last.e, dn = next.n - last.n
    const step = Math.hypot(de, dn)
    biggestStep = Math.max(biggestStep, step)
    biggestTurn = Math.max(biggestTurn, Math.abs(next.bearing - last.bearing))
    distance += step
    if (step > 0.02) {
      const heading = next.bearing * radians
      minForward = Math.min(minForward, de * Math.sin(heading) + dn * Math.cos(heading))
      directions.add(Math.sign(dn))
    } else if (!step) directions.add(0)
    last = next
  }
  expect(directions).toEqual(new Set([-1, 0, 1]))
  expect(minForward).toBeGreaterThan(0)
  expect(distance).toBeGreaterThan(3 * route.distance)
  expect(biggestStep).toBeLessThan(0.12)
  expect(biggestTurn).toBeLessThan(30)
})

it('keeps dribbling at a quiet recess and clears the court outside break', () => {
  const quiet: SchoolSchedule = { period: 'break', gate: 0, court: 1, north: 0 }
  const player = crowdRoutes(quiet, []).find((r) => r.role === 'dribble')!
  const hops = Array.from({ length: 30 }, (_, i) => pedestrian(player, 120 + i / 20, null).bounce)
  expect(Math.max(...hops)).toBeGreaterThan(0.9)
  expect(Math.min(...hops)).toBeLessThan(0.2)
  expect(crowdRoutes({ ...quiet, period: 'departure' }, []).some((r) => r.role === 'dribble')).toBe(false)
})

it('does not carry movement or speech between actors sharing a render buffer', () => {
  const routes = crowdRoutes({ ...school, court: 1, period: 'break' }, [])
  const player = routes.find((r) => r.role === 'dribble')!
  const talking = routes.find((r) => r.friend === 0 && r.partner === 0)!
  const vendor = routes.find((r) => r.role === 'vendor')!
  const pose = pedestrian(player, 1, null)
  expect(pose.bounce).toBeGreaterThan(0)
  pedestrian(talking, 1, 0, pose)
  expect(pose).toMatchObject({ speaking: true, bounce: 0, pace: 0 })
  pedestrian(vendor, 1, 0, pose)
  expect(pose).toEqual(pedestrian(vendor, 1, null))
  expect(pose.speaking).toBe(false)
})

it('animates visitors independently of the school schedule in translated districts', () => {
  const district = { index: 1, e: 63, n: -50 }
  const runners = crowdRoutes(school, [district]).filter((r) => r.role === 'runner')
  const later = crowdRoutes({ ...school, gate: 5 }, [district]).filter((r) => r.role === 'runner')
  expect(runners.length).toBeGreaterThan(0)
  for (const [i, runner] of runners.entries()) {
    const sample = pedestrian(runner, 100, null)
    expect(sample.e).toBeGreaterThan(district.e)
    expect(sample.n).toBeLessThan(0)
    expect(pedestrian(later[i], 100, null)).toEqual(sample)
    const positions = Array.from({ length: 12 }, (_, j) => pedestrian(runner, 100 + j / 2, null).n)
    expect(Math.max(...positions) - Math.min(...positions)).toBeGreaterThan(3)
  }
})
