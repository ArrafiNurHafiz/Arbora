import { expect, it } from 'vitest'
import { campus } from '../engine/model'
import { arrive, look, step } from './walk'
import { friendSpot } from './friends'

it('leaves room to pass a group of friends instead of walking through them', () => {
  const start = arrive(1)
  const pair = friendSpot(1)
  let view = start
  for (let i = 0; i < 5; i++) view = step(view, 1, true)
  expect(view.e).toBeLessThan(pair.e - 0.5)
  const south = look(view, Math.PI - view.yaw, 0)
  const past = step(south, 2, true)
  expect(step(look(past, -Math.PI / 2, 0), 2, true).e).toBeGreaterThan(pair.e)
})

it('keeps forward and reverse travel inside each paved area, including after turning', () => {
  campus.zones.forEach((zone, index) => {
    const start = arrive(index)
    const east = look(start, Math.PI / 2 - start.yaw, 0)
    expect(step(east, 1).e).toBeGreaterThan(east.e)
    const north = look(east, -Math.PI / 2, 0)
    expect(step(north, 1).n).toBeGreaterThan(north.n)
    for (const direction of [-1, 1]) {
      const far = step(east, 100 * direction)
      expect(far.e).toBeGreaterThan(zone.e)
      expect(far.e).toBeLessThan(zone.e + zone.width)
      const end = step(north, 100 * direction)
      expect(end.n).toBeGreaterThan(zone.n)
      expect(end.n).toBeLessThan(zone.n + zone.depth)
      expect(step(end, -direction).n).not.toBe(end.n)
    }
  })
})

it('can look up and down without flipping the camera or changing the walking distance', () => {
  const start = arrive(1)
  const up = look(start, 0, 10)
  const down = look(up, 0, -20)
  expect(up.pitch).toBeLessThan(Math.PI / 2)
  expect(down.pitch).toBeGreaterThan(-Math.PI / 2)
  expect(up.pitch).toBeGreaterThan(down.pitch)
  const moved = step(up, 1)
  expect(Math.hypot(moved.e - up.e, moved.n - up.n)).toBeCloseTo(1)
})
