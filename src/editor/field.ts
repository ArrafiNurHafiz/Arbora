import { sunAt } from '../engine/geometry'
import { campus, type PlanResult, type Point, type Rect } from '../engine/model'
import { names, type Lang } from '../ui/state'
import { validSize } from './image'
import type { Issue, Sketch } from './sketch'

export type Pixel = { x: number; y: number }
export type Calibration = { width: number; height: number; a: Pixel; b: Pixel; metres: number }
export type Walk = { width: number; points: Point[] }
export type Reading = { zone: string; time: string; measured: number }
export type Field = {
  generic: boolean
  offset: string
  calibration: Calibration | null
  paths: Walk[]
  readings: Reading[]
}
const defaults: Field = { generic: false, offset: '+07:00', calibration: null, paths: [], readings: [] }
export const maxPaths = 8
export const maxVertices = 12
export const maxSide = 120
export const snap = (v: number) => Math.round(v * 2) / 2

export function fieldOf(sketch: Sketch) {
  return sketch.version === 2 ? sketch.field : defaults
}

export function withField(sketch: Sketch, patch: Partial<Field>): Sketch {
  return { ...sketch, version: 2, field: { ...fieldOf(sketch), ...patch } }
}

export function zoneNames(generic: boolean, lang: Lang) {
  return generic ? campus.zones.map(({ id }) => `${lang === 'en' ? 'Zone' : 'Zona'} ${id}`) : names[lang]
}

export function clockLabel(sketch: Sketch) {
  const { offset } = fieldOf(sketch)
  return offset === defaults.offset && sketch.site.lat === campus.lat && sketch.site.lng === campus.lng
    ? 'WIB'
    : `UTC${offset}`
}

export function shape(value: unknown, size: number) {
  return (
    value !== null && typeof value === 'object' && !Array.isArray(value) && Object.keys(value).length === size
  )
}

export function metre(value: number, min = 0, max = maxSide) {
  return Number.isFinite(value) && value >= min && value <= max && Number.isInteger(value * 2)
}

export function calibratedSize(scale: Calibration) {
  if (!shape(scale, 5)) return null
  const { width, height, a, b, metres } = scale
  if (!validSize(width, height) || !Number.isFinite(metres) || metres <= 0) return null
  for (const p of [a, b]) {
    if (
      !shape(p, 2) ||
      !Number.isInteger(p.x) ||
      !Number.isInteger(p.y) ||
      p.x < 0 ||
      p.y < 0 ||
      p.x > width ||
      p.y > height
    )
      return null
  }
  const pixels = Math.hypot(b.x - a.x, b.y - a.y)
  if (pixels < 2) return null
  const metresPerPixel = metres / pixels
  const east = width * metresPerPixel
  const north = height * metresPerPixel
  if (Math.min(east, north) < 12 || Math.max(east, north) > maxSide) return null
  return { width: snap(east), depth: snap(north), metresPerPixel }
}

// Match the painted path: every segment sweeps a disk, including both end caps.
function covers(a: Point, b: Point, radius: number, p: Point) {
  const x = b.e - a.e
  const y = b.n - a.n
  const t = Math.max(0, Math.min(1, ((p.e - a.e) * x + (p.n - a.n) * y) / (x * x + y * y)))
  return (p.e - a.e - t * x) ** 2 + (p.n - a.n - t * y) ** 2 <= radius ** 2 + 1e-9
}

function hitsBuilding(a: Point, b: Point, radius: number, r: Rect) {
  const right = r.e + r.width
  const top = r.n + r.depth
  if (
    Math.max(a.e, b.e) < r.e - radius ||
    Math.min(a.e, b.e) > right + radius ||
    Math.max(a.n, b.n) < r.n - radius ||
    Math.min(a.n, b.n) > top + radius
  )
    return false
  // In the expanded bounding box, a segment may miss the rounded corners.
  // Clip against the two rectangular strips, then test the four corner disks.
  function crosses(left: number, bottom: number, east: number, north: number) {
    if (
      Math.max(a.e, b.e) < left ||
      Math.min(a.e, b.e) > east ||
      Math.max(a.n, b.n) < bottom ||
      Math.min(a.n, b.n) > north
    )
      return false
    const x = b.e - a.e
    const y = b.n - a.n
    const distance = x * (bottom + north - 2 * a.n) - y * (left + east - 2 * a.e)
    return Math.abs(distance) <= Math.abs(x) * (north - bottom) + Math.abs(y) * (east - left)
  }
  return (
    crosses(r.e - radius, r.n, right + radius, top) ||
    crosses(r.e, r.n - radius, right, top + radius) ||
    covers(a, b, radius, r) ||
    covers(a, b, radius, { e: right, n: r.n }) ||
    covers(a, b, radius, { e: r.e, n: top }) ||
    covers(a, b, radius, { e: right, n: top })
  )
}

export function fieldIssue(sketch: Sketch): Issue | null {
  const { site, date, observations } = sketch
  if (sketch.version === 1) return site.lat === campus.lat && site.lng === campus.lng ? null : 'invalid'
  if (!shape(sketch.field, 5)) return 'invalid'
  const { generic, offset, calibration, paths, readings } = sketch.field
  if (typeof generic !== 'boolean') return 'invalid'
  if (
    !Number.isFinite(site.lat) ||
    Math.abs(site.lat) > 90 ||
    !Number.isFinite(site.lng) ||
    Math.abs(site.lng) > 180 ||
    typeof offset !== 'string' ||
    !/^[+-]\d{2}:[0-5]\d$/.test(offset) ||
    offset.slice(1) > (offset[0] === '-' ? '12:00' : '14:00')
  )
    return 'location'
  if (calibration !== null) {
    const size = calibratedSize(calibration)
    if (size?.width !== site.width || size.depth !== site.depth) return 'scale'
  }
  if (!Array.isArray(paths) || paths.length > maxPaths) return 'path'
  for (const path of paths) {
    if (
      !shape(path, 2) ||
      !metre(path.width, 0.5, 8) ||
      !Array.isArray(path.points) ||
      path.points.length < 2 ||
      path.points.length > maxVertices
    )
      return 'path'
    const radius = path.width / 2
    for (const [i, b] of path.points.entries()) {
      if (
        !shape(b, 2) ||
        !metre(b.e, radius, site.width - radius) ||
        !metre(b.n, radius, site.depth - radius)
      )
        return 'pathOutside'
      if (i === 0) continue
      const a = path.points[i - 1]
      if (a.e === b.e && a.n === b.n) return 'path'
      if (site.buildings.some((r) => hitsBuilding(a, b, radius, r))) return 'pathBuilding'
      if (site.candidates.some((p) => covers(a, b, radius, p))) return 'pathOccupied'
    }
  }
  if (!Array.isArray(readings) || readings.length > 9) return 'reading'
  for (const [i, r] of readings.entries()) {
    if (
      !shape(r, 3) ||
      !Number.isFinite(r.measured) ||
      r.measured < 0 ||
      r.measured > 100 ||
      !site.zones.some((z) => z.id === r.zone) ||
      !observations.some((o) => o.time === r.time) ||
      readings.some((p, j) => j < i && p.zone === r.zone && p.time === r.time) ||
      sunAt(date, r.time, site, offset).altitude <= 0
    )
      return 'reading'
  }
  return null
}

// A reading describes an actual patch of ground, not the label on the drawing.
export function retainedReadings(previous: Sketch, next: Sketch) {
  const { readings, offset } = fieldOf(previous)
  if (
    !readings.length ||
    previous.date !== next.date ||
    previous.site.lat !== next.site.lat ||
    previous.site.lng !== next.site.lng ||
    offset !== fieldOf(next).offset
  )
    return []
  return readings.filter(({ zone }) => {
    const i = previous.site.zones.findIndex((z) => z.id === zone)
    const a = previous.site.zones[i]
    const b = next.site.zones[i]
    return a.e === b.e && a.n === b.n && a.width === b.width && a.depth === b.depth
  })
}

export function comparisons(sketch: Sketch, baseline: PlanResult) {
  return fieldOf(sketch).readings.map((reading) => {
    const i = sketch.observations.findIndex((o) => o.time === reading.time)
    const z = sketch.site.zones.findIndex((zone) => zone.id === reading.zone)
    const simulated = baseline.fractions[i][z] * 100
    return { ...reading, simulated, differencePP: reading.measured - simulated }
  })
}
