import { getPosition } from 'suncalc'
import { describe, expect, it } from 'vitest'
import { frameAt, profile, shift, sunAt } from './geometry'
import { campus, type CoverageMask } from './model'

const date = '2026-06-21'
const rad = Math.PI / 180

function covered(mask: CoverageMask) {
  const cells: number[] = []
  for (let i = 0; i < 384; i++) {
    if ((mask[Math.floor(i / 32)] >>> (i % 32)) & 1) cells.push(i)
  }
  return cells
}

describe('tree growth', () => {
  it.each([
    [1, 0.8, 1.8],
    [3, 1.4, 2.7],
    [5, 2, 3.6],
    [7, 2.6, 4.16],
    [10, 3.5, 5],
  ])('interpolates height and radius in year %i', (year, radius, height) => {
    expect(profile(year).radius).toBeCloseTo(radius, 10)
    expect(profile(year).height).toBeCloseTo(height, 10)
  })
})

describe('solar projection', () => {
  it('uses the WIB instant across a UTC date boundary and north-clockwise radians', () => {
    const position = getPosition(new Date('2026-06-20T23:30:00Z'), -7.8, 110.37)
    const sun = sunAt(date, '06:30')
    expect(sun.azimuth).toBeCloseTo(position.azimuth * rad, 10)
    expect(sun.altitude).toBeCloseTo(position.altitude * rad, 10)
    expect(shift(sun, 5)!.e).toBeLessThan(0)
  })

  it.each([
    [0, 0, -5],
    [90, -5, 0],
    [180, 0, 5],
    [270, 5, 0],
    [45, -5 * Math.SQRT1_2, -5 * Math.SQRT1_2],
  ])('casts opposite azimuth %i° at 45° elevation', (azimuth, e, n) => {
    const offset = shift({ azimuth: azimuth * rad, altitude: 45 * rad }, 5)!
    expect(offset.e).toBeCloseTo(e, 10)
    expect(offset.n).toBeCloseTo(n, 10)
  })

  it('keeps low positive rays finite without losing distant building shade', () => {
    const sun = { azimuth: 90 * rad, altitude: Number.MIN_VALUE }
    const offset = shift(sun, 8)!
    expect(Number.isFinite(offset.e)).toBe(true)
    expect(offset.e).toBeLessThan(-campus.width)
    const frame = frameAt(date, '06:00', profile(10), sun)
    expect(covered(frame.base[1])).toHaveLength(384)
    expect(covered(frame.masks.K6[1])).toEqual([])
  })

  it.each([0, -0.1])('leaves all geometry and masks empty at altitude %f', (altitude) => {
    const sun = { azimuth: 0, altitude }
    expect(shift(sun, 8)).toBeNull()
    const frame = frameAt(date, '18:00', profile(10), sun)
    expect(frame.shadows).toEqual({})
    expect(frame.buildings).toEqual([])
    const empty = campus.zones.map(() => new Uint32Array(12))
    expect(frame.base).toEqual(empty)
    for (const { id } of campus.candidates) expect(frame.masks[id]).toEqual(empty)
  })
})

describe('frame geometry and 0.5 m coverage', () => {
  it('projects the footprint and unshifted crown at zenith', () => {
    const frame = frameAt(date, '12:00', profile(10), { azimuth: 1, altitude: Math.PI / 2 })
    expect(frame.shadows.G1).toEqual({ e: 20, n: 9 })
    expect(frame.buildings[0]).toHaveLength(4)
    expect(frame.base.map(covered)).toEqual([[], [], []])
  })

  it('sweeps the building from base to roof, not the whole bounding box', () => {
    const sun = { azimuth: 225 * rad, altitude: Math.atan(Math.SQRT1_2) }
    const frame = frameAt(date, '15:00', profile(10), sun)
    expect(frame.buildings[0].map(({ e, n }) => [Math.round(e), Math.round(n)]).sort()).toEqual(
      [
        [4, 13],
        [14, 13],
        [22, 21],
        [22, 40],
        [12, 40],
        [4, 32],
      ].sort(),
    )
    // A cell lies in the sweep iff one translation t in [0, 8] takes the base over it.
    campus.zones.forEach((zone, z) => {
      const expected: number[] = []
      for (let i = 0; i < 384; i++) {
        const e = zone.e + (i % 48) / 2 + 0.25
        const n = zone.n + Math.floor(i / 48) / 2 + 0.25
        if (Math.max(0, e - 14, n - 32) <= Math.min(8, e - 4, n - 13)) expected.push(i)
      }
      expect(covered(frame.base[z])).toEqual(expected)
    })
  })

  it('matches direct disk tests in SW row order, including cross-zone shadows', () => {
    const tree = profile(10)
    const sun = { azimuth: Math.atan2(3, 19), altitude: Math.atan(5 / Math.hypot(3, 19)) }
    const frame = frameAt(date, '07:00', tree, sun)
    for (const { id, e, n } of campus.candidates) {
      const distance = tree.height / Math.tan(frame.sun.altitude)
      const east = e - distance * Math.sin(frame.sun.azimuth)
      const north = n - distance * Math.cos(frame.sun.azimuth)
      expect(frame.shadows[id].e).toBeCloseTo(east, 10)
      expect(frame.shadows[id].n).toBeCloseTo(north, 10)
      campus.zones.forEach((zone, z) => {
        const expected: number[] = []
        for (let row = 0; row < 8; row++) {
          for (let col = 0; col < 48; col++) {
            const de = zone.e + col / 2 + 0.25 - east
            const dn = zone.n + row / 2 + 0.25 - north
            if (Math.hypot(de, dn) <= tree.radius) expected.push(row * 48 + col)
          }
        }
        expect(covered(frame.masks[id][z])).toEqual(expected)
      })
    }
  })

  it('uses the requested local time for a frame without an injected sun', () => {
    const morning = frameAt(date, '07:00', profile(10))
    const afternoon = frameAt(date, '15:00', profile(10))
    expect(morning.shadows.K3.e).toBeLessThan(28)
    expect(afternoon.shadows.K3.e).toBeGreaterThan(28)
  })

  it('counts shared cells once when two crown masks are combined', () => {
    const frame = frameAt(date, '12:00', profile(10), { azimuth: 0, altitude: Math.atan(2) })
    const a = frame.masks.G1[0],
      b = frame.masks.G2[0]
    const union = a.map((word, i) => word | b[i])
    const cells = new Set([...covered(a), ...covered(b)])
    expect(cells.size).toBeLessThan(covered(a).length + covered(b).length)
    expect(cells.size).toBeGreaterThan(covered(a).length)
    expect(covered(union)).toEqual([...cells].sort((x, y) => x - y))
  })

  it('adds no area when a crown lands entirely in existing building shade', () => {
    const sun = { azimuth: 270 * rad, altitude: Math.atan(8 / 26) }
    const frame = frameAt(date, '15:00', profile(10), sun)
    const crown = frame.masks.K1[1],
      base = frame.base[1]
    expect(covered(crown).length).toBeGreaterThan(0)
    expect(covered(base)).toHaveLength(44 * 8)
    expect(base.map((word, i) => word | crown[i])).toEqual(base)
  })
})
