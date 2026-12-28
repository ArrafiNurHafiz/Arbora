import { frameForSite, sunAt } from '../engine/geometry'
import type { Campus, Frame, Scenario, TreeProfile } from '../engine/model'
import { activeObservation, cells, optimize, shadedCells } from '../engine/score'
import { objectiveFor } from './districts'
import type { Planted, World } from './types'

export function framesFor(
  site: Campus,
  scenario: Scenario,
  previous: Planted[],
  profile: TreeProfile,
): Frame[] {
  return scenario.observations.map(({ time }) =>
    frameForSite(site, time, profile, sunAt(scenario.date, time, site), previous),
  )
}

function activeStart(world: World) {
  return world.site.zones.length - world.active.site.zones.length
}

function percent(shaded: number, total: number) {
  return total ? (100 * shaded) / total : 0
}

// The sidewalk runs west to east. A step qualifies only if both cells across the lane are shaded.
export function sidewalk(world: World, ids: string[], strip?: boolean[]) {
  const z = world.site.zones.length - 1
  const { width, depth } = world.site.zones[z]
  const columns = width * 2
  const frame = world.frames[1]
  function shaded(bit: number) {
    const word = bit >>> 5
    const mask = 1 << (bit & 31)
    if (frame.base[z][word] & mask) return true
    for (const id of ids) if (frame.masks[id][z][word] & mask) return true
    return false
  }
  let run = 0
  let longest = 0
  for (let x = 0; x < columns; x++) {
    const bit = (depth - 1) * columns + x
    const covered = shaded(bit) && shaded(bit + columns)
    strip?.push(covered)
    run = covered ? run + 1 : 0
    if (run > longest) longest = run
  }
  return { metres: longest / 2, width }
}

export interface Assessment {
  score: number
  local: number
  zones: number[]
  city: number
  minutes: number
  exposureSheltered?: number[]
}

const noTrees: string[] = []

function measure(world: World, ids: string[], localOnly: boolean): Assessment {
  const { site, scenario, frames } = world
  const first = activeStart(world)
  const goal = objectiveFor(world.active)?.goal
  const cityGoal = goal === 'city' || goal === 'balance'
  const exposureSheltered: number[] | undefined = cityGoal ? [] : undefined
  let newShade = 0
  let exposed = 0
  const zones = world.active.site.zones.map(() => 0)
  const weights = world.active.site.zones.map(() => 0)
  let activeShade = 0
  let activeTotal = 0
  let activeBase = 0
  let cityShade = 0
  let cityTotal = 0
  let minutes = 0
  for (const frame of frames) {
    const observation = activeObservation(scenario, frame)
    if (!observation) continue
    let newAtTime = 0
    let exposedAtTime = 0
    for (let z = localOnly && !cityGoal ? first : 0; z < site.zones.length; z++) {
      const weight = observation.minutes * observation.students[z]
      if (!weight) continue
      const area = cells(site.zones[z])
      const covered = shadedCells(frame, z, ids)
      const shaded = (weight * covered) / area
      if (!localOnly) {
        const buildings = frame.buildingCells?.[z] ?? shadedCells(frame, z, noTrees)
        cityShade += shaded
        cityTotal += weight
        minutes += (weight * (covered - buildings)) / area
      }
      if (cityGoal) {
        const inherited = shadedCells(frame, z, noTrees)
        newAtTime += (weight * (covered - inherited)) / area
        exposedAtTime += (weight * (area - inherited)) / area
      }
      if (z >= first) {
        activeShade += shaded
        activeTotal += weight
        if (goal === 'tower') {
          activeBase += (weight * shadedCells(frame, z, noTrees)) / area
        }
        zones[z - first] += shaded
        weights[z - first] += weight
      }
    }
    if (exposureSheltered) {
      exposureSheltered.push(percent(newAtTime, exposedAtTime))
      newShade += newAtTime
      exposed += exposedAtTime
    }
  }
  for (let z = 0; z < zones.length; z++) zones[z] = percent(zones[z], weights[z])
  const local = percent(activeShade, activeTotal)
  let score = local
  function at(clock: number, zone: number) {
    const z = first + zone
    return percent(shadedCells(frames[clock], z, ids), cells(site.zones[z]))
  }
  switch (goal) {
    case 'match':
      score = at(2, 2)
      break
    case 'walk': {
      const { metres, width } = sidewalk(world, ids)
      score = percent(metres, width)
      break
    }
    case 'play':
    case 'route':
      score = zones[1]
      break
    case 'patients':
      score = Math.min(at(1, 1), at(2, 1))
      break
    case 'rush':
      score = Math.min(at(0, 0), at(2, 2))
      break
    case 'city':
      score = percent(newShade, exposed)
      break
    case 'balance':
      score = Math.min(...exposureSheltered!)
      break
    case 'fair':
      score = Math.min(...zones)
      break
    case 'tower':
      score = percent(activeShade - activeBase, activeTotal - activeBase)
  }
  return { score, local, zones, city: percent(cityShade, cityTotal), minutes, exposureSheltered }
}

export function assess(world: World, ids: string[]) {
  return measure(world, ids, false)
}

export function solve(world: World) {
  const goal = objectiveFor(world.active)?.goal
  // For a fixed baseline, recovering more exposed time is equivalent to shading more person-minutes.
  if (!goal || goal === 'day' || goal === 'tower' || goal === 'city') {
    const first = goal === 'city' ? 0 : activeStart(world)
    const { ids, tested } = optimize(world.scenario, world.frames, world.site, first)
    return { ids, tested, score: assess(world, ids).score }
  }

  // Non-additive goals need the actual objective at each leaf. Tile sites are pre-spaced by 4 m.
  const options = world.site.candidates
    .map((c) => c.id)
    .filter((id) => !world.scenario.banned.includes(id))
    .sort()
  const plan: string[] = []
  let ids: string[] = []
  let tested = 0
  let score = -1
  let local = -1
  function visit(start: number) {
    const remaining = world.active.budget - plan.length
    if (!remaining) {
      tested++
      const next = measure(world, plan, true)
      if (next.score > score || (next.score === score && next.local > local)) {
        ids = plan.slice()
        score = next.score
        local = next.local
      }
      return
    }
    for (let i = start; i <= options.length - remaining; i++) {
      plan.push(options[i])
      visit(i + 1)
      plan.pop()
    }
  }
  visit(0)
  return { ids, tested, score }
}
