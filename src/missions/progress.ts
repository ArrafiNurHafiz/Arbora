import { assess, type Assessment } from './assessment'
import { challenges } from './challenges'
import { objectiveFor } from './districts'
import { districts, makeWorld } from './world'
import type { Copy, District, World } from './types'

export const saveKey = 'arbora.missions.v1'
export const challengeKey = 'arbora.challenges.v1'
export const modeKey = 'arbora.missions.mode'
export type Progress = {
  version: 1
  completed: string[][]
  ids: string[]
  challenge?: true
  // On restart keep only the first winning sequence for each earned achievement, never a trusted flag.
  trophies?: string[][][]
}
export const fresh = (challenge = false): Progress =>
  challenge ? { version: 1, challenge: true, completed: [], ids: [] } : { version: 1, completed: [], ids: [] }

const text = (en: string, id: string): Copy => ({ en, id })
interface Goal {
  name: Copy
  measure: Copy
  target: number
}
const achievements: Goal[] = [
  { name: text('School steward', 'Penjaga sekolah'), measure: text('All zones', 'Semua zona'), target: 40 },
  { name: text('Home crowd', 'Pendukung tuan rumah'), measure: text('Stands', 'Tribun'), target: 40 },
  { name: text('Trailblazer', 'Perintis jalan'), measure: text('Sidewalk', 'Trotoar'), target: 36 },
  { name: text('Playtime', 'Waktu bermain'), measure: text('Play area', 'Area bermain'), target: 53 },
  { name: text('Fair share', 'Bagian setara'), measure: text('All zones', 'Semua zona'), target: 13 },
  { name: text('City canopy', 'Tajuk kota'), measure: text('City centre', 'Pusat kota'), target: 53 },
  { name: text('Care corridor', 'Koridor peduli'), measure: text('Patient route', 'Jalur pasien'), target: 84 },
  { name: text('Last bus', 'Bus terakhir'), measure: text('Departures', 'Keberangkatan'), target: 48 },
  { name: text('Shift steward', 'Penjaga giliran'), measure: text('All zones', 'Semua zona'), target: 42 },
  { name: text('City planner', 'Perencana kota'), measure: text('Metropolis', 'Metropolitan'), target: 57 },
]
export function achievementFor(d: District) {
  const goal = achievements[d.index]
  return d.challenge ? { ...goal, target: [50, 65, 57, 53, 26, 55, 82, 45, 42, 51][d.index] } : goal
}

export interface Rating extends Assessment {
  base: Assessment
  gain: number
  floor: number
  efficient: number
  fair: number
  pass: boolean
  badges: boolean[]
  stars: number
  achievement: Goal & { earned: boolean; value: number }
}
export function grade(world: World, ids: string[]): Rating {
  const { active: d } = world
  const result = assess(world, ids)
  const base = assess(world, [])
  const gain = ids.length ? (result.score - base.score) / ids.length : 0
  const floor = Math.min(...result.zones)
  const objective = objectiveFor(d)
  const efficient = objective?.efficient ?? [6.3, 5.8, 5.9, 6.1, 5.15, 5.08][d.index]
  const fair = [40, 14, 17, 23, 13, 41, 11, 1, 41, 30][d.index]
  const pass = ids.length === d.budget && allowed(d, ids) && result.score >= d.target
  // Single-zone challenges can require all trees in one place. Reward district shade instead of a floor.
  const bonus = objective?.schedule ? result.local >= objective.schedule : floor >= fair
  const badges = [pass, pass && gain >= efficient, pass && bonus]
  const goal = achievementFor(d)
  const [, middle, north] = result.zones
  const value = [floor, north, north, middle, floor, result.local, middle, north, floor, result.local][d.index]
  const achievement = { ...goal, value, earned: pass && value >= goal.target }
  const stars = badges.filter(Boolean).length
  return { ...result, base, gain, floor, efficient, fair, pass, badges, stars, achievement }
}

function allowed(d: District, ids: unknown): ids is string[] {
  return (
    Array.isArray(ids) &&
    ids.length <= d.budget &&
    new Set(ids).size === ids.length &&
    ids.every((id) => !objectiveFor(d)?.blocked.includes(id) && d.site.candidates.some((c) => c.id === id))
  )
}
export function plant(run: Progress, id: string): Progress {
  const d = (run.challenge ? challenges : districts)[run.completed.length]
  if (!d) return run
  const ids = run.ids.includes(id) ? run.ids.filter((x) => x !== id) : [...run.ids, id]
  return allowed(d, ids) ? { ...run, ids } : run
}
export function advance(run: Progress, world: World): Progress {
  if (
    world.active.index !== run.completed.length ||
    !!world.active.challenge !== !!run.challenge ||
    !allowed(world.active, run.ids) ||
    !grade(world, run.ids).pass
  )
    return run
  return { ...run, completed: [...run.completed, run.ids], ids: [] }
}
export function restart(run: Progress, entries: Pick<Rating, 'achievement'>[]): Progress {
  const trophies = run.trophies?.slice() ?? []
  entries.forEach(({ achievement }, i) => {
    if (achievement.earned && !trophies.some((plans) => plans.length === i + 1)) {
      trophies.push(run.completed.slice(0, i + 1))
    }
  })
  const next = fresh(run.challenge)
  if (trophies.length) next.trophies = trophies
  return next
}

// Retain every matching choice. Give a single reversible step towards an optimum.
export function clue(world: World, ids: string[], best: string[]) {
  const remove = ids.length === world.active.budget
  const other = new Set(remove ? best : ids)
  const choices = (remove ? ids : best).filter((id) => !other.has(id))
  if (!choices.length) return null
  const current = assess(world, ids).score
  const options = choices.map((id) => {
    const next = remove ? ids.filter((x) => x !== id) : [...ids, id]
    return {
      id,
      remove,
      zone: world.active.site.zones.findIndex((z) => id.startsWith(z.id)),
      change: assess(world, next).score - current,
    }
  })
  return options.sort((a, b) => b.change - a.change)[0]
}

function validPlans(plans: string[][], challenge: boolean, proof = false) {
  const stages = challenge ? challenges : districts
  if (!Array.isArray(plans) || plans.length > stages.length || (proof && !plans.length)) return false
  for (const [i, ids] of plans.entries()) {
    if (!allowed(stages[i], ids)) return false
    const rating = grade(makeWorld(i, plans, challenge), ids)
    if (!rating.pass || (proof && i === plans.length - 1 && !rating.achievement.earned)) return false
  }
  return true
}
export function decodeProgress(raw: string, challenge = false): Progress | null {
  let data: Progress
  try {
    data = JSON.parse(raw)
  } catch {
    return null
  }
  if (
    data?.version !== 1 ||
    data.challenge !== (challenge ? true : undefined) ||
    !Array.isArray(data.ids) ||
    !validPlans(data.completed, challenge)
  )
    return null
  const { completed, ids, trophies } = data
  const active = (challenge ? challenges : districts)[completed.length]
  if (active ? !allowed(active, ids) : ids.length !== 0) return null
  const run = { ...fresh(challenge), completed, ids }
  if (trophies !== undefined) {
    if (
      !Array.isArray(trophies) ||
      trophies.length > districts.length ||
      !trophies.every((plans) => validPlans(plans, challenge, true)) ||
      new Set(trophies.map((plans) => plans.length)).size !== trophies.length
    )
      return null
    run.trophies = trophies
  }
  return run
}
export function resume(challenge?: boolean) {
  try {
    challenge ??= localStorage.getItem(modeKey) === 'challenge'
    const raw = localStorage.getItem(challenge ? challengeKey : saveKey)
    if (raw === null) return { run: fresh(challenge), issue: '' }
    const run = decodeProgress(raw, challenge)
    return run ? { run, issue: '' } : { run: fresh(challenge), issue: 'invalid' }
  } catch {
    return { run: fresh(challenge), issue: 'storage' }
  }
}
