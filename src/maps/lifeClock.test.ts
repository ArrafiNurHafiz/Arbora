import { expect, it } from 'vitest'
import { createLifeClock, speaker } from './lifeClock'
import { classmates, friendSpot, richestShade } from './friends'
import { arrive } from './walk'

it('keeps the same point in a trip on renderer switches and speaks even when movement is paused', () => {
  const clock = createLifeClock()
  const poses: [number, number | null][] = []
  const stop = clock.subscribe((seconds) => poses.push([seconds, clock.conversation]))
  clock.advance(5)
  stop()
  const other = clock.subscribe((seconds) => poses.push([seconds, clock.conversation]))
  clock.talk(0)
  clock.talk(null)
  other()
  clock.advance(6)
  expect(poses).toEqual([
    [0, null],
    [5, null],
    [5, null],
    [5, 0],
    [5, null],
  ])
  expect(speaker(5, 0)).not.toBe(speaker(1, 0))
})

it('only offers occupied meeting places within sight of the student on arrival', () => {
  expect(classmates({ gate: 0, court: 1, north: 4, period: 'arrival' })).toEqual([1, 2])
  for (const i of [0, 1, 2]) {
    const entry = arrive(i)
    const spot = friendSpot(i)
    expect(Math.abs(Math.atan2(spot.e - entry.e, spot.n - entry.n) - entry.yaw)).toBeLessThan(0.12)
  }
})

it('accepts all shade ties without treating rounded values as equal or zero as shade', () => {
  expect(richestShade([0.4, 0.4001, 0.4001])).toEqual([1, 2])
  expect(richestShade([0, 0, 0])).toEqual([])
})
