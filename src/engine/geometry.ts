import { getPosition } from 'suncalc'
import {
  campus,
  type Building,
  type Campus,
  type Candidate,
  type CoverageMask,
  type Frame,
  type Point,
  type Sun,
  type TreeProfile,
  type Zone,
} from './model'

const radians = Math.PI / 180
const cell = 0.5

export function profile(year: number): TreeProfile {
  const age = Math.min(10, Math.max(1, year))
  return {
    radius: 0.8 + (age - 1) * 0.3,
    height: age <= 5 ? 1.8 + (age - 1) * 0.45 : 3.6 + (age - 5) * 0.28,
  }
}

export function sunAt(date: string, time: string, site: Campus = campus, offset = '+07:00'): Sun {
  const instant = new Date(`${date}T${time}${offset}`)
  // SunCalc v2 already measures azimuth clockwise from north, in degrees.
  const { azimuth, altitude } = getPosition(instant, site.lat, site.lng)
  return { azimuth: azimuth * radians, altitude: altitude * radians }
}

export function shift({ azimuth, altitude }: Sun, height: number): Point | null {
  if (altitude <= 0) return null
  if (altitude === Math.PI / 2) return { e: 0, n: 0 }
  // Bound grazing rays far beyond the site so roof vertices remain numerically distinct.
  const distance = -height / Math.max(Math.tan(altitude), 1e-6)
  return { e: distance * Math.sin(azimuth), n: distance * Math.cos(azimuth) }
}

function cross(a: Point, b: Point, e: number, n: number) {
  return (b.e - a.e) * (n - a.n) - (b.n - a.n) * (e - a.e)
}

function buildingHull({ e, n, width, depth, height }: Building, ray: Point): Point[] {
  const points: Point[] = []
  for (const h of [0, height]) {
    const x = e + h * ray.e,
      y = n + h * ray.n
    points.push(
      { e: x, n: y },
      { e: x + width, n: y },
      { e: x, n: y + depth },
      { e: x + width, n: y + depth },
    )
  }
  points.sort((a, b) => a.e - b.e || a.n - b.n)

  // The lower and upper monotone chains form one counterclockwise hull.
  const hull: Point[] = []
  for (const direction of [1, -1]) {
    const start = hull.length
    for (let i = direction === 1 ? 0 : points.length - 1; i >= 0 && i < points.length; i += direction) {
      const p = points[i]
      while (
        hull.length >= start + 2 &&
        cross(hull[hull.length - 2], hull[hull.length - 1], p.e, p.n) <= 1e-9
      ) {
        hull.pop()
      }
      hull.push(p)
    }
    hull.pop() // Shared endpoint starts the other chain.
  }
  return hull
}

function inside(hull: Point[], e: number, n: number) {
  let previous = hull[hull.length - 1]
  for (const point of hull) {
    if (cross(previous, point, e, n) < -1e-9) return false
    previous = point
  }
  return true
}

function sample(zone: Zone, shaded?: (e: number, n: number) => boolean, target?: CoverageMask): CoverageMask {
  const columns = zone.width / cell,
    rows = zone.depth / cell
  const mask = target ?? new Uint32Array(Math.ceil((columns * rows) / 32))
  if (!shaded) return mask
  let index = 0
  for (let row = 0; row < rows; row++) {
    const n = zone.n + (row + 0.5) * cell
    for (let col = 0; col < columns; col++, index++) {
      if (shaded(zone.e + (col + 0.5) * cell, n)) mask[index >>> 5] |= 1 << (index & 31)
    }
  }
  return mask
}

function diskMask(zone: Zone, center: Point | undefined, radius: number, target?: CoverageMask) {
  if (
    !center ||
    center.e + radius < zone.e ||
    center.e - radius > zone.e + zone.width ||
    center.n + radius < zone.n ||
    center.n - radius > zone.n + zone.depth
  )
    return target ?? sample(zone)
  const squared = radius * radius
  return sample(zone, (e, n) => (e - center.e) ** 2 + (n - center.n) ** 2 <= squared, target)
}

export function frameAt(date: string, time: string, tree: TreeProfile, sun = sunAt(date, time)): Frame {
  return frameForSite(campus, time, tree, sun)
}

export function frameForSite(
  site: Campus,
  time: string,
  tree: TreeProfile,
  sun: Sun,
  previous: (Candidate & { profile: TreeProfile })[] = [],
  profiles?: Record<string, TreeProfile>,
): Frame {
  const ray = shift(sun, 1)
  const buildings = ray ? site.buildings.map((building) => buildingHull(building, ray)) : []
  const buildingCells = site.zones.map(() => 0)
  const base = site.zones.map((zone, z) => {
    if (!ray) return sample(zone)
    return sample(zone, (e, n) => {
      if (!buildings.some((hull) => inside(hull, e, n))) return false
      buildingCells[z]++
      return true
    })
  })
  const shadows: Frame['shadows'] = {}
  const masks: Frame['masks'] = {}
  function project({ id, e, n }: Candidate, height: number) {
    if (!ray) return
    const center = { e: e + height * ray.e, n: n + height * ray.n }
    shadows[id] = center
    return center
  }
  for (const planted of previous) {
    const center = project(planted, planted.profile.height)
    // Write directly into the building mask: inherited shade is fixed for every plan.
    site.zones.forEach((zone, z) => diskMask(zone, center, planted.profile.radius, base[z]))
  }
  for (const candidate of site.candidates) {
    const crown = profiles?.[candidate.id] ?? tree
    const center = project(candidate, crown.height)
    masks[candidate.id] = site.zones.map((zone) => diskMask(zone, center, crown.radius))
  }
  return { time, sun, buildings, shadows, base, buildingCells, masks }
}
