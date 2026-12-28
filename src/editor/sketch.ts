import { frameForSite, profile, sunAt } from '../engine/geometry'
import { campus, initial, type Campus, type Observation, type Rect, type Scenario } from '../engine/model'
import { fieldIssue, fieldOf, metre, shape, snap, withField, type Field } from './field'

export type Sketch = {
  site: Campus
  observations: Observation[]
  date: string
  budget: number
} & ({ version: 1 } | { version: 2; field: Field })
export const storageKey = 'arbora.sketch'
export const example: Sketch = {
  version: 1,
  site: campus,
  observations: initial.observations,
  date: initial.date,
  budget: initial.budget,
}
export const maxPoints = 24
export const maxBuildings = 8
export const tree = profile(10)
function overlaps(a: Rect, b: Rect) {
  return a.e < b.e + b.width && b.e < a.e + a.width && a.n < b.n + b.depth && b.n < a.n + a.depth
}

export type Issue =
  | 'invalid'
  | 'date'
  | 'schedule'
  | 'size'
  | 'height'
  | 'footprint'
  | 'area'
  | 'outside'
  | 'overlap'
  | 'inset'
  | 'occupied'
  | 'duplicate'
  | 'scale'
  | 'location'
  | 'path'
  | 'pathOutside'
  | 'pathOccupied'
  | 'pathBuilding'
  | 'reading'

// Check the entire document at both trust boundaries: a form action and local restore.
export function issue(sketch: Sketch): Issue | null {
  if (sketch?.version === 1 ? !shape(sketch, 5) : sketch?.version !== 2 || !shape(sketch, 6)) return 'invalid'
  const { site, date, budget, observations } = sketch
  if (
    !shape(site, 8) ||
    site.minDistance !== campus.minDistance ||
    !Number.isInteger(budget) ||
    budget < 1 ||
    budget > 5
  )
    return 'invalid'
  if (
    typeof date !== 'string' ||
    !/^\d{4}-\d{2}-\d{2}$/.test(date) ||
    date < '0001-01-01' ||
    !Number.isFinite(Date.parse(date)) ||
    !new Date(date).toISOString().startsWith(date)
  )
    return 'date'
  if (
    !Array.isArray(observations) ||
    observations.length !== 3 ||
    observations.some(
      (o, i) =>
        !shape(o, 3) ||
        o.time !== initial.observations[i].time ||
        !Number.isInteger(o.minutes) ||
        o.minutes < 0 ||
        o.minutes > 180 ||
        !Array.isArray(o.students) ||
        o.students.length !== 3 ||
        o.students.some((count) => !Number.isInteger(count) || count < 0 || count > 9999),
    )
  )
    return 'schedule'

  const { width, depth, zones, buildings, candidates } = site
  if (!metre(width, 12) || !metre(depth, 12)) return 'size'
  if (
    !Array.isArray(zones) ||
    zones.length !== 3 ||
    !Array.isArray(buildings) ||
    buildings.length > maxBuildings ||
    !Array.isArray(candidates) ||
    candidates.length > maxPoints
  )
    return 'invalid'
  if (zones.some((z, i) => !shape(z, 5) || z.id !== campus.zones[i].id)) return 'invalid'
  if (buildings.some((b) => !shape(b, 5) || !metre(b.height, 1, 30))) return 'height'
  const footprints = [...zones, ...buildings]
  for (let i = 0; i < footprints.length; i++) {
    const r = footprints[i]
    if (!metre(r.width, 1) || !metre(r.depth, 1)) return 'footprint'
    if (!metre(r.e) || !metre(r.n) || r.e + r.width > width || r.n + r.depth > depth) return 'outside'
    if (i < zones.length && r.width * r.depth > 400) return 'area'
    if (footprints.some((other, j) => j < i && overlaps(r, other))) return 'overlap'
  }
  for (const [i, c] of candidates.entries()) {
    if (!shape(c, 3) || typeof c.id !== 'string' || !/^(?:[GKJ][1-6]|P(?:[1-9]|1\d|2[0-4]))$/.test(c.id))
      return 'invalid'
    if (!metre(c.e, 0.5, width - 0.5) || !metre(c.n, 0.5, depth - 0.5)) return 'inset'
    if (footprints.some((r) => c.e >= r.e && c.e <= r.e + r.width && c.n >= r.n && c.n <= r.n + r.depth))
      return 'occupied'
    if (candidates.some((p, j) => j < i && (p.id === c.id || (p.e === c.e && p.n === c.n))))
      return 'duplicate'
  }
  return fieldIssue(sketch)
}

export function decodeSketch(raw: string): Sketch | null {
  if (raw.length > 16384) return null
  try {
    const sketch = JSON.parse(raw)
    return issue(sketch) ? null : sketch
  } catch {
    return null
  }
}

export function resize(site: Campus, width: number, depth: number, fit: boolean): Campus {
  const next = { ...site, width, depth }
  if (!fit) return next
  const east = (v: number) => snap((v * width) / site.width)
  const north = (v: number) => snap((v * depth) / site.depth)
  // Snap the corners rather than lengths so adjoining walls stay together.
  function scale<T extends Rect>(r: T) {
    const e = east(r.e)
    const n = north(r.n)
    return { ...r, e, n, width: east(r.e + r.width) - e, depth: north(r.n + r.depth) - n }
  }
  next.zones = site.zones.map(scale)
  next.buildings = site.buildings.map(scale)
  next.candidates = site.candidates.map((c) => ({ ...c, e: east(c.e), n: north(c.n) }))
  return next
}

export function rescale(sketch: Sketch, width: number, depth: number, fit: boolean): Sketch {
  const site = resize(sketch.site, width, depth, fit)
  const { paths } = fieldOf(sketch)
  if (!fit || !paths.length) return { ...sketch, site }
  return withField(
    { ...sketch, site },
    {
      paths: paths.map((path) => ({
        width: path.width,
        points: path.points.map(({ e, n }) => ({
          e: snap((e * width) / sketch.site.width),
          n: snap((n * depth) / sketch.site.depth),
        })),
      })),
    },
  )
}

export function scenarioFor({ date, budget, observations }: Sketch): Scenario {
  return { date, budget, observations, year: 10, goal: 'day', manual: [], locked: [], banned: [] }
}

export function schoolFrames(site: Campus, date: string, offset = '+07:00') {
  return initial.observations.map(({ time }) =>
    frameForSite(site, time, tree, sunAt(date, time, site, offset)),
  )
}
