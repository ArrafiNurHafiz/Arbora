import { expect, it } from 'vitest'
import { districts } from './districts'
import { Diorama } from './districtKit'
import { civicPlans } from './civicPlans'

it.each([6, 7, 8, 9])('keeps district %i roofs at their simulated heights and clear of the planting strips', (index) => {
  const district = districts[index]
  const model = new Diorama(district)
  for (const [i, building] of district.site.buildings.entries()) {
    const geometry = model.buildings[i].finish()
    geometry.computeBoundingBox()
    const { min, max } = geometry.boundingBox!
    expect(max.y).toBeCloseTo(building.height)
    expect((min.x + max.x) / 2 + district.e).toBeCloseTo(building.e + building.width / 2, 0)
    expect(-(min.z + max.z) / 2 + district.n).toBeCloseTo(building.n + building.depth / 2, 0)
    expect(max.x < 18 || min.x > 42).toBe(true)
    geometry.dispose()
  }
})

it('keeps parked vehicles outside measured areas, crossings and moving traffic', () => {
  for (const { roads, parking } of Object.values(civicPlans)) {
    for (const { x, n, length } of parking) {
      for (const y of [6, 22, 38]) expect(Math.abs(y - n)).toBeGreaterThan(3.2)
      for (const road of roads) {
        if (Math.abs(road.n - n) > road.width / 2 + 1.2) continue
        expect(Math.abs(road.crossing - x)).toBeGreaterThan(length / 2 + 2.3)
        for (const trip of road.traffic) {
          if (Math.abs(road.n + trip.lane - n) >= 2.6) continue
          const gap = length / 2 + (trip.kind === 'bus' ? 5 : 2.2)
          expect(x + gap < Math.min(trip.from, trip.to) || x - gap > Math.max(trip.from, trip.to)).toBe(true)
        }
      }
    }
  }
})
