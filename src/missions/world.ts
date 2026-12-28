import { profile } from '../engine/geometry'
import { campus, initial } from '../engine/model'
import { framesFor } from './assessment'
import { districts, objectiveFor } from './districts'
import { challenges } from './challenges'
import type { World } from './types'

export { districts }
export function makeWorld(index: number, completed: string[][], challenge = false): World {
  const open = (challenge ? challenges : districts).slice(0, index + 1)
  const active = open[index]
  const previous = open.slice(0, -1).flatMap((d) => {
    const size = profile(d.year + 2 * (index - d.index))
    return d.site.candidates
      .filter((c) => completed[d.index].includes(c.id))
      .map((c) => ({ ...c, profile: size }))
  })
  const site = {
    ...active.site,
    width: Math.max(...open.map((d) => d.e)) - Math.min(...open.map((d) => d.e)) + campus.width,
    depth: Math.max(...open.map((d) => d.n)) - Math.min(...open.map((d) => d.n)) + campus.depth,
    buildings: open.flatMap((d) => d.site.buildings),
    zones: open.flatMap((d) => d.site.zones),
  }
  const scenario = {
    ...initial,
    manual: [],
    year: active.year,
    date: active.date,
    budget: active.budget,
    banned: objectiveFor(active)?.blocked ?? initial.banned,
    observations: active.observations.map((o, i) => ({
      ...o,
      students: open.flatMap((d) => d.observations[i].students),
    })),
  }
  const size = profile(active.year)
  return {
    active,
    districts: open,
    previous,
    profile: size,
    site,
    scenario,
    frames: framesFor(site, scenario, previous, size),
  }
}
