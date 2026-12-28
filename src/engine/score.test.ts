import { describe, expect, it } from 'vitest'
import { campus, initial, type Frame, type Scenario } from './model'
import { evaluate, optimize } from './score'

function frame(time = '12:00', altitude = 45): Frame {
  const empty = () => campus.zones.map(() => new Uint32Array(12))
  return {
    time,
    sun: { azimuth: 0, altitude },
    buildings: [],
    shadows: {},
    base: empty(),
    masks: Object.fromEntries(campus.candidates.map(({ id }) => [id, empty()])),
  }
}

const noon = { time: '12:00', students: [80, 20, 0], minutes: 15 }
const scenario: Scenario = { ...initial, budget: 1, observations: [noon] }

describe('student-minute score', () => {
  it('scores 40% when half of the zone used by 80 of 100 students is shaded', () => {
    const f = frame()
    f.masks.G1[0].fill(0xffffffff, 0, 6)
    expect(evaluate(scenario, [f], ['G1'])).toEqual({
      ids: ['G1'],
      fractions: [[0.5, 0, 0]],
      score: 40,
      total: 1500,
      shaded: 600,
    })
  })

  it('counts overlapping canopies and buildings once, including bits 31, 32 and 383', () => {
    const f = frame()
    f.base[0][0] = 0x80000001
    f.masks.G1[0].set([0x80000000, 1])
    f.masks.G2[0][1] = 1
    f.masks.G2[0][11] = 0x80000000
    expect(evaluate(scenario, [f], ['G1', 'G2']).fractions).toEqual([[4 / 384, 0, 0]])
    expect(evaluate(scenario, [f], []).fractions).toEqual([[2 / 384, 0, 0]])
  })

  it('weights by duration and matches times, preserving every preview row in break mode', () => {
    const day: Scenario = { ...scenario, observations: [{ ...noon, time: '07:00', minutes: 45 }, noon] }
    const recess: Scenario = { ...day, goal: 'break' }
    const frames = [frame(), frame('07:00')]
    frames[0].masks.G2[0].fill(0xffffffff)
    frames[1].masks.G1[0].fill(0xffffffff)
    expect(evaluate(day, frames, ['G1']).score).toBe(60)
    expect(evaluate(recess, frames, ['G1'])).toMatchObject({
      score: 0,
      fractions: [
        [0, 0, 0],
        [1, 0, 0],
      ],
    })
    expect(optimize(day, frames).ids).toEqual(['G1'])
    expect(optimize(recess, frames).ids).toEqual(['G2'])
  })

  it.each([0, -10])('excludes sun at altitude %i from both numerator and denominator', (altitude) => {
    const dark = frame('07:00', altitude)
    dark.masks.G1[0].fill(0xffffffff)
    const light = frame()
    light.masks.G2[0].fill(0xffffffff)
    const day = { ...scenario, observations: [{ ...noon, time: '07:00', minutes: 45 }, noon] }
    expect(evaluate(day, [dark, light], ['G2']).score).toBe(80)
    expect(optimize(day, [dark, light]).ids).toEqual(['G2'])
    expect(evaluate(day, [dark], ['G1']).score).toBeNull()
    expect(optimize(day, [dark])).toEqual({ ids: [], tested: 0, error: 'weights' })
  })

  it.each([
    { ...noon, students: [0, 0, 0] },
    { ...noon, minutes: 0 },
  ])('distinguishes no student-minutes from no shade: %o', (observation) => {
    const s: Scenario = { ...scenario, goal: 'break', observations: [initial.observations[0], observation] }
    const frames = [frame('07:00'), frame()]
    expect(evaluate(s, frames, []).score).toBeNull()
    expect(optimize(s, frames)).toEqual({ ids: [], tested: 0, error: 'weights' })
  })
})

describe('exact planting search', () => {
  const site = { ...campus, candidates: campus.candidates.slice(0, 4).reverse() }
  const two = { ...scenario, budget: 2 }

  it('examines all 8,568 standard plans and breaks ties by lexicographic ID', () => {
    const frames = initial.observations.map((o) => frame(o.time))
    expect(optimize(initial, frames)).toEqual({ tested: 8568, ids: ['G1', 'G2', 'G3', 'G4', 'G5'] })
    expect(optimize(two, frames, site)).toEqual({ tested: 6, ids: ['G1', 'G2'] })
  })

  it('requires locks, excludes even valuable banned trees, and counts only valid plans', () => {
    const f = frame()
    f.masks.G1[0].fill(0xffffffff)
    f.masks.G3[1].fill(0xffffffff)
    expect(optimize({ ...two, locked: ['G4'], banned: ['G1'] }, [f], site)).toEqual({
      tested: 2,
      ids: ['G3', 'G4'],
    })
    expect(optimize({ ...two, locked: ['G4', 'G2'] }, [f], site)).toEqual({ tested: 1, ids: ['G2', 'G4'] })
  })

  it('permits the exact spacing threshold but rejects shorter pairs and conflicting locks', () => {
    const spaced = { ...site, minDistance: 8 }
    expect(optimize(two, [frame()], spaced)).toEqual({ tested: 3, ids: ['G1', 'G3'] })
    expect(optimize({ ...two, locked: ['G2'] }, [frame()], spaced)).toEqual({ tested: 1, ids: ['G2', 'G4'] })
    expect(optimize({ ...two, locked: ['G1', 'G2'] }, [frame()], spaced)).toEqual({
      tested: 0,
      ids: [],
      error: 'constraints',
    })
  })

  it.each([
    { locked: ['G1'], banned: ['G1'] },
    { locked: ['G1', 'G2', 'G3'] },
    { banned: ['G2', 'G3', 'G4'] },
    { locked: ['J1'] },
    { budget: 5 },
  ])('never substitutes a partial plan for impossible constraints: %o', (change) => {
    expect(optimize({ ...two, ...change }, [frame()], site)).toEqual({
      tested: 0,
      ids: [],
      error: 'constraints',
    })
  })

  it('reports no plan when every pair is too close', () => {
    expect(optimize(two, [frame()], { ...site, minDistance: 13 })).toEqual({
      tested: 0,
      ids: [],
      error: 'constraints',
    })
  })

  it('matches cell-by-cell shade and dominates every independently enumerated manual pair', () => {
    const frames = initial.observations.map((o) => frame(o.time))
    const s = { ...initial, budget: 2 }
    const ids = site.candidates.map((c) => c.id)
    const building = (cell: number) => cell % 13 < 2
    const tree = (cell: number, time: number, zone: number, index: number) =>
      (cell * (index + 1) + time + zone * 3) % 19 < index + 3
    frames.forEach((f, t) =>
      f.base.forEach((mask, z) => {
        for (let cell = 0; cell < 384; cell++) {
          const bit = 1 << (cell % 32)
          if (building(cell)) mask[cell >> 5] |= bit
          ids.forEach((id, i) => {
            if (tree(cell, t, z, i)) f.masks[id][z][cell >> 5] |= bit
          })
        }
      }),
    )
    const result = optimize(s, frames, site)
    const best = evaluate(s, frames, result.ids).score
    const manualScores: number[] = []
    for (let i = 0; i < ids.length; i++) {
      for (let j = i + 1; j < ids.length; j++) {
        let total = 0
        let covered = 0
        const expected = s.observations.map(({ minutes, students }, t) =>
          students.map((count, z) => {
            let cells = 0
            for (let cell = 0; cell < 384; cell++) {
              if (building(cell) || tree(cell, t, z, i) || tree(cell, t, z, j)) cells++
            }
            total += count * minutes
            covered += (count * minutes * cells) / 384
            return cells / 384
          }),
        )
        const plan = evaluate(s, frames, [ids[i], ids[j]])
        expect(plan.fractions).toEqual(expected)
        expect(plan.score).toBeCloseTo((100 * covered) / total, 10)
        manualScores.push((100 * covered) / total)
      }
    }
    expect(result.tested).toBe(manualScores.length)
    expect(result.ids).toHaveLength(s.budget)
    expect(best).toBeCloseTo(Math.max(...manualScores), 10)
  })
})
