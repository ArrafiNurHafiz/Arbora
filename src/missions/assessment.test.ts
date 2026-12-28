import { expect, it } from 'vitest'
import { frameAt, profile, shift, sunAt } from '../engine/geometry'
import { impact } from '../engine/impact'
import { campus, initial } from '../engine/model'
import { cells, evaluate, optimize, shadedCells } from '../engine/score'
import { assess, framesFor, solve } from './assessment'
import type { World } from './types'
import { districts, makeWorld } from './world'

it('matches the school planner for shade, additional minutes and the exact optimum', () => {
  const world = makeWorld(0, [])
  const frames = initial.observations.map(({ time }) => frameAt(initial.date, time, profile(initial.year)))
  const plan = impact(initial, frames, initial.manual)
  const result = assess(world, initial.manual)
  expect(result.score).toBeCloseTo(plan.score!, 10)
  expect(result.city).toBe(result.score)
  expect(result.minutes).toBeCloseTo(plan.shaded - plan.base, 10)
  const best = solve(world)
  expect(best.tested).toBe(8568)
  expect(best.ids).toHaveLength(initial.budget)
  expect(best.score).toBeCloseTo(evaluate(initial, frames, optimize(initial, frames).ids).score!, 10)
})

it('reweights each zone by its own attendance and duration without rebuilding frames', () => {
  const world = makeWorld(0, [])
  const observations = initial.observations.map((o, i) => ({ ...o, minutes: [10, 45, 15][i] }))
  const scenario = { ...world.scenario, observations }
  const result = assess({ ...world, scenario }, initial.manual)
  for (let z = 0; z < campus.zones.length; z++) {
    const isolated = observations.map((o) => ({
      ...o,
      students: o.students.map((count, i) => (i === z ? count : 0)),
    }))
    const expected = evaluate({ ...scenario, observations: isolated }, world.frames, initial.manual)
    expect(result.zones[z]).toBeCloseTo(expected.score!, 10)
  }
})

// Two cells per zone. The first district attracts more people but is no longer the objective.
function smallWorld(): World {
  const zones = Array.from({ length: 6 }, (_, i) => ({ id: `Z${i}`, e: 10 * i, n: 0, width: 1, depth: 0.5 }))
  const tree = { height: 0, radius: 0.2 }
  const candidates = [
    { id: 'D', e: 20.25, n: 0.25 },
    { id: 'C', e: 50.75, n: 0.25 },
    { id: 'B', e: 50.25, n: 0.25 },
    { id: 'A', e: 30.75, n: 0.25 },
  ]
  const buildings = [
    { ...zones[0], height: 0.01 },
    { ...zones[3], width: 0.5, height: 0.01 },
  ]
  const site = { ...campus, zones, candidates, buildings }
  const observations = [{ time: '12:00', students: [4, 4, 4, 1, 1, 1], minutes: 30 }]
  const scenario = { ...initial, manual: [], observations, budget: 1 }
  const offset = shift(sunAt(scenario.date, '12:00'), 5)!
  const previous = [
    { id: 'old1', e: 10.5 - offset.e, n: 0.25 - offset.n, profile: { height: 5, radius: 1 } },
    { id: 'old2', e: 40.25, n: 0.25, profile: tree },
    { id: 'old3', e: 40.25, n: 0.25, profile: tree },
    { id: 'old4', e: 0.25, n: 0.25, profile: tree },
  ]
  const active = { ...districts[1], budget: 1, site: { ...site, zones: zones.slice(3) } }
  const frames = framesFor(site, scenario, previous, tree)
  return { site, scenario, previous, active, districts: [districts[0], active], profile: tree, frames }
}

it('unions inherited crowns with buildings once and credits only extra person-minutes', () => {
  const world = smallWorld()
  expect(assess(world, []).minutes).toBe(135)
  const result = assess(structuredClone(world), ['B'])
  expect(result.zones).toEqual([50, 50, 50])
  expect(result.score).toBe(50)
  expect(result.city).toBeCloseTo((100 * 9.5) / 15, 10)
  expect(result.minutes).toBe(150)
})

it('prioritizes active shade, then the weakest zone, then sorted IDs', () => {
  const world = smallWorld()
  expect(assess(world, ['D']).city).toBeGreaterThan(assess(world, ['B']).city)
  expect(assess(world, ['A']).zones).toEqual([100, 50, 0])
  expect(solve(world)).toEqual({ ids: ['B'], tested: 4, score: 50 })
})

it('finds attainable targets across all districts with the preceding plans still planted', () => {
  const completed: string[][] = []
  for (const district of districts) {
    const world = makeWorld(district.index, completed)
    const best = solve(world)
    let combinations = 1
    for (let i = 1; i <= district.budget; i++) {
      combinations = (combinations * (district.site.candidates.length - world.scenario.banned.length - i + 1)) / i
    }
    expect(best.tested).toBe(combinations)
    expect(new Set(best.ids).size).toBe(district.budget)
    expect(best.score).toBeGreaterThanOrEqual(district.target)
    const result = assess(world, best.ids)
    expect(result.score).toBeCloseTo(best.score, 10)
    expect(result.minutes).toBeGreaterThan(assess(world, []).minutes)
    completed.push(best.ids)
  }
})

it.each([false, true])('protects the patient route and both peak queues, challenge: %s', (challenge) => {
  const empty = districts.map(() => [] as string[])
  const hospital = makeWorld(6, empty, challenge)
  const terminal = makeWorld(7, empty, challenge)
  const shade = (world: World, ids: string[], clock: number, zone: number) => {
    const z = world.site.zones.length - 3 + zone
    return (100 * shadedCells(world.frames[clock], z, ids)) / cells(world.site.zones[z])
  }
  const patientPlan = ['HP2', 'HP4']
  const route = assess(hospital, patientPlan)
  expect(route.score).toBeCloseTo(challenge
    ? Math.min(shade(hospital, patientPlan, 1, 1), shade(hospital, patientPlan, 2, 1))
    : route.zones[1])
  expect(assess(hospital, ['HA2', 'HG4']).score).toBeLessThan(route.score)
  expect(terminal.frames.map((f) => f.time)).toEqual(challenge
    ? ['09:00', '12:00', '15:30']
    : ['08:30', '12:00', '15:00'])
  const queuePlan = ['TA3', 'TD3']
  expect(assess(terminal, queuePlan).score).toBeCloseTo(
    Math.min(shade(terminal, queuePlan, 0, 0), shade(terminal, queuePlan, 2, 2)),
  )
})

it.each([false, true])('scores new shade against actual city exposure, challenge: %s', (challenge) => {
  const completed = districts.slice(0, 9).map((d) => d.site.candidates.slice(0, 3).map((c) => c.id))
  const world = makeWorld(9, completed, challenge)
  expect(world.site.zones).toHaveLength(30)
  const best = solve(world)
  const before = evaluate(world.scenario, world.frames, [], world.site)
  const after = evaluate(world.scenario, world.frames, best.ids, world.site)
  const result = assess(world, best.ids)
  expect(result.city).toBeCloseTo(after.score!, 9)
  expect(result.minutes - assess(world, []).minutes).toBeCloseTo(after.shaded - before.shaded, 9)
  expect(assess(world, []).score).toBe(0)
  const recovered = (frames: World['frames']) => {
    const base = evaluate(world.scenario, frames, [], world.site)
    const next = evaluate(world.scenario, frames, best.ids, world.site)
    return (100 * (next.shaded - base.shaded)) / (base.total - base.shaded)
  }
  const expected = challenge
    ? Math.min(...world.frames.map((frame) => recovered([frame])))
    : recovered(world.frames)
  expect(best.score).toBeCloseTo(expected, 9)
  expect(best.score).toBeGreaterThanOrEqual(world.active.target)
})

it.each([false, true])('bounds the final target for every earlier planting, challenge: %s', (challenge) => {
  // Packing every prior plot gives an upper bound on overlap; empty plots maximize exposed time.
  const empty = makeWorld(9, districts.map(() => []), challenge)
  const packed = makeWorld(9, districts.map((d) => d.site.candidates.map((c) => c.id)), challenge)
  const { ids } = solve(empty)
  const groups = challenge ? [[0], [1], [2]] : [[0, 1, 2]]
  for (const group of groups) {
    const bare = evaluate(empty.scenario, group.map((i) => empty.frames[i]), [], empty.site)
    const frames = group.map((i) => packed.frames[i])
    const before = evaluate(packed.scenario, frames, [], packed.site)
    const after = evaluate(packed.scenario, frames, ids, packed.site)
    const guaranteed = (100 * (after.shaded - before.shaded)) / (bare.total - bare.shaded)
    expect(guaranteed).toBeGreaterThanOrEqual(empty.active.target)
  }
})
