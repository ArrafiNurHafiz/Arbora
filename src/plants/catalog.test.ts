import { describe, expect, it } from 'vitest'
import { frameAt, profile } from '../engine/geometry'
import { initial } from '../engine/model'
import { shadedCells } from '../engine/score'
import { isSpecies, plantProfile } from './catalog'

const trees = ['trembesi', 'ketapang', 'tabebuya', 'angsana', 'mangga', 'pucuk-merah'] as const

describe('school canopy profiles', () => {
  it('accepts only known identifiers, not inherited keys or coercible objects', () => {
    for (const id of ['generic', ...trees]) expect(isSpecies(id)).toBe(true)
    for (const value of [undefined, null, '', 'mango', 'toString', '__proto__', ['mangga']]) {
      expect(isSpecies(value)).toBe(false)
    }
  })

  it('retains original model dimensions for old plans and explicit generic trees', () => {
    for (const year of [1, 3, 5, 7, 10]) {
      expect(plantProfile(year)).toEqual(profile(year))
      expect(plantProfile(year, 'generic')).toEqual(profile(year))
    }
  })

  it.each(trees)('%s grows through both stages and stops at the year limits', (species) => {
    const start = plantProfile(1, species)
    expect(start.species).toBe(species)
    expect(start.radius).toBeGreaterThan(0)
    expect(start.height).toBeGreaterThan(0)
    expect(plantProfile(0, species)).toEqual(start)
    let previous = start
    for (let year = 2; year <= 10; year++) {
      const next = plantProfile(year, species)
      expect(next.radius).toBeGreaterThan(previous.radius)
      expect(next.height).toBeGreaterThan(previous.height)
      previous = next
    }
    expect(plantProfile(11, species)).toEqual(previous)
  })

  it('interpolates at different rates before and after year five', () => {
    expect(plantProfile(3, 'trembesi')).toMatchObject({ radius: 2, height: 3.3 })
    expect(plantProfile(5, 'trembesi')).toMatchObject({ radius: 3, height: 4.5 })
    expect(plantProfile(7, 'trembesi')).toMatchObject({ radius: 3.6, height: 5.1 })
    for (const year of [1, 5, 10]) {
      const profiles = trees.map((id) => plantProfile(year, id))
      expect(new Set(profiles.map((p) => p.radius)).size).toBe(trees.length)
      expect(new Set(profiles.map((p) => p.height)).size).toBe(trees.length)
    }
  })

  it('changes both coverage and projected shadow position for a fixed plan and sun', () => {
    const noon = { altitude: Math.PI / 3, azimuth: 0 }
    const wide = frameAt(initial.date, '12:00', plantProfile(10, 'trembesi'), noon)
    const compact = frameAt(initial.date, '12:00', plantProfile(10, 'pucuk-merah'), noon)
    expect(wide.shadows.K1.n).toBeLessThan(compact.shadows.K1.n)
    expect(shadedCells(wide, 1, ['K1'])).toBeGreaterThan(shadedCells(compact, 1, ['K1']))
  })
})
