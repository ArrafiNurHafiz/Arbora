import { describe, expect, it } from 'vitest'
import { evaluate, optimize } from '../engine/score'
import { frameForSite, profile } from '../engine/geometry'
import { dimensions, drag, place, type Selection } from './drawing'
import { decodeSketch, example, issue, resize, scenarioFor, schoolFrames } from './sketch'

const fresh = () => structuredClone(example)

describe('local school sketch', () => {
  it('resizes on the half-metre grid and retains heights and independent coordinates on reload', () => {
    const sketch = fresh()
    sketch.site = resize(sketch.site, 45, 36, true)
    expect(sketch.site.buildings[0]).toEqual({ e: 3, n: 10, width: 7.5, depth: 14, height: 8 })
    expect(sketch.site.candidates[0]).toMatchObject({ e: 15, n: 7 })
    expect(decodeSketch(JSON.stringify(sketch))).toEqual(sketch)
    expect(issue({ ...sketch, site: resize(sketch.site, 35, 36, false) })).toBe('outside')
  })

  it('draws backwards from a corner and moves the building without losing its height', () => {
    const { site } = fresh()
    const selection: Selection = { layer: 'buildings', index: -1 }
    const start = { e: 9, n: 8 }
    const box = { ...dimensions(site, selection), height: 12.5 }
    const drawn = drag({ selection, box, start, action: 'draw', pointer: 1 }, { e: 2, n: 1 })
    const withBuilding = place(site, selection, drawn, false)
    const target: Selection = { layer: 'buildings', index: site.buildings.length }
    const moved = drag(
      {
        selection: target,
        box: dimensions(withBuilding, target),
        start,
        action: 'move',
        pointer: 1,
      },
      { e: 9.5, n: 10 },
    )
    expect(moved).toMatchObject({ e: 2.5, n: 3, width: 7, depth: 7, height: 12.5 })
    expect(issue({ ...example, site: place(withBuilding, target, moved, false) })).toBeNull()
  })

  it('edits a custom planting point without overwriting a different candidate or saved history', () => {
    const { site } = fresh()
    const add: Selection = { layer: 'candidates', index: -1 }
    const first = place(site, add, dimensions(site, add), false)
    const second = place(first, add, { ...dimensions(first, add), n: 5 }, false)
    const target = { ...add, index: first.candidates.length - 1 }
    const next = place(second, target, { ...dimensions(second, target), n: 9 }, false)
    expect(next.candidates.slice(-2)).toEqual([
      { id: 'P1', e: 1, n: 9 },
      { id: 'P2', e: 1, n: 5 },
    ])
    expect(first.candidates.at(-1)).toEqual({ id: 'P1', e: 1, n: 1 })
    expect(issue({ ...example, site: next })).toBeNull()
  })

  it('rejects intersecting footprints, occupied edges and duplicate planting locations', () => {
    const sketch = fresh()
    const { buildings, zones, candidates } = sketch.site
    buildings[0].width = 15
    expect(issue(sketch)).toBe('overlap')
    buildings[0].width = 14
    expect(issue(sketch)).toBeNull()
    candidates[0].n = zones[0].n + zones[0].depth
    expect(issue(sketch)).toBe('occupied')
    candidates[0] = { ...candidates[1], id: 'P1' }
    expect(issue(sketch)).toBe('duplicate')
  })

  it('rejects corrupt, unbounded, off-grid or identifying local data without restoring it', () => {
    const sketch = fresh()
    const { site, observations } = sketch
    const invalid = [
      null,
      { version: 2 },
      { site: null },
      { date: '2026-02-29' },
      { budget: 6 },
      { name: 'private' },
      { observations: [null, null, null] },
      { observations: observations.map((o) => ({ ...o, minutes: 9999 })) },
      { observations: observations.map((o) => ({ ...o, students: [4.5, 0, 0] })) },
      { site: { ...site, lat: 0 } },
      { site: { ...site, minDistance: 0 } },
      { site: { ...site, zones: site.zones.map((z) => ({ ...z, width: 1.25 })) } },
      { site: { ...site, buildings: [{ ...site.buildings[0], height: -1 }] } },
      { site: { ...site, candidates: [{ id: '__proto__', e: 1, n: 1 }] } },
      { site: { ...site, candidates: [{ id: 'P1', e: 1, n: 1, note: 'private' }] } },
      { site: { ...site, candidates: [null] } },
    ]
    for (const change of invalid) {
      expect(decodeSketch(JSON.stringify(change && { ...sketch, ...change }))).toBeNull()
    }
    expect(decodeSketch('{')).toBeNull()
  })

  it('uses custom areas for both the winning sites and weighted student-minutes', () => {
    const sketch = fresh()
    const { site } = sketch
    site.buildings = []
    site.zones[0] = { id: 'G', e: 10, n: 10, width: 1, depth: 1 }
    site.candidates = [
      { id: 'P1', e: 9, n: 10 },
      { id: 'P2', e: 40, n: 25 },
    ]
    sketch.budget = 1
    sketch.observations[0] = { time: '07:00', minutes: 5, students: [20, 10, 0] }
    const scenario = scenarioFor(sketch)
    const frames = [frameForSite(site, '07:00', profile(10), { altitude: Math.PI / 2, azimuth: 0 })]
    const best = optimize(scenario, frames, site)
    expect(best.ids).toEqual(['P1'])
    const result = evaluate(scenario, frames, best.ids, site)
    expect(result.fractions).toEqual([[1, 0, 0]])
    expect(result.shaded).toBe(100)
    expect(result.total).toBe(150)
    expect(result.score).toBeCloseTo(66.6667)
  })

  it('allows close alternatives but not close final trees, and reports a weightless schedule', () => {
    const sketch = fresh()
    sketch.site.candidates = [
      { id: 'P1', e: 2, n: 2 },
      { id: 'P2', e: 2, n: 5.5 },
    ]
    sketch.budget = 2
    expect(issue(sketch)).toBeNull()
    const run = () => optimize(scenarioFor(sketch), schoolFrames(sketch.site, sketch.date), sketch.site)
    expect(run().error).toBe('constraints')
    sketch.site.candidates[1].n = 6
    expect(run().ids).toEqual(['P1', 'P2'])
    sketch.observations.forEach((o) => (o.minutes = 0))
    expect(run().error).toBe('weights')
  })
})
