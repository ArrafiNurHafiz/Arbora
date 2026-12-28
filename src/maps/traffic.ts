import { campus } from '../engine/model'
import { streets, type DistrictOrigin, type Trip } from './streets'

export type VehicleRoute = {
  kind: Trip['kind'] | 'tram'
  n: number
  west: number
  east: number
  reverse: boolean
  stop: number
  speed: number
  ramp: number
  dwell: number
  arrival: number
  period: number
  phase: number
  fade: number
}

// Include the bumpers; the stop bar is 3.4 m from the zebra's centre.
const halfLength = { car: 2.1, bus: 4.74, scooter: 0.96 }

export function trafficRoutes(districts: DistrictOrigin[]): VehicleRoute[] {
  const routes: VehicleRoute[] = []
  for (const { e, n, index } of districts) {
    if (index === 5) {
      // The station is halfway along the 57.5 m track, between the two carriages.
      const speed = 5, ramp = 2.8, dwell = 3.2
      routes.push({
        kind: 'tram', n: n + 2, west: e + 1.25, east: e + 58.75, reverse: false, stop: e + 30,
        speed, ramp, dwell, arrival: 28.75 / speed + ramp / 2, period: 57.5 / speed + ramp + dwell + 0.6,
        phase: 3, fade: 12.5,
      })
    }
    for (const road of streets[index] ?? []) {
      for (const reverse of [false, true]) {
        const lane = road.traffic.filter(({ from, to }) => (to < from) === reverse)
        if (!lane.length) continue
        const start = reverse ? road.east : road.west
        const speed = lane[0].kind === 'bus' ? 3.7 : 3.1 + road.width * 0.2
        const ramp = 1.9, dwell = 1.45
        // Share a timetable within each lane so a scooter never catches a bus,
        // even after many laps. The last 0.6 s is spent completely out of sight.
        const period = (road.east - road.west) / speed + ramp + dwell + 0.6
        // Start fully visible on either side of the crossing, including when
        // reduced motion holds the very first frame. Stagger opposing lanes.
        const offset = reverse ? 0.24 : 0.31
        for (const [i, trip] of lane.entries()) {
          const half = halfLength[trip.kind]
          const stop = road.crossing + (reverse ? 1 : -1) * (3.8 + half)
          routes.push({
            kind: trip.kind, west: e + road.west, east: e + road.east, n: n + road.n + trip.lane,
            reverse, stop: e + stop, speed, ramp, dwell, period,
            arrival: Math.abs(stop - start) / speed + ramp / 2,
            phase: (offset + i / lane.length) * period,
            fade: Math.max(1.2 * half, speed * 0.9),
          })
        }
      }
    }
  }
  return routes
}

export function vehiclePose(route: VehicleRoute, seconds: number) {
  const { west, east, reverse, n, speed, ramp, dwell, period, phase, arrival, stop, fade } = route
  const t = (seconds + phase) % period - arrival
  // Integrate a constant-speed approach, linear braking and a mirrored restart.
  // Sampling from the shared clock needs no previous frame, even after a map switch.
  const moving = t < 0 ? t : Math.max(0, t - dwell)
  const span = Math.abs(moving)
  const distance = speed * (span < ramp ? span * span / (2 * ramp) : span - ramp / 2)
  const position = stop + (reverse ? -1 : 1) * Math.sign(moving) * distance
  const e = Math.min(east, Math.max(west, position))
  const u = Math.min(1, Math.min(e - west, east - e) / fade)
  const scale = u * u * (3 - 2 * u)
  const suspension = span < ramp ? Math.sin(Math.PI * moving / ramp) : 0
  return { e, n, reverse, scale, suspension }
}

export function birdPose(district: DistrictOrigin, seconds: number, i: number) {
  // Stagger the two followers on either side of the leader's elliptical flight path.
  const spread = i === 0 ? 0 : i === 1 ? -2.1 : 2.1
  const a = seconds * 0.205 + 2.25 - i * 0.14
  const x = campus.width / 2 - 3 + spread, y = campus.depth / 2 - 3 + spread
  const sin = Math.sin(a), cos = Math.cos(a)
  const altitude = district.index >= 5 ? 22 : 12
  return {
    e: district.e + campus.width / 2 + x * cos,
    n: district.n + campus.depth / 2 + y * sin,
    h: altitude + 1.25 * Math.sin(seconds * 0.65 + i * 0.7),
    heading: Math.atan2(y * cos, -x * sin),
    bank: -0.1 - 0.18 * cos * cos,
    beat: Math.sin(seconds * 15 + i * 1.55) * Math.max(0, Math.sin(seconds * 1.7 + i * 0.7)),
  }
}
