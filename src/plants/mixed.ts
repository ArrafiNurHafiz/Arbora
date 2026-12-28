import { frameForSite, sunAt } from '../engine/geometry'
import { campus, type Scenario, type TreeProfile } from '../engine/model'
import { evaluate } from '../engine/score'
import { isSpecies, plantProfile, speciesIds, type Species } from './catalog'

export type Tree = Exclude<Species, 'generic'>
export type Plantings = Record<string, Tree>
export const choices = speciesIds.filter((s) => s !== 'generic')
export const limit = 27
export const credits: Record<Tree, number> = {
  trembesi: 7,
  ketapang: 5,
  tabebuya: 3,
  angsana: 6,
  mangga: 4,
  'pucuk-merah': 2,
}

// Reserve the same space even when previewing a younger school year.
export const space = Object.fromEntries(choices.map((s) => [s, plantProfile(10, s).radius]))
const sites = new Map(campus.candidates.map((c) => [c.id, c]))

export function cost(plan: Plantings) {
  return Object.values(plan).reduce((sum, species) => sum + credits[species], 0)
}

export function obstacle(plan: Plantings, id: string, species: Tree, spent = cost(plan)) {
  const short = spent - (credits[plan[id]] ?? 0) + credits[species] - limit
  if (short > 0) return { short }
  const site = sites.get(id)!
  for (const neighbor in plan) {
    if (neighbor === id) continue
    const other = sites.get(neighbor)!
    const required = Math.max(campus.minDistance, space[species] + space[plan[neighbor]])
    if (Math.hypot(site.e - other.e, site.n - other.n) < required) return { neighbor }
  }
  return null
}

export function decodePlan(raw: string): Plantings | null {
  try {
    const data = JSON.parse(raw)
    const trees = data?.plantings
    if (data?.version !== 1 || Object.keys(data).length !== 2) return null
    if (!trees || typeof trees !== 'object' || Array.isArray(trees)) return null
    const plan: Plantings = {}
    let spent = 0
    for (const [id, species] of Object.entries(trees)) {
      if (!sites.has(id) || !isSpecies(species) || species === 'generic') return null
      if (obstacle(plan, id, species, spent)) return null
      plan[id] = species
      spent += credits[species]
    }
    return plan
  } catch {
    return null
  }
}

export function assess(scenario: Scenario, plan: Plantings) {
  const ids = Object.keys(plan)
  const profiles: Record<string, TreeProfile> = {}
  for (const id of ids) profiles[id] = plantProfile(scenario.year, plan[id])
  const fallback = plantProfile(scenario.year)
  const frames = scenario.observations.map(({ time }) =>
    frameForSite(campus, time, fallback, sunAt(scenario.date, time), [], profiles),
  )
  // Keep every hour inspectable, including hours outside a break-only objective.
  const schedule = { ...scenario, goal: 'day' as const }
  const hours = frames.map((frame) => {
    const { score, fractions, shaded, total } = evaluate(schedule, [frame], ids)
    const baseline = ids.length ? evaluate(schedule, [frame], []).score : score
    return {
      time: frame.time,
      fractions: fractions[0],
      score,
      shaded,
      total,
      baseline,
      gain: score === null || baseline === null ? null : score - baseline,
    }
  })
  const { score, shaded, total } = evaluate(scenario, frames, ids)
  return { ids, profiles, frames, hours, score, shaded, total, spent: cost(plan) }
}
