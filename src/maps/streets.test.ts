import { expect, it } from 'vitest'
import { campus } from '../engine/model'
import { streets } from './streets'
import { Batch } from './Details'
import { scooter, vehicle } from './vehicles'

it('keeps vehicles inside their lanes and out of occupied zebra crossings throughout a trip', () => {
  for (const roads of Object.values(streets)) {
    for (const { west, east, width, crossing, traffic } of roads) {
      for (const { kind, from, to, lane } of traffic) {
        const batch = new Batch()
        if (kind === 'scooter') scooter(batch, new Batch(true))
        else vehicle(batch, new Batch(true), 0, 0, 0xffffff, kind === 'bus' ? 9.4 : 4.1)
        const geometry = batch.finish()
        geometry.computeBoundingBox()
        const { min, max } = geometry.boundingBox!
        const half = Math.max(-min.x, max.x)
        const left = Math.min(from, to) - half
        const right = Math.max(from, to) + half
        geometry.dispose()
        expect(left).toBeGreaterThan(west)
        expect(right).toBeLessThan(east)
        expect(Math.abs(lane) + Math.max(-min.z, max.z)).toBeLessThan(width / 2)
        expect(right < crossing - 2.3 || left > crossing + 2.3).toBe(true)
        if (lane) expect((to - from) * lane).toBeGreaterThan(0)
      }
    }
  }
})

it('keeps the pick-up drive clear of all planted trees and measured ground', () => {
  const [drive] = streets[0]
  const curb = drive.n - drive.width / 2
  for (const point of campus.candidates) expect(curb).toBeGreaterThan(point.n + 0.5)
  for (const zone of campus.zones) expect(curb).toBeGreaterThan(zone.n + zone.depth)
})
