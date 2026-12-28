import { expect, it } from 'vitest'
import { initial } from '../engine/model'
import { assess, solve } from './assessment'
import { districts, makeWorld } from './world'
import { advance, decodeProgress, fresh, grade, clue, plant } from './progress'

it('does not unlock the second district for the canteen row or accept illegal moves', () => {
  const world = makeWorld(0, [])
  const row = { ...fresh(), ids: initial.manual }
  expect(advance(row, world)).toBe(row)
  expect(plant(row, 'J2')).toBe(row)
  expect(plant(fresh(), 'B1').ids).toEqual([])
  expect(plant(plant(fresh(), 'K1'), 'K1').ids).toEqual([])
  const hint = clue(world, row.ids, solve(world).ids)
  expect(hint?.remove).toBe(true)
  expect(row.ids).toContain(hint?.id)
})

it('grows one contiguous, playable world, saving choices rather than trusting a badge', () => {
  let run = fresh()
  expect(districts).toHaveLength(10)
  for (const d of districts) {
    const world = makeWorld(d.index, run.completed)
    expect(world.previous.map((c) => c.id).sort()).toEqual(run.completed.flat().sort())
    const best = solve(world)
    expect(grade(world, best.ids).stars, d.name.en).toBe(3)
    expect(grade(world, best.ids).achievement.earned, d.name.en).toBe(true)
    expect(grade(world, []).pass).toBe(false)
    const before = assess(world, [])
    if (d.index) expect(before.minutes).toBeGreaterThan(0)
    for (let i = 0; i < d.budget; i++) {
      const next = clue(world, run.ids, best.ids)!
      expect(next.remove).toBe(false)
      run = plant(run, next.id)
    }
    expect(assess(world, run.ids).score).toBeCloseTo(best.score, 8)
    expect(clue(world, run.ids, best.ids)).toBeNull()
    run = advance(run, world)
    expect(run.completed).toHaveLength(d.index + 1)
    expect(decodeProgress(JSON.stringify(run))).toEqual(run)
  }
  expect(plant(run, 'W5')).toBe(run)
  expect(run.completed.flat()).toHaveLength(40)
  expect(
    makeWorld(2, run.completed).previous.find((p) => run.completed[1].includes(p.id))!.profile.radius,
  ).toBeGreaterThan(makeWorld(1, run.completed).profile.radius)
})

it.each([false, true])('continues a six-district save and rejects closed factory plots, challenge: %s', (challenge) => {
  const completed = (challenge
    ? ['J1 J2 J4 K2 K4', 'T1 T2 T3 T4 T5', 'S1 S2 S3 S4', 'R1 R2 R4', 'M4 Q1 Q3 Q5', 'V4 W2 W4']
    : ['J2 J4 K1 K3 K5', 'P4 F2 F4 T2 T4', 'B4 C4 S2 S4', 'R1 R2 R4 D4', 'M4 M6 Q4 A4', 'V3 W2 W4']
  ).map((row) => row.split(' '))
  const old = { ...fresh(challenge), completed }
  let run = decodeProgress(JSON.stringify(old), challenge)!
  expect(run).toEqual(old)
  expect(plant(run, 'HP2').ids).toEqual(['HP2'])
  for (let i = 6; i < 10; i++) {
    const world = makeWorld(i, run.completed, challenge)
    if (i === 8) {
      const [closed] = world.scenario.banned
      expect(world.active.site.candidates.some((c) => c.id === closed)).toBe(true)
      expect(plant(run, closed)).toBe(run)
      expect(decodeProgress(JSON.stringify({ ...run, ids: [closed] }), challenge)).toBeNull()
    }
    const best = solve(world)
    run = advance({ ...run, ids: best.ids }, world)
    expect(run.completed).toHaveLength(i + 1)
  }
})

it('rejects corrupt, skipped, forged, and impossible saves', () => {
  const saved = fresh()
  expect(decodeProgress('not JSON')).toBeNull()
  for (const value of [
    null,
    [],
    { ...saved, version: 2 },
    { ...saved, completed: [initial.manual] },
    { ...saved, completed: [[]] },
    { ...saved, ids: ['K1', 'K1'] },
    { ...saved, ids: ['K0'] },
    { ...saved, ids: ['J1', 'J2', 'J3', 'J4', 'J5', 'J6'] },
    { ...saved, completed: Array(11).fill([]) },
    { ...saved, ids: [{}] },
  ]) {
    expect(decodeProgress(JSON.stringify(value))).toBeNull()
  }
})

it('keeps all new locations clear of paths, other trunks and buildings', () => {
  const tiles = new Set<string>()
  const sites = districts.flatMap((d) => d.site.candidates)
  expect(new Set(sites.map((c) => c.id)).size).toBe(180)
  for (const d of districts) {
    tiles.add(`${d.e},${d.n}`)
    for (const c of d.site.candidates) {
      expect(sites.every((p) => p === c || Math.hypot(c.e - p.e, c.n - p.n) >= 4)).toBe(true)
      expect(
        [...d.site.zones, ...d.site.buildings].every(
          (r) => c.e < r.e || c.e > r.e + r.width || c.n < r.n || c.n > r.n + r.depth,
        ),
      ).toBe(true)
    }
  }
  expect(tiles.size).toBe(10)
})
