import type { Observation } from '../engine/model'

// The playing surface and its animated players share the same northing.
export const courtNorth = 30

function minutes(time: string) {
  const [hour, minute] = time.split(':').map(Number)
  return hour * 60 + minute
}

export interface SchoolSchedule {
  gate: number
  court: number
  north: number
  period: 'arrival' | 'break' | 'departure'
}

export function schoolSchedule(
  time: string,
  observations: Observation[],
  daylight: boolean,
): SchoolSchedule | null {
  if (!daylight || !observations.length) return null
  const now = minutes(time)
  let nearest = observations[0],
    distance = Infinity
  for (const observation of observations) {
    const delta = Math.abs(minutes(observation.time) - now)
    if (delta < distance || (delta === distance && observation.time < nearest.time)) {
      nearest = observation
      distance = delta
    }
  }
  const [g, k, j] = nearest.students
  const total = g + k + j
  if (!total) return null
  // Roughly nine figures, with one spot for every occupied zone and at most five per path.
  const count = (n: number) => (n ? Math.min(5, Math.max(1, Math.round((9 * n) / Math.max(total, 9)))) : 0)
  const period = now < 11 * 60 ? 'arrival' : now < 13 * 60 + 30 ? 'break' : 'departure'
  return { gate: count(g), court: count(k), north: count(j), period }
}
