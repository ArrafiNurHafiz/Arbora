import { describe, expect, it } from 'vitest'
import { evaluate } from '../engine/score'
import { decodeSketch, example, issue, rescale, scenarioFor, schoolFrames } from './sketch'
import { calibratedSize, comparisons, fieldOf, retainedReadings, withField, type Calibration } from './field'
import { imageSize } from './image'

const calibration: Calibration = {
  width: 600,
  height: 480,
  a: { x: 100, y: 100 },
  b: { x: 400, y: 500 },
  metres: 50,
}
const path = {
  width: 2,
  points: [
    { e: 2, n: 2 },
    { e: 58, n: 2 },
  ],
}
const reading = { time: '12:00', zone: 'G', measured: 25 }
const sample = withField(example, { paths: [path], readings: [reading] })

describe('field sketch', () => {
  it('preserves legacy sketches and respects geographic offsets, including date rollover', () => {
    expect(decodeSketch(JSON.stringify(example))).toEqual(example)
    const site = { ...sample.site, lat: 0, lng: -150 }
    const sketch = withField({ ...sample, site }, { offset: '-10:00', generic: true })
    expect(decodeSketch(JSON.stringify(sketch))).toEqual(sketch)
    expect(schoolFrames(site, '2026-03-21', '-10:00')[1].sun.altitude).toBeGreaterThan(1.5)
    expect(schoolFrames(site, '2026-03-21', '+02:00')[1].sun.altitude).toBeLessThan(0)
    for (const offset of ['+14:15', '-12:30', '07:00', '+05:61', '+24:00']) {
      expect(issue(withField(example, { offset }))).toBe('location')
    }
    expect(issue(withField(example, { offset: '+05:45' }))).toBeNull()
    expect(issue({ ...sample, site: { ...sample.site, lat: 90.1 } })).toBe('location')
    expect(issue({ ...sample, site: { ...sample.site, lng: -181 } })).toBe('location')
  })

  it('calibrates the entire north-up image by Euclidean distance, not horizontal separation', () => {
    const map = { ...calibration, a: { x: 0, y: 0 }, b: { x: 300, y: 400 } }
    expect(calibratedSize(map)).toEqual({ width: 60, depth: 48, metresPerPixel: 0.1 })
    expect(issue(withField(example, { calibration: map }))).toBeNull()
    for (const invalid of [
      calibration,
      { ...map, a: map.b },
      { ...map, metres: 0 },
      { ...map, width: 0 },
      { ...map, metres: 120 },
      { ...map, width: 65535 },
    ]) {
      expect(calibratedSize(invalid)).toBeNull()
    }
    expect(issue(withField(example, { calibration: { ...map, metres: 40 } }))).toBe('scale')
  })

  it('protects pedestrian width, including segment interiors, round caps and all editing directions', () => {
    expect(issue(sample)).toBeNull()
    const conflict = (e: number, n: number) =>
      issue({
        ...sample,
        site: {
          ...sample.site,
          candidates: [{ e, n, id: 'P1' }],
        },
      })
    expect(conflict(30, 3)).toBe('pathOccupied')
    expect(conflict(30, 3.5)).toBeNull()
    expect(conflict(1.5, 2.5)).toBe('pathOccupied')
    expect(conflict(1, 3)).toBeNull()
    const check = (...points: typeof path.points) =>
      issue(withField(example, { paths: [{ width: 2, points }] }))
    expect(check({ e: 2, n: 10 }, { e: 16, n: 34 })).toBe('pathBuilding')
    expect(check({ e: 2, n: 12.5 }, { e: 16, n: 12.5 })).toBe('pathBuilding')
    expect(check({ e: 15, n: 33 }, { e: 45, n: 33 })).toBeNull()
    expect(check({ e: 15, n: 33 }, { e: 40, n: 33 }, { e: 40, n: 42 })).toBe('pathOccupied')
    expect(check({ e: 1, n: 2 }, { e: 59.5, n: 2 })).toBe('pathOutside')
    expect(check({ e: 1, n: 2 }, { e: 1, n: 2 })).toBe('path')
    expect(issue(withField(example, { paths: [{ ...path, width: -2 }] }))).toBe('path')
    const smaller = rescale(sample, 30, 24, true)
    expect(fieldOf(smaller).paths[0]).toEqual({
      width: 2,
      points: [
        { e: 1, n: 1 },
        { e: 29, n: 1 },
      ],
    })
    expect(fieldOf(sample).paths[0]).toEqual(path)
  })

  it('compares measured minus building shade in percentage points and does not silently relabel readings', () => {
    const site = { ...example.site, buildings: [] }
    const sketch = { ...sample, site }
    const frames = schoolFrames(site, sketch.date)
    const baseline = evaluate(scenarioFor(sketch), frames, [], site)
    expect(comparisons(sketch, baseline)).toEqual([{ ...reading, simulated: 0, differencePP: 25 }])
    expect(retainedReadings(sample, sketch)).toEqual([reading])
    expect(retainedReadings(sample, { ...sample, date: '2026-03-21' })).toEqual([])
    expect(retainedReadings(sample, withField(sample, { offset: '+08:00' }))).toEqual([])
    expect(retainedReadings(sample, rescale(sample, 45, 36, true))).toEqual([])
    expect(issue(withField(sample, { readings: [{ ...reading, measured: 0 }] }))).toBeNull()
    expect(issue(withField(sample, { readings: [reading, reading] }))).toBe('reading')
  })

  it('rejects corrupt local data, including extra private fields and impossible readings', () => {
    for (const patch of [
      null,
      { image: 'private' },
      { paths: [{ ...path, points: [null, null] }] },
      { paths: [{ ...path, points: [...path.points, { e: 2, n: 4, id: 'private' }] }] },
      { calibration: { ...calibration, url: 'private' } },
      { generic: 1 },
      { offset: null },
      { readings: [{ ...reading, measured: 101 }] },
      { readings: [{ ...reading, time: '07:01' }] },
      { readings: [{ ...reading, zone: 'Z' }] },
      { readings: [{ ...reading, note: 'private' }] },
    ]) {
      const field = patch && { ...fieldOf(sample), ...patch }
      expect(decodeSketch(JSON.stringify({ ...sample, field }))).toBeNull()
    }
  })
})

it('rejects disguised markup, truncated JPEG markers and huge decoded surfaces before image decoding', () => {
  const bytes = (values: number[]) => new Uint8Array(values).buffer
  expect(imageSize(new TextEncoder().encode('<svg onload="alert(1)"/>').buffer, 'image/png')).toBeNull()
  expect(imageSize(bytes([255, 216, 255, 225, 0, 0]), 'image/jpeg')).toBeNull()
  const png = [137, 80, 78, 71, 13, 10, 26, 10, 0, 0, 0, 13, 73, 72, 68, 82]
  const idat = [8, 6, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 0, 73, 68, 65, 84, 0, 0, 0, 0]
  expect(imageSize(bytes([...png, 0, 0, 15, 160, 0, 0, 15, 160, ...idat]), 'image/png')).toEqual({
    width: 4000,
    height: 4000,
  })
  expect(imageSize(bytes([...png, 0, 0, 15, 161, 0, 0, 15, 160, ...idat]), 'image/png')).toBeNull()
})
