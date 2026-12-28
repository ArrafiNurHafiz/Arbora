import { expect, it } from 'vitest'
import { streets } from './streets'
import { birdPose, trafficRoutes, vehiclePose, type VehicleRoute } from './traffic'

const origin = { e: -60, n: 48 }
// Bumpers included. The tram pose centres both 10.2 m cars, not just the first one.
const half = { bus: 4.74, car: 2.1, scooter: 0.96, tram: 10.36 }

function checkPass(route: VehicleRoute, west: number, east: number, stop: number, reverse: boolean) {
  const sign = reverse ? -1 : 1
  let previous = vehiclePose(route, 0)
  // Reduced motion can hold this frame indefinitely.
  expect(previous.scale).toBe(1)
  if (route.kind !== 'tram') {
    const crossing = stop + sign * (3.8 + half[route.kind])
    expect(Math.abs(previous.e - crossing)).toBeGreaterThan(2.2 + half[route.kind])
  }
  let clearance = Infinity, minStep = Infinity, maxScaleStep = 0, arrival = -1, passed = false
  for (let frame = 1; frame <= 600; frame++) {
    const t = frame / 10
    const p = vehiclePose(route, t)
    const edge = Math.min(p.e - west, east - p.e)
    clearance = Math.min(clearance, edge - p.scale * half[route.kind])
    maxScaleStep = Math.max(maxScaleStep, Math.abs(p.scale - previous.scale))
    if (p.scale && previous.scale) minStep = Math.min(minStep, sign * (p.e - previous.e))
    if (arrival < 0 && p.scale === 1 && p.e === previous.e) {
      arrival = t
      expect(p.reverse).toBe(reverse)
      expect(Math.abs(p.e - stop)).toBeLessThan(0.3)
    }
    if (arrival >= 0 && p.scale > 0.5 && sign * (p.e - stop) > 6 + half[route.kind]) passed = true
    previous = p
  }
  expect(clearance).toBeGreaterThanOrEqual(-1e-8)
  expect(minStep).toBeGreaterThanOrEqual(-1e-8)
  expect(maxScaleStep).toBeLessThan(0.25)
  expect(passed).toBe(true)
}

it('brakes before each zebra, waits, crosses and recycles only when out of sight', () => {
  for (const [index, roads] of Object.entries(streets)) {
    const routes = trafficRoutes([{ ...origin, index: Number(index) }])
    for (const { west, east, crossing, n, traffic } of roads) {
      for (const { kind, lane, from, to } of traffic) {
        const route = routes.find((r) => r.kind === kind && Math.abs(r.n - (origin.n + n + lane)) < 0.01)!
        const stop = origin.e + crossing - Math.sign(to - from) * (3.8 + half[kind])
        checkPass(route, origin.e + west, origin.e + east, stop, to < from)
      }
    }
  }
})

it('eases the pick-up car to a full stop and accelerates away without a jump', () => {
  const car = trafficRoutes([{ ...origin, index: 0 }]).find((r) => r.kind === 'car')!
  const x = (t: number) => vehiclePose(car, t).e
  let t = 0
  while (t < 25 && x(t) !== x(t + 0.8)) t += 0.05
  expect(t).toBeLessThan(25)
  expect(x(t) - x(t - 0.5)).toBeLessThan(x(t - 0.5) - x(t - 1))
  expect(x(t + 2)).toBeGreaterThan(x(t))
  expect(x(t + 2) - x(t)).toBeLessThan(x(t + 3) - x(t + 2))
})

it('leaves headway through repeated stops and room for oncoming traffic', () => {
  const radius = { car: 1.05, bus: 1.26, scooter: 0.44, tram: 1.26 }
  for (const key of Object.keys(streets)) {
    const routes = trafficRoutes([{ ...origin, index: Number(key) }])
    for (const [i, a] of routes.entries()) {
      for (const b of routes.slice(i + 1)) {
        const lateral = Math.abs(a.n - b.n)
        if (a.reverse !== b.reverse) expect(lateral).toBeGreaterThan(radius[a.kind] + radius[b.kind])
        if (lateral > radius[a.kind] + radius[b.kind]) continue
        let gap = Infinity
        for (let frame = 0; frame < 1200; frame++) {
          const x = vehiclePose(a, frame / 10), y = vehiclePose(b, frame / 10)
          if (x.scale && y.scale) gap = Math.min(gap, Math.abs(x.e - y.e) - half[a.kind] * x.scale - half[b.kind] * y.scale)
        }
        expect(gap).toBeGreaterThan(3)
      }
    }
  }
})

it('keeps the whole tram on the rails and pauses at the platform', () => {
  const [tram] = trafficRoutes([{ ...origin, index: 5 }])
  expect(tram.kind).toBe('tram')
  expect(tram.n).toBe(origin.n + 2)
  checkPass(tram, origin.e + 1.25, origin.e + 58.75, origin.e + 30, false)
})

it('keeps the flock flying forward around the district through multiple turns', () => {
  const district = { ...origin, index: 9 }
  for (let i = 0; i < 3; i++) {
    let slowest = Infinity, fastest = 0, lowest = Infinity
    for (let t = 0; t < 70; t++) {
      const p = birdPose(district, t, i), next = birdPose(district, t + 0.1, i)
      const de = next.e - p.e, dn = next.n - p.n
      slowest = Math.min(slowest, de * Math.cos(p.heading) + dn * Math.sin(p.heading))
      fastest = Math.max(fastest, Math.hypot(de, dn))
      lowest = Math.min(lowest, p.h)
    }
    expect(slowest).toBeGreaterThan(0.2)
    expect(fastest).toBeLessThan(1)
    expect(lowest).toBeGreaterThan(19)
  }
})
