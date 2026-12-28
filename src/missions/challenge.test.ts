import { describe, expect, it } from 'vitest'
import { cells, shadedCells } from '../engine/score'
import { assess, solve, sidewalk } from './assessment'
import { advance, clue, decodeProgress, fresh, grade, plant, restart } from './progress'
import { records } from './records'
import { districts, makeWorld } from './world'

describe('challenge journey', () => {
  it('keeps closures, budget, attendance and new construction out of standard play', () => {
    const empty = districts.map(() => [] as string[])
    const [school, sports, , homes, , city] = districts.map((d) => makeWorld(d.index, empty, true))
    expect(school.active.budget).toBe(5)
    expect(school.scenario.banned).toContain('K3')
    expect(plant(fresh(true), 'K3').ids).toEqual([])
    expect(plant(fresh(), 'K3').ids).toEqual(['K3'])
    expect(sports.frames[2].time).toBe('15:30')
    expect(sports.scenario.observations[2].students.at(-1)).toBe(150)
    expect(makeWorld(1, empty).frames[2].time).toBe('15:00')
    expect(homes.scenario.budget).toBe(3)
    expect(makeWorld(3, empty).scenario.budget).toBe(4)
    const original = makeWorld(5, empty)
    expect(city.site.buildings.length).toBe(original.site.buildings.length + 1)
    expect(assess(city, []).local).toBeGreaterThan(assess(original, []).local)
    expect(assess(city, []).score).toBe(0)
  })

  it('scores the longest unbroken shaded section rather than summing isolated patches', () => {
    const world = makeWorld(2, [[], []], true)
    const together = sidewalk(world, ['S2', 'S3'])
    const apart = sidewalk(world, ['S2', 'S5'])
    expect(together.metres).toBeGreaterThan(apart.metres)
    expect(assess(world, ['S2', 'S3']).score).toBeCloseTo((100 * together.metres) / 24)
    expect(assess(world, ['B2', 'C3']).score).toBe(assess(world, []).score)
  })

  it('solves all ten legal objectives with reversible hints and restores the evidence', () => {
    let run = fresh(true)
    for (const { index, name } of districts) {
      const world = makeWorld(index, run.completed, true)
      const { active, scenario } = world
      const best = solve(structuredClone(world))
      const optimum = grade(world, best.ids)
      let combinations = 1
      const count = active.site.candidates.length - scenario.banned.length
      for (let i = 1; i <= active.budget; i++) combinations = (combinations * (count - i + 1)) / i
      expect(best.tested, name.en).toBe(combinations)
      expect(best.score, name.en).toBeCloseTo(optimum.score, 8)
      expect(optimum.pass, name.en).toBe(true)
      expect(optimum.stars, name.en).toBe(3)
      expect(grade(world, []).pass).toBe(false)
      if (index === 1) {
        const stands = world.site.zones.length - 1
        const fraction = shadedCells(world.frames[2], stands, best.ids) / cells(world.site.zones[stands])
        expect(best.score).toBeCloseTo(fraction * 100)
      }
      if (index === 3) expect(best.score).toBe(optimum.zones[1])
      if (index === 4) expect(best.score).toBe(Math.min(...optimum.zones))
      if (index === 5) {
        expect(best.score).toBeCloseTo((100 * (optimum.local - optimum.base.local)) / (100 - optimum.base.local))
        const afternoon = scenario.observations[2]
        expect(afternoon.time).toBe('15:00')
        expect(afternoon.students[5]).toBe(150)
      }
      for (let i = 0; i < active.budget; i++) {
        const hint = clue(world, run.ids, best.ids)!
        expect(scenario.banned).not.toContain(hint.id)
        const next = plant(run, hint.id)
        expect(assess(world, next.ids).score - assess(world, run.ids).score).toBeCloseTo(hint.change)
        run = next
      }
      expect(plant(run, active.site.candidates.find((c) => !run.ids.includes(c.id))!.id)).toBe(run)
      expect(advance(run, makeWorld(index, run.completed))).toBe(run)
      run = advance(run, world)
      expect(run.completed[index].slice().sort()).toEqual(best.ids)
      expect(decodeProgress(JSON.stringify(run), true)).toEqual(run)
    }
    const entries = records(run.completed, true)
    expect(entries[1].observations[2].time).toBe('15:30')
    expect(entries[5].challenge?.blocked).toContain('V3')
    expect(entries[5].trees.some((tree) => tree.id === 'V3')).toBe(false)
    const overBudget = { ...run, completed: run.completed.slice(0, 3), ids: ['R1', 'R2', 'R3', 'R4'] }
    expect(decodeProgress(JSON.stringify(overBudget), true)).toBeNull()
    for (const entry of entries) {
      expect(entry.score).toBeGreaterThanOrEqual(entry.target)
      expect(entry.achievement.earned, entry.district.en).toBe(true)
    }
    const replay = restart(run, entries)
    expect(replay.completed).toEqual([])
    expect(replay.trophies).toHaveLength(10)
    expect(decodeProgress(JSON.stringify(replay), true)).toEqual(replay)
    expect(decodeProgress(JSON.stringify(replay))).toBeNull()
  })

  it('allows a win without the all-zone award and never trusts that plan as proof of the award', () => {
    const completed = [['J2', 'J4', 'K1', 'K4', 'K6']]
    const run = { ...fresh(true), completed }
    expect(decodeProgress(JSON.stringify(run), true)).toEqual(run)
    expect(records(completed, true)[0].achievement.earned).toBe(false)
    expect(decodeProgress(JSON.stringify({ ...run, trophies: [completed] }), true)).toBeNull()
  })

  it('rejects closed spots, forged achievements and cross-mode saves', () => {
    const run = fresh(true)
    const invalid = { ...run, ids: ['K3'] }
    expect(decodeProgress(JSON.stringify(invalid), true)).toBeNull()
    expect(decodeProgress(JSON.stringify({ ...run, trophies: [[['K3']]] }), true)).toBeNull()
    expect(decodeProgress(JSON.stringify(fresh()), true)).toBeNull()
    expect(decodeProgress(JSON.stringify(plant(run, 'J2')), true)?.ids).toEqual(['J2'])
  })
})
