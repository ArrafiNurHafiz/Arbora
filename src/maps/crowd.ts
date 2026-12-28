import { campus, type Point } from '../engine/model'
import { classmates, friendSpot } from './friends'
import { speaker } from './lifeClock'
import { courtNorth, type SchoolSchedule } from './schoolSchedule'
import type { DistrictOrigin } from './streets'

type Role = 'dribble' | 'guard' | 'wing' | 'canteen' | 'runner' | 'buyer' | 'parent' | 'vendor' | 'commuter'
// Start, bearing clockwise from north, distance in metres. Walkers behind the
// pairs use the far end of each strip, away from the first-person spawn.
type Path = [number, number, number, number, Role?]
const gateWalks: Path[] = [
  [29.2, 0.65, -5, 3.1],
  [28.2, 6.8, 90, 11.6],
  [30.5, 0.84, 8, 2.84],
  [16.2, 5.35, 7, 5.6],
  [43.3, 6.15, 4, 5.35],
]
const sideWalks: Path[] = [
  [39.5, 22.45, -90, 12],
  [43.54, 23.5, 179, 9.3],
  [15.43, 23.4, 175, 6.43],
  [42.65, 14.15, 2, 7.36],
  [16.92, 18.4, -2, 8.58],
]
const recess: Path[] = [
  [25.5, courtNorth - 1.05, 72, 4.48, 'dribble'],
  [24.1, 18.7, 106, 4.17, 'canteen'],
  [34.8, courtNorth + 1.4, -105, 3.3, 'guard'],
  [35.8, 18.6, -105, 4.12, 'canteen'],
  [34.7, courtNorth - 2.88, -68, 3.3, 'wing'],
]
const northWalks: Path[] = [
  [16.2, 29.7, 3, 6.64],
  [27.4, 38.5, 90, 12.6],
  [43.1, 31.6, 2, 5.6],
  [15.47, 31.64, 1, 6.46],
  [44.5, 28.5, -2, 6.57],
]
const visitors: Record<number, Path[]> = {
  1: [
    [14.46, 11.7, 0, 12.7, 'runner'],
    [45.61, 31.8, 180, 11.3, 'runner'],
  ],
  // Stay on the sidewalk landing, not in the moving lanes.
  2: [
    [30.2, 8.63, 90, 3.6, 'commuter'],
    [28.8, 33.97, -90, 3.6, 'commuter'],
  ],
  3: [
    [16.7, 10, 0, 6.32, 'parent'],
    [43.4, 32, 180, 6.12, 'buyer'],
  ],
  4: [
    [13.8, 8.58, -9, 1.48, 'buyer'],
    [16.7, 8.72, 60, 2.4, 'buyer'],
    [24.2, 8.53, 7, 1.43, 'buyer'],
    [31, 8.6, -56, 2.36, 'buyer'],
    [33.5, 8.58, 34, 1.68, 'buyer'],
    [40.2, 12.28, 90, 3.6, 'commuter'],
  ],
  5: [
    [14.8, 10.1, 180, 3.4, 'commuter'],
    [45.22, 12.65, 0, 9.28, 'runner'],
    [25, 27.34, 90, 3.16, 'buyer'],
  ],
  6: [
    [16, 15, 0, 4.9, 'runner'],
    [44, 34, 180, 3.2, 'parent'],
  ],
  7: [
    [17, 19, 90, 3.7, 'commuter'],
    [42, 35, -90, 3.3, 'buyer'],
  ],
  8: [
    [16, 19.3, 0, 3.1, 'parent'],
    [44, 34, 180, 4.7, 'runner'],
  ],
  9: [
    [16, 10, 0, 3.6, 'commuter'],
    [44, 43, 180, 3.1, 'buyer'],
  ],
}
for (let i = 0; i < 5; i++) {
  const x = 13.5 + i * 5.2
  visitors[4].push(i === 0 || i === 4 ? [x + 2.58, 10.68, -112, 0, 'vendor'] : [x, 12.2, 180, 0, 'vendor'])
}

export const pupilCapacity =
  gateWalks.length + Math.max(sideWalks.length, recess.length) + northWalks.length + 2 * campus.zones.length
// The two parents and the canteen vendor occur in different periods.
export const adultCapacity = 2 + Object.values(visitors).reduce((sum, group) => sum + group.length, 0)

export interface Route extends Point {
  district: number
  bearing: number
  distance: number
  role?: Role
  friend?: number
  partner?: 0 | 1
  adult: boolean
  player: boolean
  floor: number
  east: number
  north: number
  seed: number
  speed: number
  duration: number
  leg: number
  offset: number
}

const ramp = 0.28
export function crowdRoutes(schedule: SchoolSchedule, districts: DistrictOrigin[]): Route[] {
  const routes: Route[] = []
  function add([e, n, bearing, distance, role]: Path, origin?: DistrictOrigin, friend?: number, partner?: 0 | 1) {
    const player = role === 'dribble' || role === 'guard' || role === 'wing'
    const adult = !!origin || role === 'parent' || role === 'vendor'
    const yaw = bearing * Math.PI / 180
    // Seed from the path, not the crowd index: changing attendance in another
    // zone must not restart a walk or change its pace.
    const seed = (e * 0.73 + n * 0.37) % 1
    const speed = (role === 'runner' ? 2.3 : player ? 1.55 : adult ? 0.82 : 1.05) + seed * 0.43
    const duration = distance / speed + ramp
    const pause = role === 'canteen' || role === 'buyer' ? 2.3 : player ? 0.38 : 0.85
    const leg = duration + pause + seed * 0.9
    const reverse = !adult && schedule.period === 'departure' && n < courtNorth
    const onStrip = !adult && campus.zones.some((zone) =>
      e >= zone.e && e <= zone.e + zone.width && n >= zone.n && n <= zone.n + zone.depth,
    )
    routes.push({
      e: e + (origin?.e ?? 0), n: n + (origin?.n ?? 0), district: origin?.index ?? 0,
      bearing, distance, role, friend, partner, adult, player,
      floor: player || onStrip || role === 'commuter' ? 0.074 : 0.053,
      east: Math.sin(yaw), north: Math.cos(yaw), seed, speed, duration, leg,
      offset: seed * duration + (reverse ? leg : 0),
    })
  }
  const middle = schedule.period === 'break' ? recess : sideWalks
  for (let i = 0; i < schedule.gate; i++) add(gateWalks[i])
  for (let i = 0; i < schedule.court; i++) add(middle[i])
  for (let i = 0; i < schedule.north; i++) add(northWalks[i])
  if (schedule.period === 'break' && schedule.court) add([30, 14.92, 0, 0, 'vendor'])
  if (schedule.period === 'departure' && schedule.north) {
    add([16.71, 37.37, 180, 0, 'parent'])
    if (schedule.north > 1) add([43.38, 38.23, 180, 0, 'parent'])
  }
  for (const zone of classmates(schedule)) {
    const { e, n } = friendSpot(zone)
    add([e, n - 0.55, -17, 0], undefined, zone, 0)
    add([e, n + 0.55, 197, 0], undefined, zone, 1)
  }
  for (const district of districts) {
    for (const path of visitors[district.index] ?? []) add(path, district)
  }
  return routes
}

export interface Pedestrian extends Point {
  bearing: number
  pace: number
  phase: number
  speaking: boolean
  bounce: number
}

// Optional scratch space for renderers; the same clock sample always gives the
// same pose regardless of when a view was mounted or how many frames it missed.
export function pedestrian(
  route: Route,
  seconds: number,
  conversation: number | null,
  out: Pedestrian = { e: 0, n: 0, bearing: 0, pace: 0, phase: 0, speaking: false, bounce: 0 },
): Pedestrian {
  const { distance, friend, partner, seed, leg, duration, role } = route
  out.e = route.e
  out.n = route.n
  out.bearing = route.bearing
  out.speaking = friend !== undefined && speaker(seconds, friend) === partner
  out.pace = 0
  out.phase = seed * 2 * Math.PI
  out.bounce = role === 'dribble' ? 1 - (2 * ((seconds * 1.65) % 1) - 1) ** 2 : 0
  if (!distance) {
    if (friend === conversation) out.bearing = partner ? 262 : 278
    out.bearing += Math.sin(seconds * 1.8 + out.phase) * 5
    return out
  }

  const cycle = (seconds + route.offset) % (2 * leg)
  const returning = cycle >= leg
  const t = returning ? cycle - leg : cycle
  // Integrate a constant-speed walk with a short linear speed ramp at each end.
  const edge = Math.max(0, Math.min(t, duration - t))
  out.pace = Math.min(1, edge / ramp)
  const inset = route.speed * (edge < ramp ? edge * edge / (2 * ramp) : edge - ramp / 2)
  const outbound = t < duration / 2 ? inset : distance - inset
  const travel = returning ? distance - outbound : outbound
  out.e += travel * route.east
  out.n += travel * route.north
  out.phase += travel * (role === 'runner' ? 4.3 : 5.7) * (returning && !route.player ? -1 : 1)

  // Players backpedal while watching the ball. Others pivot during the stop;
  // at the canteen they spend the middle of it facing the serving counter.
  if (!route.player) {
    const u = Math.max(0, 1 - (leg - t) / 0.8)
    const turn = u * u * (3 - 2 * u)
    const spin = route.bearing < 0 ? -180 : 180
    if (role === 'canteen' && !returning && t > duration) {
      const counter = spin - route.bearing
      out.bearing += counter * Math.min(1, (t - duration) / 0.55) + (spin - counter) * turn
    } else out.bearing += spin * (returning ? 1 - turn : turn)
  }
  return out
}
