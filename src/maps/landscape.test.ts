import { expect, it } from 'vitest'
import { Batch } from './Details'
import { bakeGround } from './landscape'
import { campus } from '../engine/model'

it('bakes less skylight beside tall walls than in an open yard and never sprouts grass through paving', () => {
  const solid = new Batch(), paths = new Batch()
  solid.box(0xffffff, 10, 12, 0, 4, 12, 6)
  paths.box(0xffffff, 16, 12, 0, 6, 12, 0.05)
  const wall = solid.finish(), paving = paths.finish()
  const { ao, blades } = bakeGround(wall, paving)
  const { width, height, data } = ao.image
  const light = (e: number, n: number) =>
    data![Math.floor(n * height / campus.depth) * width + Math.floor(e * width / campus.width)]
  expect(light(12.25, 12)).toBeLessThan(light(16, 12))
  expect(light(16, 12)).toBeLessThan(light(38, 12))
  const grass = blades.getAttribute('position')
  let open = 0, paved = 0
  for (let i = 0; i < grass.count; i++) {
    const x = grass.getX(i), n = -grass.getZ(i)
    if (n < 6 || n > 18) continue
    if (x > 13 && x < 19) paved++
    if (x > 20 && x < 26) open++
  }
  expect(open).toBeGreaterThan(0)
  expect(paved).toBe(0)
  wall.dispose()
  paving.dispose()
  blades.dispose()
  ao.dispose()
})
